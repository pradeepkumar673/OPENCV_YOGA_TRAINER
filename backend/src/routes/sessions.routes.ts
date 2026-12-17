import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import {
  ApiErrorResponseSchema,
  CreatePainLogInputSchema,
  UpdatePainLogInputSchema,
} from '@yoga/shared';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  createOwnedPainLog,
  getOwnedPainLogById,
  listOwnedPainLogs,
  softDeleteOwnedPainLog,
  updateOwnedPainLog,
} from '../services/ownership.js';
import {
  getOwnedDashboardSummary,
  getOwnedDashboardTrends,
  getOwnedSessionById,
  listOwnedSessions,
  logSessionSafetyEvent,
  softDeleteOwnedSession,
  startUserSession,
  transitionUserSession,
  updateOwnedProgressPreference,
} from '../services/session.service.js';

const UuidParamSchema = z.string().uuid();

function makeRequireDb(prisma: PrismaClient | null) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!prisma) {
      res.status(503).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'DB_UNCONFIGURED',
            message: 'Database connection is not configured.',
          },
        })
      );
      return;
    }
    next();
  };
}

export function createSessionsRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.post('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const session = await startUserSession(prisma!, req.auth!.userId, req.body);
      res.status(201).json({ data: { session } });
    } catch (err) {
      next(err);
    }
  });

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await listOwnedSessions(prisma!, req.auth!.userId, req.query);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const session = await getOwnedSessionById(
        prisma!,
        req.auth!.userId,
        String(req.params.id ?? '')
      );
      res.status(200).json({ data: { session } });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await transitionUserSession(
        prisma!,
        req.auth!.userId,
        String(req.params.id ?? ''),
        req.body
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/complete', async (req: AuthenticatedRequest, res, next) => {
    try {
      const body =
        req.body && typeof req.body === 'object'
          ? {
              ...(req.body as Record<string, unknown>),
              status: (req.body as Record<string, unknown>).status ?? 'completed',
            }
          : { status: 'completed' };
      const result = await transitionUserSession(
        prisma!,
        req.auth!.userId,
        String(req.params.id ?? ''),
        body
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/safety-events', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await logSessionSafetyEvent(
        prisma!,
        req.auth!.userId,
        String(req.params.id ?? ''),
        req.body
      );
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      await softDeleteOwnedSession(prisma!, req.auth!.userId, String(req.params.id ?? ''));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createPainLogsRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const logs = await listOwnedPainLogs(prisma!, req.auth!.userId);
      res.status(200).json({ data: logs });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req: AuthenticatedRequest, res, next) => {
    const parsed = CreatePainLogInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid pain log input.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }
    try {
      const created = await createOwnedPainLog(prisma!, req.auth!.userId, parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
    const idCheck = UuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(404).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'NOT_FOUND', message: 'Pain log not found.' },
        })
      );
      return;
    }
    try {
      const row = await getOwnedPainLogById(prisma!, req.auth!.userId, idCheck.data);
      res.status(200).json({ data: row });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req: AuthenticatedRequest, res, next) => {
    const idCheck = UuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(404).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'NOT_FOUND', message: 'Pain log not found.' },
        })
      );
      return;
    }
    const parsed = UpdatePainLogInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid pain log update payload.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }
    try {
      const updated = await updateOwnedPainLog(
        prisma!,
        req.auth!.userId,
        idCheck.data,
        parsed.data
      );
      res.status(200).json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
    const idCheck = UuidParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      res.status(404).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'NOT_FOUND', message: 'Pain log not found.' },
        })
      );
      return;
    }
    try {
      await softDeleteOwnedPainLog(prisma!, req.auth!.userId, idCheck.data);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createProgressRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.get('/summary', async (req: AuthenticatedRequest, res, next) => {
    try {
      const summary = await getOwnedDashboardSummary(prisma!, req.auth!.userId, req.query);
      res.status(200).json({ data: summary });
    } catch (err) {
      next(err);
    }
  });

  router.get('/trends', async (req: AuthenticatedRequest, res, next) => {
    try {
      const trends = await getOwnedDashboardTrends(prisma!, req.auth!.userId, req.query);
      res.status(200).json({ data: trends });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/preference', async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await updateOwnedProgressPreference(prisma!, req.auth!.userId, req.body);
      res.status(200).json({ data: { progressState: updated } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
