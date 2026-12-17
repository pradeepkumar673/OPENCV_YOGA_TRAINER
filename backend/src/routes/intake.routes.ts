import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { ApiErrorResponseSchema, IntakeDraftSchema, IntakeSubmissionSchema } from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { getCurrentIntake, saveIntakeDraft, submitIntake } from '../services/intake.service.js';

export function createIntakeRouter(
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

  router.get('/current', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await getCurrentIntake(prisma!, req.auth!.userId);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.put('/draft', async (req: AuthenticatedRequest, res, next) => {
    const parsed = IntakeDraftSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid intake draft payload.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }

    try {
      const result = await saveIntakeDraft(prisma!, req.auth!.userId, parsed.data);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/submit', async (req: AuthenticatedRequest, res, next) => {
    const parsed = IntakeSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid intake submission.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }

    try {
      const result = await submitIntake(prisma!, req.auth!.userId, parsed.data);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
