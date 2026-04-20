import { redirect } from "next/navigation"
import {
  AlertCircle,
  AlertTriangle,
  GitCommit,
  TrendingUp,
} from "lucide-react"

import { auth } from "@/auth"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { prisma } from "@/lib/prisma"

export default async function RepositoryDetail({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) {
    redirect("/")
  }

  const { id } = await params

  if (!prisma) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center">
        <h2 className="text-2xl font-bold">Banco indisponivel</h2>
        <p className="mt-2 text-muted-foreground">
          O detalhe da analise depende do `DATABASE_URL` para carregar os dados salvos.
        </p>
      </div>
    )
  }

  const repo = await prisma.repository.findFirst({
    where: { id, userId: session.user.id },
    include: {
      analyses: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          insights: true,
          commits: {
            orderBy: { committedAt: "desc" },
            take: 20,
          },
          fileChanges: {
            orderBy: { changes: "desc" },
            take: 5,
          },
        },
      },
    },
  })

  if (!repo) {
    return <div>Repositorio nao encontrado.</div>
  }

  const latestAnalysis = repo.analyses[0]
  if (!latestAnalysis) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center">
        <h2 className="text-2xl font-bold">Nenhuma analise encontrada</h2>
        <p className="mt-2 text-muted-foreground">
          Va para Repositorios e clique em Analisar.
        </p>
      </div>
    )
  }

  function getScoreColor(score: number) {
    if (score >= 80) return "text-emerald-500"
    if (score >= 60) return "text-amber-500"
    return "text-rose-500"
  }

  function getInsightIcon(severity: string) {
    switch (severity) {
      case "high":
        return <AlertCircle className="h-5 w-5 text-rose-500" />
      case "medium":
        return <AlertTriangle className="h-5 w-5 text-amber-500" />
      default:
        return <TrendingUp className="h-5 w-5 text-emerald-500" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{repo.name}</h2>
          <p className="text-muted-foreground">{repo.fullName}</p>
        </div>
        <div className="text-right">
          <Badge variant="outline" className="text-xs">
            Ultima analise: {latestAnalysis.createdAt.toLocaleDateString()}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="col-span-1 border-t-4 border-t-emerald-500 dark:border-t-emerald-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Workflow score</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-5xl font-bold ${getScoreColor(latestAnalysis.score || 0)}`}
            >
              {latestAnalysis.score || 0}
              <span className="text-lg text-muted-foreground">/100</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Baseado nas heuristicas do Dev Coach.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Commits analisados
            </CardTitle>
            <GitCommit className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.totalCommits}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Dev Coach insights</CardTitle>
            <CardDescription>
              O que o motor observou no seu historico de commits.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {latestAnalysis.insights.length === 0 ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950/30">
                Excelente. Nenhuma pratica prejudicial detectada recentemente.
              </div>
            ) : (
              latestAnalysis.insights.map((insight) => (
                <div
                  key={insight.id}
                  className="flex gap-4 rounded-md border bg-gray-50 p-4 dark:bg-zinc-900/50"
                >
                  <div className="mt-1">{getInsightIcon(insight.severity)}</div>
                  <div className="flex-1 space-y-1">
                    <h4 className="text-sm font-semibold">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {insight.description}
                    </p>
                    <div className="mt-2 border-t pt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Coach suggestion:{" "}
                      <span className="font-normal">{insight.recommendation}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Top arquivos com alteracoes</CardTitle>
            <CardDescription>Pode indicar forte acoplamento.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {latestAnalysis.fileChanges.map((fileChange) => (
                <div
                  key={fileChange.id}
                  className="flex items-center justify-between border-b pb-2 text-sm last:border-0 last:pb-0"
                >
                  <span
                    className="max-w-[200px] truncate"
                    title={fileChange.filePath}
                  >
                    {fileChange.filePath.split("/").pop()}
                  </span>
                  <Badge variant="secondary">{fileChange.changes} changes</Badge>
                </div>
              ))}
              {latestAnalysis.fileChanges.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Nenhum pico de alteracoes detectado.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Timeline recente</CardTitle>
          <CardDescription>Ultimos commits avaliados na extracao.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {latestAnalysis.commits.map((commit) => (
              <div
                key={commit.id}
                className="flex flex-col justify-between gap-2 border-b pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div>
                  <h4
                    className="max-w-[500px] truncate text-sm font-medium"
                    title={commit.message}
                  >
                    {commit.message}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {commit.authorName} •{" "}
                    {new Date(commit.committedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2 text-xs">
                  <span className="text-emerald-500">+{commit.additions}</span>
                  <span className="text-rose-500">-{commit.deletions}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
