import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"

import { cookies } from "next/headers"
import type { NextRequest } from "next/server"

export const GITHUB_OAUTH_COOKIE_NAME = "commitiq_github_oauth"

export type GitHubOAuthCredentials = {
  clientId: string
  clientSecret: string
}

export type GitHubOAuthSource = "cookie" | "env" | "none"

type GitHubOAuthState = {
  credentials: GitHubOAuthCredentials | null
  enabled: boolean
  source: GitHubOAuthSource
}

function getCookieSecret() {
  return (
    process.env.AUTH_SECRET ??
    process.env.NEXTAUTH_SECRET ??
    "commitiq-local-dev-cookie-secret"
  )
}

function getEncryptionKey() {
  return createHash("sha256").update(getCookieSecret()).digest()
}

function normalizeCredentials(
  credentials: Partial<GitHubOAuthCredentials> | null
): GitHubOAuthCredentials | null {
  if (!credentials?.clientId || !credentials.clientSecret) {
    return null
  }

  const clientId = credentials.clientId.trim()
  const clientSecret = credentials.clientSecret.trim()

  if (!clientId || !clientSecret) {
    return null
  }

  return {
    clientId,
    clientSecret,
  }
}

function getEnvCredentials() {
  return normalizeCredentials({
    clientId: process.env.AUTH_GITHUB_ID ?? process.env.GITHUB_ID ?? "",
    clientSecret:
      process.env.AUTH_GITHUB_SECRET ?? process.env.GITHUB_SECRET ?? "",
  })
}

export function encodeGitHubOAuthConfig(credentials: GitHubOAuthCredentials) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv)
  const payload = Buffer.from(JSON.stringify(credentials), "utf8")
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()])
  const tag = cipher.getAuthTag()

  return [iv, tag, encrypted].map((chunk) => chunk.toString("base64url")).join(".")
}

export function decodeGitHubOAuthConfig(value: string | undefined) {
  if (!value) {
    return null
  }

  const [ivPart, tagPart, encryptedPart] = value.split(".")

  if (!ivPart || !tagPart || !encryptedPart) {
    return null
  }

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      Buffer.from(ivPart, "base64url")
    )
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"))

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedPart, "base64url")),
      decipher.final(),
    ])

    return normalizeCredentials(
      JSON.parse(decrypted.toString("utf8")) as GitHubOAuthCredentials
    )
  } catch {
    return null
  }
}

function createState(
  credentials: GitHubOAuthCredentials | null,
  source: GitHubOAuthSource
): GitHubOAuthState {
  return {
    credentials,
    enabled: Boolean(credentials),
    source: credentials ? source : "none",
  }
}

export function getGitHubOAuthConfigFromRequest(request: NextRequest) {
  const cookieValue = request.cookies.get(GITHUB_OAUTH_COOKIE_NAME)?.value
  const cookieCredentials = decodeGitHubOAuthConfig(cookieValue)

  if (cookieCredentials) {
    return createState(cookieCredentials, "cookie")
  }

  return createState(getEnvCredentials(), getEnvCredentials() ? "env" : "none")
}

export async function getGitHubOAuthState() {
  const cookieStore = await cookies()
  const cookieValue = cookieStore.get(GITHUB_OAUTH_COOKIE_NAME)?.value
  const cookieCredentials = decodeGitHubOAuthConfig(cookieValue)

  if (cookieCredentials) {
    return createState(cookieCredentials, "cookie")
  }

  const envCredentials = getEnvCredentials()
  return createState(envCredentials, envCredentials ? "env" : "none")
}
