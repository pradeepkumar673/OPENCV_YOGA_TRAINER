import { Router } from 'express';
import { HealthReadyResponseSchema, HealthResponseSchema } from '@yoga/shared';
import { checkEnvSummary, getEnvConfig } from '../config/env.js';

export interface HealthRouterOptions {
  envSource?: NodeJS.ProcessEnv;
  version?: string;
}

export function createHealthRouter({
  envSource = process.env,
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

  router.get('/ready', (_req, res) => {
    const config = getEnvConfig(envSource);
    const envSummary = checkEnvSummary(envSource);
    const dbStatus = 'unconfigured' as const;
    const ready = envSummary.ready && dbStatus !== 'unconfigured';

    const payload = HealthReadyResponseSchema.parse({
      status: ready ? 'ready' : 'degraded',
      service: 'ai-yoga-therapy-api',
      version,
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        latencyMs: null,
      },
      env: envSummary,
    });

    res.status(ready ? 200 : 503).json(payload);
  });

  return router;
}
