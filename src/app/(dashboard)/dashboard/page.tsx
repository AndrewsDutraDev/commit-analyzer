import Link from "next/link"
import { Activity, FolderGit2, Target } from "lucide-react"

import { auth } from "@/auth"
import { TopReposList } from "@/components/TopReposList"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/prisma"

type RepoWithLatestAnalysis = {
  id: string
  fullName: string
  analyses: {
    createdAt: Date
    score: number | null
  }[]
}

type DashboardData = {
  avgScore: number
  totalInsights: number
  totalReposAnalyzed: number
  userRepos: RepoWithLatestAnalysis[]
} | null

async function loadDashboardData(userId: string): Promise<DashboardData> {
  try {
    if (!prisma) {
      return null
    }

    const userRepos = await prisma.repository.findMany({
      where: { userId },
      include: {
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    })

    const totalReposAnalyzed = userRepos.filter((repo) => repo.analyses.length > 0).length

    const scores = userRepos
      .map((repo) => repo.analyses[0]?.score)
      .filter((score): score is number => score != null)
    const avgScore =
      scores.length > 0
        ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length)
        : 0

    const totalInsights = await prisma.insight.count({
      where: { analysis: { repository: { userId } } },
    })

    return {
      avgScore,
      totalInsights,
      totalReposAnalyzed,
      userRepos,
    }
  } catch (error) {
    console.error("Dashboard database error:", error)
    return null
  }
}

export default async function DashboardPage() {
  const session = await auth()
  const dashboardData = await loadDashboardData(session!.user!.id)

  if (!dashboardData) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            O login GitHub funcionou, mas o banco ainda nao esta acessivel.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Banco indisponivel</CardTitle>
            <CardDescription>
              Sem o `DATABASE_URL` funcionando, o app nao consegue salvar analises
              nem montar os cards do dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Voce ja pode abrir a lista de repositorios buscada direto no GitHub.
            </p>
            <Link href="/dashboard/repos" className="text-sm font-medium text-emerald-600 hover:underline">
              Ir para Repositorios
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">Bem vindo ao resumo do seu DevFlow.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Repositorios analisados</CardTitle>
            <FolderGit2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.totalReposAnalyzed}</div>
            <p className="text-xs text-muted-foreground">
              de {dashboardData.userRepos.length} integrados
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Workflow score medio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.avgScore} / 100</div>
            <p className="text-xs text-muted-foreground">qualidade de entrega</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Insights gerados</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.totalInsights}</div>
            <p className="text-xs text-muted-foreground">licoes do Coach AI</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Repositorios recentes</CardTitle>
            <CardDescription>
              Acompanhe a evolucao do score em seus projetos analisados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TopReposList repos={dashboardData.userRepos} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
