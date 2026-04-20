import { NextRequest, NextResponse } from "next/server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { generateInsightsAndScore, type AnalyzedCommit } from "@/services/analysis"
import {
  fetchCommitDetails,
  fetchCommits,
  type GitHubCommitDetail,
  type GitHubCommitFile,
  type GitHubCommitSummary,
} from "@/services/github"

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error"
}

function toAnalyzedCommit(detail: GitHubCommitDetail): AnalyzedCommit {
  return {
    sha: detail.sha,
    message: detail.commit.message,
    authorName: detail.commit.author.name,
    authorEmail: detail.commit.author.email,
    date: new Date(detail.commit.author.date),
    additions: detail.stats?.additions || 0,
    deletions: detail.stats?.deletions || 0,
    changedFilesCount: detail.files?.length || 0,
    files: (detail.files || []).map((file: GitHubCommitFile) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      changes: file.changes,
    })),
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id || !session.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = (await req.json()) as {
      repositoryId?: string
      owner?: string
      repo?: string
    }

    const { repositoryId, owner, repo } = body

    if (!repositoryId || !owner || !repo) {
      return NextResponse.json(
        { error: "Missing repository information" },
        { status: 400 }
      )
    }

    if (repositoryId.startsWith("github-")) {
      return NextResponse.json(
        {
          error:
            "O GitHub conectou, mas o banco nao esta disponivel para salvar a analise.",
        },
        { status: 503 }
      )
    }

    if (!prisma) {
      return NextResponse.json(
        {
          error:
            "O GitHub conectou, mas o DATABASE_URL nao esta configurado neste servidor.",
        },
        { status: 503 }
      )
    }

    const analysis = await prisma.analysis.create({
      data: {
        repositoryId,
        status: "processing",
      },
    })

    const rawCommits = await fetchCommits(session.accessToken, owner, repo, 100)
    const analyzedCommits: AnalyzedCommit[] = []

    const chunkSize = 15
    for (let i = 0; i < rawCommits.length; i += chunkSize) {
      const chunk = rawCommits.slice(i, i + chunkSize)
      const detailedCommits = await Promise.all(
        chunk.map(async (commit: GitHubCommitSummary) => {
          try {
            return await fetchCommitDetails(
              session.accessToken!,
              owner,
              repo,
              commit.sha
            )
          } catch (error) {
            console.error("Error fetching commit details:", error)
            return null
          }
        })
      )

      detailedCommits.forEach((detail) => {
        if (!detail) {
          return
        }

        analyzedCommits.push(toAnalyzedCommit(detail))
      })
    }

    const { score, insights } = generateInsightsAndScore(analyzedCommits)

    // Save results directly (no interactive transaction — Prisma Accelerate
    // times out with hundreds of sequential remote creates).
    // If something fails mid-way, the analysis stays in "processing" status.

    for (const commit of analyzedCommits) {
      const savedCommit = await prisma.commit.create({
        data: {
          analysisId: analysis.id,
          repositoryId,
          githubCommitSha: commit.sha,
          authorName: commit.authorName,
          authorEmail: commit.authorEmail,
          message: commit.message,
          committedAt: commit.date,
          additions: commit.additions,
          deletions: commit.deletions,
          changedFilesCount: commit.changedFilesCount,
        },
      })

      if (commit.files.length > 0) {
        const topFiles = [...commit.files]
          .sort((a, b) => b.changes - a.changes)
          .slice(0, 5)

        for (const file of topFiles) {
          await prisma.fileChange.create({
            data: {
              analysisId: analysis.id,
              repositoryId,
              commitId: savedCommit.id,
              filePath: file.filename,
              additions: file.additions,
              deletions: file.deletions,
              changes: file.changes,
              status: file.status,
            },
          })
        }
      }
    }

    for (const insight of insights) {
      await prisma.insight.create({
        data: {
          analysisId: analysis.id,
          type: insight.type,
          title: insight.title,
          description: insight.description,
          severity: insight.severity,
          recommendation: insight.recommendation,
        },
      })
    }

    await prisma.analysis.update({
      where: { id: analysis.id },
      data: {
        status: "completed",
        score,
        totalCommits: analyzedCommits.length,
        totalAuthors: new Set(analyzedCommits.map((c) => c.authorEmail)).size,
        completedAt: new Date(),
      },
    })

    return NextResponse.json({ success: true, analysisId: analysis.id })
  } catch (error) {
    console.error("Analysis Error:", error)
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 })
  }
}
