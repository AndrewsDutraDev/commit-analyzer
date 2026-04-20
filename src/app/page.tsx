import { redirect } from "next/navigation"
import { FileWarning, GitCommitHorizontal, TrendingUp } from "lucide-react"

import { auth, getGitHubAuthState, getGitHubSignInUrl } from "@/auth"
import { GitHubOAuthConfigCard } from "@/components/GitHubOAuthConfigCard"
import { buttonVariants } from "@/components/ui/button"

type HomePageProps = {
  searchParams: Promise<{
    oauth?: string
  }>
}

const signInUrl = getGitHubSignInUrl()

export default async function Home({ searchParams }: HomePageProps) {
  const session = await auth()

  if (session?.user) {
    redirect("/dashboard")
  }

  const { oauth } = await searchParams
  const githubAuthState = await getGitHubAuthState()

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="flex h-16 items-center border-b px-4 lg:px-6">
        <div className="flex items-center justify-center">
          <GitCommitHorizontal className="h-6 w-6 text-emerald-500" />
          <span className="ml-2 text-xl font-bold tracking-tight">CommitIQ</span>
        </div>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          {githubAuthState.enabled ? (
            <a
              href={signInUrl}
              className={buttonVariants({ size: "sm", variant: "outline" })}
            >
              Sign in
            </a>
          ) : (
            <span className="text-sm text-muted-foreground">
              Configure o GitHub OAuth abaixo
            </span>
          )}
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-20">
          <div className="container mx-auto px-4 text-center md:px-6">
            <div className="flex flex-col items-center space-y-8 text-center">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl/none">
                  O seu <span className="text-emerald-500">Dev Coach</span>{" "}
                  pessoal.
                </h1>
                <p className="mx-auto mt-4 max-w-[700px] text-gray-500 md:text-xl dark:text-gray-400">
                  Analise o historico do seu repositorio, descubra padroes de
                  retrabalho e melhore a qualidade das suas entregas com
                  insights baseados em dados reais do seu fluxo de commits.
                </p>
              </div>

              <GitHubOAuthConfigCard
                oauthStatus={
                  oauth === "saved" ||
                  oauth === "cleared" ||
                  oauth === "invalid" ||
                  oauth === "session-reset"
                    ? oauth
                    : null
                }
                redirectPath="/"
                source={githubAuthState.source}
              />
            </div>
          </div>
        </section>

        <section className="w-full border-t bg-gray-50 py-12 dark:bg-zinc-900 md:py-24 lg:py-32">
          <div className="container mx-auto px-4 md:px-6">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="rounded-full bg-emerald-100 p-4 dark:bg-emerald-900/30">
                  <TrendingUp className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h2 className="text-xl font-bold">Metricas de frequencia</h2>
                <p className="text-gray-500 dark:text-gray-400">
                  Saiba quais dias voce e mais produtivo e se as suas entregas
                  estao balanceadas ou em grandes picos.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="rounded-full bg-amber-100 p-4 dark:bg-amber-900/30">
                  <GitCommitHorizontal className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                </div>
                <h2 className="text-xl font-bold">Avaliacao de commits</h2>
                <p className="text-gray-500 dark:text-gray-400">
                  Descubra rapidamente se seus commits sao grandes demais ou se
                  a mensagem precisa seguir melhores padroes.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="rounded-full bg-rose-100 p-4 dark:bg-rose-900/30">
                  <FileWarning className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                </div>
                <h2 className="text-xl font-bold">Deteccao de retrabalho</h2>
                <p className="text-gray-500 dark:text-gray-400">
                  O motor cruza os arquivos mais modificados para apontar
                  modulos com code churn severo.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex w-full shrink-0 flex-col items-center gap-2 border-t px-4 py-6 sm:flex-row md:px-6">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Copyright 2026 CommitIQ. Todos os direitos reservados.
        </p>
      </footer>
    </div>
  )
}
