import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  CreatePainLogInputSchema,
  UpdatePainLogInputSchema,
} from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  createOwnedPainLog,
  getOwnedPainLogById,
  getOwnedProfile,
  listOwnedPainLogs,
  softDeleteOwnedPainLog,
  updateOwnedPainLog,
} from '../services/ownership.js';

const UuidParamSchema = z.string().uuid();

export function createMeRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();

  router.use((_req, res, next) => {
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
  });

  router.use(requireAuth);

  router.get('/profile', async (req: AuthenticatedRequest, res, next) => {
    try {
      const profile = await getOwnedProfile(prisma!, req.auth!.userId);
      res.status(200).json({ data: profile });
    } catch (err) {
      next(err);
    }
  });

  router.get('/pain-logs', async (req: AuthenticatedRequest, res, next) => {
    try {
      const logs = await listOwnedPainLogs(prisma!, req.auth!.userId);
      res.status(200).json({ data: logs });
    } catch (err) {
      next(err);
    }
  });

  router.get('/pain-logs/:id', async (req: AuthenticatedRequest, res, next) => {
    const idParsed = UuidParamSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'VALIDATION_ERROR', message: 'Invalid pain log identifier.' },
        })
      );
      return;
    }

    try {
      const log = await getOwnedPainLogById(prisma!, req.auth!.userId, idParsed.data);
      res.status(200).json({ data: log });
    } catch (err) {
      next(err);
    }
  });

  router.post('/pain-logs', async (req: AuthenticatedRequest, res, next) => {
    const parsed = CreatePainLogInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid pain log payload.',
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

  router.patch('/pain-logs/:id', async (req: AuthenticatedRequest, res, next) => {
    const idParsed = UuidParamSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'VALIDATION_ERROR', message: 'Invalid pain log identifier.' },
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
        idParsed.data,
        parsed.data
      );
      res.status(200).json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/pain-logs/:id', async (req: AuthenticatedRequest, res, next) => {
    const idParsed = UuidParamSchema.safeParse(req.params.id);
    if (!idParsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'VALIDATION_ERROR', message: 'Invalid pain log identifier.' },
        })
      );
      return;
    }

    try {
      await softDeleteOwnedPainLog(prisma!, req.auth!.userId, idParsed.data);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
