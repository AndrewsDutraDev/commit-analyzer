import { NextRequest, NextResponse } from "next/server"

import {
  encodeGitHubOAuthConfig,
  GITHUB_OAUTH_COOKIE_NAME,
} from "@/lib/github-oauth-config"

const NEXT_AUTH_COOKIE_NAMES = [
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.callback-url",
  "__Secure-next-auth.callback-url",
  "next-auth.csrf-token",
  "__Host-next-auth.csrf-token",
]

function normalizeRedirectPath(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return "/"
  }

  return value
}

function withStatus(path: string, status: string) {
  const url = new URL(path, "http://localhost")
  url.searchParams.set("oauth", status)
  return `${url.pathname}${url.search}`
}

function clearNextAuthCookies(response: NextResponse) {
  for (const cookieName of NEXT_AUTH_COOKIE_NAMES) {
    response.cookies.delete(cookieName)
  }
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const action = formData.get("action")
  const redirectPath = normalizeRedirectPath(formData.get("redirectTo"))
  const redirectUrl = new URL(withStatus(redirectPath, "saved"), request.url)

  if (action === "reset-session") {
    const response = NextResponse.redirect(
      new URL(withStatus(redirectPath, "session-reset"), request.url)
    )

    clearNextAuthCookies(response)
    return response
  }

  if (action === "clear") {
    const response = NextResponse.redirect(
      new URL(withStatus(redirectPath, "cleared"), request.url)
    )

    response.cookies.delete(GITHUB_OAUTH_COOKIE_NAME)
    clearNextAuthCookies(response)
    return response
  }

  const clientId =
    typeof formData.get("githubClientId") === "string"
      ? formData.get("githubClientId")?.toString().trim()
      : ""
  const clientSecret =
    typeof formData.get("githubClientSecret") === "string"
      ? formData.get("githubClientSecret")?.toString().trim()
      : ""

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(withStatus(redirectPath, "invalid"), request.url)
    )
  }

  const response = NextResponse.redirect(redirectUrl)
  response.cookies.set(GITHUB_OAUTH_COOKIE_NAME, encodeGitHubOAuthConfig({
    clientId,
    clientSecret,
  }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
  clearNextAuthCookies(response)

  return response
}
