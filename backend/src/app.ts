import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import { ApiErrorResponseSchema } from '@yoga/shared';
import { getEnvConfig } from './config/env.js';
import {
  createSupabaseServerClient,
  createSupabaseTokenVerifier,
  type TokenVerifier,
} from './lib/supabase.js';
import {
  createRequireAuthMiddleware,
  createRequireIdentityMiddleware,
  type ProfileResolver,
} from './middleware/auth.js';
import { createAiRouter, createReportsRouter } from './routes/aiAndReports.routes.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createIntakeRouter } from './routes/intake.routes.js';
import { createMeRouter } from './routes/me.routes.js';
import { createPlanningGateRouter } from './routes/planningGate.routes.js';
import { createPrivacyRouter } from './routes/privacy.routes.js';
import {
  createAdminPosesRouter,
  createConditionsRouter,
  createPosesRouter,
  type AdminResolver,
} from './routes/poses.routes.js';
import { createSafetyRulesRouter } from './routes/safetyRules.routes.js';
import {
  createPainLogsRouter,
  createProgressRouter,
  createSessionsRouter,
} from './routes/sessions.routes.js';
import { createProfileResolver } from './services/ownership.js';

export interface CreateAppOptions {
  envSource?: NodeJS.ProcessEnv;
  prisma?: PrismaClient | null;
  verifyToken?: TokenVerifier;
  resolveProfile?: ProfileResolver;
  isAdminResolver?: AdminResolver;
}

export function createApp({
  envSource = process.env,
  prisma = null,
  verifyToken,
  resolveProfile,
  isAdminResolver,
}: CreateAppOptions = {}) {
  const app = express();
  const config = getEnvConfig(envSource);

  const supabaseAdmin = createSupabaseServerClient(envSource);
  const tokenVerifier = verifyToken ?? createSupabaseTokenVerifier(envSource);
  const profileResolver: ProfileResolver =
    resolveProfile ??
    (prisma ? createProfileResolver(prisma) : async (_supabaseAuthId: string) => null);

  const requireIdentity = createRequireIdentityMiddleware({
    verifyToken: tokenVerifier,
  });

  const requireAuth = createRequireAuthMiddleware({
    verifyToken: tokenVerifier,
    resolveProfile: profileResolver,
  });

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: config.clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', createHealthRouter({ envSource, prisma }));
  app.use('/api/safety-rules', createSafetyRulesRouter(prisma));
  app.use('/api/me', createMeRouter({ prisma, supabaseAdmin, requireIdentity, requireAuth }));
  app.use('/api/intake', createIntakeRouter(prisma, requireAuth));
  app.use('/api/poses', createPosesRouter(prisma, requireAuth));
  app.use('/api/conditions', createConditionsRouter(prisma, requireAuth));
  app.use(
    '/api/admin/poses',
    createAdminPosesRouter({ prisma, requireAuth, supabaseAdmin, isAdminResolver })
  );
  app.use('/api/sessions', createSessionsRouter(prisma, requireAuth));
  app.use('/api/pain-logs', createPainLogsRouter(prisma, requireAuth));
  app.use('/api/progress', createProgressRouter(prisma, requireAuth));
  app.use('/api/ai', createAiRouter(prisma, requireAuth, { envSource }));
  app.use('/api/reports', createReportsRouter(prisma, supabaseAdmin, requireAuth));
  app.use('/api/privacy', createPrivacyRouter(prisma, supabaseAdmin, requireAuth));
  app.use('/api', createPlanningGateRouter(prisma, requireAuth));

  app.use((_req, res) => {
    const body = ApiErrorResponseSchema.parse({
      error: {
        code: 'NOT_FOUND',
        message: 'Requested endpoint was not found.',
      },
    });
    res.status(404).json(body);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;

    if (status >= 500 && process.env.NODE_ENV !== 'production') {
      console.error('[api] Unhandled server error:', err);
    }

    const code =
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      typeof (err as { code: unknown }).code === 'string'
        ? (err as { code: string }).code
        : status >= 500
          ? 'INTERNAL_ERROR'
          : 'REQUEST_ERROR';

    const details =
      typeof err === 'object' &&
      err !== null &&
      'details' in err &&
      Array.isArray((err as { details: unknown }).details)
        ? (err as { details: unknown[] }).details
        : undefined;

    const body = ApiErrorResponseSchema.parse({
      error: {
        code,
        message:
          status >= 500
            ? 'An unexpected server error occurred.'
            : err instanceof Error
              ? err.message
              : 'Request failed.',
        ...(details ? { details } : {}),
      },
    });

    res.status(status).json(body);
  });

  return app;
}
