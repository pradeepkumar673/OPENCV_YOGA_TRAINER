import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiErrorResponseSchema } from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  deleteOwnedAccountAndData,
  exportOwnedUserData,
  getOwnedPrivacySummary,
} from '../services/privacy.service.js';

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

export function createPrivacyRouter(
  prisma: PrismaClient | null,
  supabaseAdmin: SupabaseClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.get('/summary', async (req: AuthenticatedRequest, res, next) => {
    try {
      const summary = await getOwnedPrivacySummary(prisma!, req.auth!.userId);
      res.status(200).json({ data: summary });
    } catch (err) {
      next(err);
    }
  });

  router.get('/export', async (req: AuthenticatedRequest, res, next) => {
    try {
      const payload = await exportOwnedUserData(prisma!, req.auth!.userId);
      const dayStamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="yoga-privacy-export-${dayStamp}.json"`
      );
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ data: payload });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/account', async (req: AuthenticatedRequest, res, next) => {
    try {
      await deleteOwnedAccountAndData(
        prisma!,
        req.auth!.userId,
        req.auth!.supabaseAuthId,
        supabaseAdmin
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
