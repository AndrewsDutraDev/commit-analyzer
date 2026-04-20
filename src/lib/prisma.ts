import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | null | undefined
}

function createPrismaClient() {
  const datasourceUrl = process.env.DATABASE_URL

  if (!datasourceUrl) {
    return null
  }

  if (
    datasourceUrl.startsWith("prisma://") ||
    datasourceUrl.startsWith("prisma+postgres://")
  ) {
    return new PrismaClient({
      accelerateUrl: datasourceUrl,
    })
  }

  if (
    datasourceUrl.startsWith("postgresql://") ||
    datasourceUrl.startsWith("postgres://")
  ) {
    const adapter = new PrismaPg({
      connectionString: datasourceUrl,
    })

    return new PrismaClient({
      adapter,
    })
  }

  return null
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export function isDatabaseConfigured() {
  return Boolean(prisma)
}
