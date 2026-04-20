"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type Repo = {
  id: string
  name: string
  fullName: string
  private: boolean
  githubRepoId: number
  owner: string
  lastAnalyzedAt?: string | null
  persisted?: boolean
}

type RepositoriesResponse = {
  repositories: Repo[]
  databaseAvailable?: boolean
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Erro inesperado"
}

export default function RepositoriesPage() {
  const router = useRouter()
  const [repos, setRepos] = useState<Repo[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzingId, setAnalyzingId] = useState<string | null>(null)
  const [databaseAvailable, setDatabaseAvailable] = useState(true)

  useEffect(() => {
    let active = true

    async function loadRepos() {
      setLoading(true)

      try {
        const response = await fetch("/api/repos")
        if (!response.ok) {
          throw new Error("Falha ao carregar repositorios")
        }

        const data = (await response.json()) as RepositoriesResponse
        if (active) {
          setRepos(data.repositories)
          setDatabaseAvailable(data.databaseAvailable !== false)
        }
      } catch {
        if (active) {
          toast.error("Erro ao carregar repositorios do GitHub")
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadRepos()

    return () => {
      active = false
    }
  }, [])

  async function handleAnalyze(repo: Repo) {
    setAnalyzingId(repo.id)
    toast.info(`Iniciando analise de ${repo.name}. Isso pode levar ate um minuto.`)

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repositoryId: repo.id,
          owner: repo.owner,
          repo: repo.name,
        }),
      })

      const data = (await response.json()) as { error?: string }

      if (!response.ok) {
        throw new Error(data.error || "Falha ao iniciar analise")
      }

      toast.success("Analise concluida com sucesso.")
      router.push(`/dashboard/repos/${repo.id}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
      setAnalyzingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Repositorios</h2>
          <p className="text-muted-foreground">
            O processo de ingestao analisara os ultimos 100 commits.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Seus repositorios ({repos.length})</CardTitle>
          <CardDescription>
            Escolha qual repositorio voce deseja inspecionar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!databaseAvailable ? (
            <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              O GitHub conectou corretamente, mas o banco nao esta disponivel.
              A lista foi carregada direto da API do GitHub. Para analisar e
              salvar resultados, primeiro corrija o `DATABASE_URL`.
            </div>
          ) : null}
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Visibilidade</TableHead>
                  <TableHead>Ultima analise</TableHead>
                  <TableHead className="text-right">Acao</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {repos.map((repo) => (
                  <TableRow key={repo.id}>
                    <TableCell className="font-medium">{repo.fullName}</TableCell>
                    <TableCell>
                      <Badge variant={repo.private ? "secondary" : "outline"}>
                        {repo.private ? "Privado" : "Publico"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {repo.lastAnalyzedAt
                        ? new Date(repo.lastAnalyzedAt).toLocaleDateString()
                        : "Nunca"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="default"
                        size="sm"
                        disabled={analyzingId === repo.id || repo.persisted === false}
                        onClick={() => void handleAnalyze(repo)}
                      >
                        {analyzingId === repo.id ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Analisando
                          </>
                        ) : repo.persisted === false ? (
                          "Configure o banco"
                        ) : (
                          "Analisar"
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
