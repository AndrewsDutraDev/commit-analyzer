import Link from "next/link"

import { getGitHubSignInUrl } from "@/auth"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { GitHubOAuthSource } from "@/lib/github-oauth-config"

type OAuthStatus = "saved" | "cleared" | "invalid" | "session-reset" | null

type GitHubOAuthConfigCardProps = {
  callbackUrl?: string
  oauthStatus?: OAuthStatus
  redirectPath?: string
  source: GitHubOAuthSource
}

function getStatusCopy(status: OAuthStatus) {
  switch (status) {
    case "saved":
      return {
        tone: "success",
        message: "Configuracao salva no cookie da sessao deste navegador.",
      }
    case "cleared":
      return {
        tone: "muted",
        message: "Configuracao removida deste navegador.",
      }
    case "invalid":
      return {
        tone: "error",
        message: "Preencha AUTH_GITHUB_ID e AUTH_GITHUB_SECRET antes de salvar.",
      }
    case "session-reset":
      return {
        tone: "muted",
        message:
          "A sessao antiga foi removida deste navegador. Agora conecte com o GitHub novamente.",
      }
    default:
      return null
  }
}

function getSourceCopy(source: GitHubOAuthSource) {
  switch (source) {
    case "cookie":
      return {
        badge: "Sessao atual",
        description:
          "O login GitHub esta usando a configuracao salva apenas no cookie desta sessao.",
      }
    case "env":
      return {
        badge: "Ambiente",
        description:
          "O login GitHub esta usando a configuracao padrao do ambiente do servidor.",
      }
    default:
      return {
        badge: "Nao configurado",
        description:
          "Preencha os campos abaixo para habilitar o login GitHub sem gravar esses dados no banco.",
      }
  }
}

export function GitHubOAuthConfigCard({
  callbackUrl = "/dashboard",
  oauthStatus = null,
  redirectPath = "/",
  source,
}: GitHubOAuthConfigCardProps) {
  const signInUrl = getGitHubSignInUrl(callbackUrl)
  const statusCopy = getStatusCopy(oauthStatus)
  const sourceCopy = getSourceCopy(source)
  const isConfigured = source !== "none"

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>GitHub OAuth do usuario</CardTitle>
            <CardDescription>{sourceCopy.description}</CardDescription>
          </div>
          <Badge variant={isConfigured ? "secondary" : "outline"}>
            {sourceCopy.badge}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {statusCopy ? (
          <div
            className={[
              "rounded-lg border px-3 py-2 text-sm",
              statusCopy.tone === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "",
              statusCopy.tone === "muted"
                ? "border-border bg-muted/40 text-muted-foreground"
                : "",
              statusCopy.tone === "error"
                ? "border-rose-300 bg-rose-50 text-rose-700"
                : "",
            ].join(" ")}
          >
            {statusCopy.message}
          </div>
        ) : null}

        <form action="/api/oauth-config" method="post" className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectPath} />
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="font-medium">AUTH_GITHUB_ID</span>
              <Input
                name="githubClientId"
                placeholder="Ov23li..."
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <label className="space-y-2 text-sm">
              <span className="font-medium">AUTH_GITHUB_SECRET</span>
              <Input
                name="githubClientSecret"
                type="password"
                placeholder="github_secret_..."
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Salvar no navegador</Button>
            {isConfigured ? (
              <Link
                href={signInUrl}
                className={buttonVariants({ variant: "outline" })}
              >
                Conectar com GitHub
              </Link>
            ) : null}
          </div>
        </form>

        <div className="flex flex-wrap gap-3">
          {isConfigured ? (
            <form action="/api/oauth-config" method="post">
              <input type="hidden" name="action" value="reset-session" />
              <input type="hidden" name="redirectTo" value={redirectPath} />
              <Button type="submit" variant="outline">
                Reiniciar sessao do login
              </Button>
            </form>
          ) : null}
        </div>

        <form action="/api/oauth-config" method="post" className="flex flex-wrap gap-3">
          <input type="hidden" name="action" value="clear" />
          <input type="hidden" name="redirectTo" value={redirectPath} />
          <Button type="submit" variant="ghost">
            Limpar configuracao deste navegador
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
