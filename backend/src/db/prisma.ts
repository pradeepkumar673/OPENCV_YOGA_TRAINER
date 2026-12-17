import { PrismaClient } from '@prisma/client';

let sharedPrisma: PrismaClient | null = null;

export function getPrismaClient(): PrismaClient | null {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.trim().length === 0) {
    return null;
  }

  if (!sharedPrisma) {
    sharedPrisma = new PrismaClient();
  }

  return sharedPrisma;
}

export async function checkDatabaseHealth(
  prisma: Pick<PrismaClient, '$queryRaw'> | null
): Promise<{ status: 'ok' | 'unconfigured' | 'unavailable'; latencyMs: number | null }> {
  if (!prisma) {
    return { status: 'unconfigured', latencyMs: null };
  }

  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', latencyMs: Date.now() - started };
  } catch {
    return { status: 'unavailable', latencyMs: Date.now() - started };
  }
}
