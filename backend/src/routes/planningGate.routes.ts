import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { ApiErrorResponseSchema } from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { assertSafetyGateEligible } from '../services/intake.service.js';
import {
  createAndConfirmPlan,
  getOwnedPlanById,
  listUserPlans,
  previewUserPlan,
} from '../services/planner.service.js';

export function createPlanningGateRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();

  const requireDb = (_req: Request, res: Response, next: NextFunction) => {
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

  router.post(
    '/plans/preview',
    requireDb,
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const generatedPlan = await previewUserPlan(prisma!, req.auth!.userId, req.body);
        res.status(200).json({ data: generatedPlan });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/plans', requireDb, requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await createAndConfirmPlan(prisma!, req.auth!.userId, req.body);
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/plans', requireDb, requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const plans = await listUserPlans(prisma!, req.auth!.userId);
      res.status(200).json({ data: { plans } });
    } catch (err) {
      next(err);
    }
  });

  router.get('/plans/:id', requireDb, requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const plan = await getOwnedPlanById(prisma!, req.auth!.userId, String(req.params.id ?? ''));
      res.status(200).json({ data: { plan } });
    } catch (err) {
      next(err);
    }
  });

  router.post('/sessions', requireDb, requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      await assertSafetyGateEligible(prisma!, req.auth!.userId);
      res.status(501).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'SESSION_RUNNER_PENDING_STEP_10',
            message: 'Safety gate passed. Session persistence activates in Step 10.',
          },
        })
      );
    } catch (err) {
      next(err);
    }
  });

  return router;
}
