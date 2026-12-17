import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { HealthReadyResponseSchema, HealthResponseSchema } from '@yoga/shared';
import { checkEnvSummary, getEnvConfig } from '../config/env.js';
import { checkDatabaseHealth } from '../db/prisma.js';

export interface HealthRouterOptions {
  envSource?: NodeJS.ProcessEnv;
  prisma?: PrismaClient | null;
  version?: string;
}

export function createHealthRouter({
  envSource = process.env,
  prisma = null,
  version = '0.1.0',
}: HealthRouterOptions = {}) {
  const router = Router();

  router.get('/', (_req, res) => {
    const config = getEnvConfig(envSource);
    const envSummary = checkEnvSummary(envSource);

    const payload = HealthResponseSchema.parse({
      status: 'ok',
      service: 'ai-yoga-therapy-api',
      version,
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      env: envSummary,
    });

    res.status(200).json(payload);
  });

  router.get('/ready', async (_req, res) => {
    const config = getEnvConfig(envSource);
    const envSummary = checkEnvSummary(envSource);
    const dbCheck = await checkDatabaseHealth(prisma);
    const ready = envSummary.ready && dbCheck.status === 'ok';

    const payload = HealthReadyResponseSchema.parse({
      status: ready ? 'ready' : 'degraded',
      service: 'ai-yoga-therapy-api',
      version,
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
      database: dbCheck,
      env: envSummary,
    });

    res.status(ready ? 200 : 503).json(payload);
  });

  return router;
}
