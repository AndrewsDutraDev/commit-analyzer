import { NextResponse } from "next/server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { fetchRepositories, type GitHubRepository } from "@/services/github"

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected error"
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id || !session.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const githubRepos = await fetchRepositories(session.accessToken)

    try {
      if (!prisma) {
        throw new Error("DATABASE_URL is not configured.")
      }

      const db = prisma

      // Ensure the User record exists (JWT strategy doesn't persist users automatically)
      await db.user.upsert({
        where: { id: session.user.id },
        update: {
          name: session.user.name ?? undefined,
          email: session.user.email ?? undefined,
          image: session.user.image ?? undefined,
        },
        create: {
          id: session.user.id,
          name: session.user.name ?? null,
          email: session.user.email ?? null,
          image: session.user.image ?? null,
          githubId: session.user.id,
        },
      })

      const dbRepos = await Promise.all(
        githubRepos.map(async (repo: GitHubRepository) => {
          return db.repository.upsert({
            where: { githubRepoId: repo.id },
            update: {
              name: repo.name,
              fullName: repo.full_name,
              private: repo.private,
              defaultBranch: repo.default_branch,
            },
            create: {
              githubRepoId: repo.id,
              owner: repo.owner.login,
              name: repo.name,
              fullName: repo.full_name,
              private: repo.private,
              defaultBranch: repo.default_branch,
              userId: session.user.id,
            },
          })
        })
      )

      return NextResponse.json({
        repositories: dbRepos.map((repo) => ({
          ...repo,
          persisted: true,
        })),
        databaseAvailable: true,
      })
    } catch (databaseError) {
      console.error("Repos API Database Fallback:", databaseError)

      return NextResponse.json({
        repositories: githubRepos.map((repo) => ({
          id: `github-${repo.id}`,
          name: repo.name,
          fullName: repo.full_name,
          private: repo.private,
          githubRepoId: repo.id,
          owner: repo.owner.login,
          lastAnalyzedAt: null,
          persisted: false,
        })),
        databaseAvailable: false,
      })
    }
  } catch (error) {
    console.error("Repos API Error:", error)
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 })
  }
}
