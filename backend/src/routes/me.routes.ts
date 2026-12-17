import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  ConsentUpdateInputSchema,
  CreatePainLogInputSchema,
  OnboardingInputSchema,
  UpdatePainLogInputSchema,
} from '@yoga/shared';
import type { AuthenticatedRequest, IdentityRequest } from '../middleware/auth.js';
import {
  bootstrapUserProfile,
  getOnboardingAndConsents,
  requestAccountDeletion,
  saveOnboardingAndConsents,
  updateConsentRecord,
} from '../services/intake.service.js';
import {
  createOwnedPainLog,
  getOwnedPainLogById,
  getOwnedProfile,
  listOwnedPainLogs,
  softDeleteOwnedPainLog,
  updateOwnedPainLog,
} from '../services/ownership.js';

const UuidParamSchema = z.string().uuid();
const BootstrapInputSchema = z.object({
  displayName: z.string().trim().min(1).max(100).optional(),
});

export function createMeRouter(options: {
  prisma: PrismaClient | null;
  supabaseAdmin: SupabaseClient | null;
  requireIdentity: ReturnType<
    typeof import('../middleware/auth.js').createRequireIdentityMiddleware
  >;
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>;
}) {
  const { prisma, supabaseAdmin, requireIdentity, requireAuth } = options;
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

  // Identity-only endpoints for initial profile provisioning / onboarding
  router.post('/bootstrap', requireIdentity, async (req: IdentityRequest, res, next) => {
    const parsed = BootstrapInputSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: { code: 'VALIDATION_ERROR', message: 'Invalid bootstrap payload.' },
        })
      );
      return;
    }

    try {
      const profile = await bootstrapUserProfile(
        prisma!,
        req.authIdentity!.supabaseAuthId,
        parsed.data.displayName
      );
      res.status(200).json({ data: profile });
    } catch (err) {
      next(err);
    }
  });

  router.put('/onboarding', requireIdentity, async (req: IdentityRequest, res, next) => {
    const parsed = OnboardingInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid onboarding preferences payload.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }

    try {
      const result = await saveOnboardingAndConsents(
        prisma!,
        req.authIdentity!.supabaseAuthId,
        parsed.data
      );
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  // Profile-scoped authenticated endpoints
  router.use(requireAuth);

  router.get('/profile', async (req: AuthenticatedRequest, res, next) => {
    try {
      const profile = await getOwnedProfile(prisma!, req.auth!.userId);
      res.status(200).json({ data: profile });
    } catch (err) {
      next(err);
    }
  });

  router.get('/onboarding', async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await getOnboardingAndConsents(prisma!, req.auth!.userId);
      res.status(200).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  router.put('/consent', async (req: AuthenticatedRequest, res, next) => {
    const parsed = ConsentUpdateInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid consent update payload.',
            details: parsed.error.issues,
          },
        })
      );
      return;
    }

    try {
      const record = await updateConsentRecord(prisma!, req.auth!.userId, parsed.data);
      res.status(200).json({ data: record });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/', async (req: AuthenticatedRequest, res, next) => {
    try {
      await requestAccountDeletion(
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
