import { getGitHubAuthState } from "@/auth"
import { GitHubOAuthConfigCard } from "@/components/GitHubOAuthConfigCard"

type SettingsPageProps = {
  searchParams: Promise<{
    oauth?: string
  }>
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const { oauth } = await searchParams
  const githubAuthState = await getGitHubAuthState()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Configuracoes</h2>
        <p className="text-muted-foreground">
          Defina o GitHub OAuth deste navegador sem salvar client ID ou secret
          no banco.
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
        redirectPath="/dashboard/settings"
        source={githubAuthState.source}
      />
    </div>
  )
}
