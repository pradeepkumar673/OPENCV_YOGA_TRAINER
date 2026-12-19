import * as Sentry from '@sentry/node';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import { ApiErrorResponseSchema } from '@yoga/shared';
import { getEnvConfig } from './config/env.js';
import {
  createSafeRequestLogger,
  reportErrorToSentryIfConfigured,
  type LogSink,
} from './lib/observability.js';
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
import { createApiRateLimiter } from './middleware/rateLimit.js';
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
import { createTtsRouter } from './routes/tts.routes.js';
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
  logSink?: LogSink;
  rateLimitMaxPerMinute?: {
    sensitive?: number;
    aiAndReports?: number;
  };
}

export function createApp({
  envSource = process.env,
  prisma = null,
  verifyToken,
  resolveProfile,
  isAdminResolver,
  logSink,
  rateLimitMaxPerMinute,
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
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    next();
  });
  app.use(createSafeRequestLogger(logSink));
  app.use(
    cors({
      origin: config.clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '256kb' }));

  const sensitiveLimiter = createApiRateLimiter({
    keyPrefix: 'sensitive',
    maxRequests: rateLimitMaxPerMinute?.sensitive ?? 60,
    windowMs: 60_000,
  });
  const aiAndReportLimiter = createApiRateLimiter({
    keyPrefix: 'ai_reports',
    maxRequests: rateLimitMaxPerMinute?.aiAndReports ?? 25,
    windowMs: 60_000,
  });

  app.use('/api/health', createHealthRouter({ envSource, prisma }));
  app.use('/api/tts', aiAndReportLimiter, createTtsRouter({ envSource }));
  app.use('/api/safety-rules', createSafetyRulesRouter(prisma));
  app.use(
    '/api/me',
    sensitiveLimiter,
    createMeRouter({ prisma, supabaseAdmin, requireIdentity, requireAuth })
  );
  app.use('/api/intake', sensitiveLimiter, createIntakeRouter(prisma, requireAuth));
  app.use('/api/poses', createPosesRouter(prisma, requireAuth));
  app.use('/api/conditions', createConditionsRouter(prisma, requireAuth));
  app.use(
    '/api/admin/poses',
    sensitiveLimiter,
    createAdminPosesRouter({ prisma, requireAuth, supabaseAdmin, isAdminResolver })
  );
  app.use('/api/sessions', createSessionsRouter(prisma, requireAuth));
  app.use('/api/pain-logs', createPainLogsRouter(prisma, requireAuth));
  app.use('/api/progress', createProgressRouter(prisma, requireAuth));
  app.use('/api/ai', aiAndReportLimiter, createAiRouter(prisma, requireAuth, { envSource }));
  app.use(
    '/api/reports',
    aiAndReportLimiter,
    createReportsRouter(prisma, supabaseAdmin, requireAuth)
  );
  app.use(
    '/api/privacy',
    sensitiveLimiter,
    createPrivacyRouter(prisma, supabaseAdmin, requireAuth)
  );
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

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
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

    if (status >= 500) {
      const cleanPath = req.originalUrl.split('?')[0] ?? req.path;
      Sentry.captureException(err, { tags: { path: cleanPath, code } });
      void reportErrorToSentryIfConfigured(err, { path: cleanPath, status, code }, envSource);
    }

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
