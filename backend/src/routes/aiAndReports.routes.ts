import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiErrorResponseSchema } from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  generateSafeExplanation,
  recordAiExplanationFeedback,
  type GenerateExplanationOptions,
} from '../services/aiExplanation.service.js';
import {
  createOwnedWellnessReport,
  deleteOwnedReport,
  downloadOwnedReportBinary,
  getOwnedReportWithSignedDownload,
  listOwnedReports,
} from '../services/report.service.js';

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

export function createAiRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>,
  explainOptions: GenerateExplanationOptions = {}
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.post('/explain', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await generateSafeExplanation(
        prisma!,
        req.auth!.userId,
        req.body,
        explainOptions
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/feedback', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await recordAiExplanationFeedback(prisma!, req.auth!.userId, req.body);
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createReportsRouter(
  prisma: PrismaClient | null,
  supabaseAdmin: SupabaseClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.use(requireDb, requireAuth);

  router.get('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      const reports = await listOwnedReports(prisma!, req.auth!.userId);
      res.status(200).json({ data: { reports } });
    } catch (err) {
      next(err);
    }
  });

  router.post('/wellness-pdf', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await createOwnedWellnessReport(
        prisma!,
        supabaseAdmin,
        req.auth!.userId,
        req.body
      );
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/download', async (req: AuthenticatedRequest, res, next) => {
    try {
      const { filename, buffer } = await downloadOwnedReportBinary(
        prisma!,
        supabaseAdmin,
        req.auth!.userId,
        String(req.params.id ?? '')
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await getOwnedReportWithSignedDownload(
        prisma!,
        supabaseAdmin,
        req.auth!.userId,
        String(req.params.id ?? '')
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      await deleteOwnedReport(
        prisma!,
        supabaseAdmin,
        req.auth!.userId,
        String(req.params.id ?? '')
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
