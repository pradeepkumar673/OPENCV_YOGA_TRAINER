import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { ApiErrorResponseSchema, SafetyRulesResponseSchema } from '@yoga/shared';
import { listSafetyRulesForApi } from '../services/safetyRules.service.js';

export function createSafetyRulesRouter(prisma: PrismaClient | null) {
  const router = Router();

  router.get('/', async (req, res, next) => {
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

    try {
      const includeDemo = req.query.includeDemo === 'true';
      const payload = await listSafetyRulesForApi(prisma, { includeDemo });
      res.status(200).json(SafetyRulesResponseSchema.parse(payload));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
