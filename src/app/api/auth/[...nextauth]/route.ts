import type { NextRequest } from "next/server"
import NextAuth from "next-auth"

import { buildAuthOptions } from "@/auth"

type RouteContext = {
  params: Promise<{ nextauth: string[] }>
}

export async function GET(request: NextRequest, context: RouteContext) {
  return NextAuth(request, context, await buildAuthOptions(request))
}

export async function POST(request: NextRequest, context: RouteContext) {
  return NextAuth(request, context, await buildAuthOptions(request))
}
