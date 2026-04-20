import { cookies } from "next/headers"
import type { NextRequest } from "next/server"
import NextAuth, { type NextAuthOptions, getServerSession } from "next-auth"
import GitHubProvider from "next-auth/providers/github"

import {
  getGitHubOAuthConfigFromRequest,
  getGitHubOAuthState,
} from "@/lib/github-oauth-config"

const authSecret =
  process.env.AUTH_SECRET ??
  process.env.NEXTAUTH_SECRET ??
  "commitiq-local-dev-auth-secret"

type GitHubProviderConfig = {
  clientId: string
  clientSecret: string
}

function createProviders(githubConfig: GitHubProviderConfig | null) {
  if (!githubConfig) {
    return []
  }

  return [
    GitHubProvider({
      clientId: githubConfig.clientId,
      clientSecret: githubConfig.clientSecret,
      authorization: {
        params: {
          scope: "read:user user:email repo",
        },
      },
    }),
  ]
}

export async function buildAuthOptions(
  request?: NextRequest
): Promise<NextAuthOptions> {
  const githubConfig = request
    ? getGitHubOAuthConfigFromRequest(request).credentials
    : (await getGitHubOAuthState()).credentials

  return {
    secret: authSecret,
    session: {
      strategy: "jwt",
    },
    providers: createProviders(githubConfig),
    callbacks: {
      async jwt({ token, account, profile }) {
        if (account?.access_token) {
          token.accessToken = account.access_token
        }

        if (account?.providerAccountId) {
          token.githubId = account.providerAccountId
        }

        if (profile && typeof profile === "object" && "id" in profile) {
          token.sub = String(profile.id)
        }

        return token
      },
      async session({ session, token }) {
        if (session.user) {
          session.user.id = token.sub ?? ""
        }

        if (typeof token.accessToken === "string") {
          session.accessToken = token.accessToken
        }

        return session
      },
    },
  }
}

export async function auth() {
  return getServerSession(await buildAuthOptions())
}

export async function getGitHubAuthState() {
  return getGitHubOAuthState()
}

export function getGitHubSignInUrl(callbackUrl = "/dashboard") {
  const encodedCallbackUrl = encodeURIComponent(callbackUrl)
  return `/api/auth/signin/github?callbackUrl=${encodedCallbackUrl}`
}

export async function hasGitHubCookieConfig() {
  const cookieStore = await cookies()
  return Boolean(cookieStore.get("commitiq_github_oauth")?.value)
}

export default NextAuth
