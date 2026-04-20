"use client"

import Link from "next/link"

import { Badge } from "@/components/ui/badge"

type RepoAnalysis = {
  createdAt: string | Date
  score: number | null
}

type RepoWithAnalysis = {
  id: string
  fullName: string
  analyses: RepoAnalysis[]
}

export function TopReposList({ repos }: { repos: RepoWithAnalysis[] }) {
  const analyzedRepos = repos
    .filter((repo) => repo.analyses.length > 0)
    .sort((repoA, repoB) => {
      const aDate = new Date(repoA.analyses[0].createdAt).getTime()
      const bDate = new Date(repoB.analyses[0].createdAt).getTime()
      return bDate - aDate
    })
    .slice(0, 5)

  if (analyzedRepos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
        <p className="mb-4 text-muted-foreground">
          Nenhum repositorio analisado ainda.
        </p>
        <Link
          href="/dashboard/repos"
          className="font-medium text-emerald-600 hover:underline"
        >
          Ir para Repositorios
        </Link>
      </div>
    )
  }

  function getScoreColor(score: number) {
    if (score >= 80) {
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
    }

    if (score >= 60) {
      return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
    }

    return "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400"
  }

  return (
    <div className="space-y-4">
      {analyzedRepos.map((repo) => {
        const analysis = repo.analyses[0]

        return (
          <Link
            href={`/dashboard/repos/${repo.id}`}
            key={repo.id}
            className="block rounded-md border p-3 transition-all hover:bg-gray-50 dark:hover:bg-zinc-900/50"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium">{repo.fullName}</h4>
                <p className="text-xs text-muted-foreground">
                  {new Date(analysis.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <Badge className={getScoreColor(analysis.score || 0)} variant="secondary">
                  Score: {analysis.score || 0}
                </Badge>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
