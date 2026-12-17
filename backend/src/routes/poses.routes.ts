import { Router, type NextFunction, type Request, type Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiErrorResponseSchema, DifficultyTierSchema, PoseCategorySchema } from '@yoga/shared';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  getPoseBySlug,
  getPoseVariantsBySlug,
  listHealthConditions,
  listPoses,
  upsertAdminPose,
  ValidationError,
} from '../services/poseCatalog.service.js';

export type AdminResolver = (supabaseAuthId: string) => Promise<boolean>;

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

export function createPosesRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.get(
    '/',
    requireDb,
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
        const condition = typeof req.query.condition === 'string' ? req.query.condition : undefined;

        let category: ReturnType<typeof PoseCategorySchema.parse> | undefined;
        if (typeof req.query.category === 'string' && req.query.category.length > 0) {
          const parsedCat = PoseCategorySchema.safeParse(req.query.category);
          if (!parsedCat.success) {
            throw new ValidationError('Invalid pose category filter.', parsedCat.error.issues);
          }
          category = parsedCat.data;
        }

        let difficulty: ReturnType<typeof DifficultyTierSchema.parse> | undefined;
        if (typeof req.query.difficulty === 'string' && req.query.difficulty.length > 0) {
          const parsedDiff = DifficultyTierSchema.safeParse(req.query.difficulty);
          if (!parsedDiff.success) {
            throw new ValidationError('Invalid pose difficulty filter.', parsedDiff.error.issues);
          }
          difficulty = parsedDiff.data;
        }

        const poses = await listPoses(prisma!, { q, category, difficulty, condition });
        res.status(200).json({
          data: {
            poses,
            total: poses.length,
            containsDemoSeedContent: poses.some((p) => p.isDemoSeed),
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/:slug/variants',
    requireDb,
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const slug = String(req.params.slug ?? '');
        const result = await getPoseVariantsBySlug(prisma!, slug);
        res.status(200).json({ data: result });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/:slug',
    requireDb,
    requireAuth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const slug = String(req.params.slug ?? '');
        const pose = await getPoseBySlug(prisma!, slug);
        res.status(200).json({ data: { pose } });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

export function createConditionsRouter(
  prisma: PrismaClient | null,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>
) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  router.get('/', requireDb, requireAuth, async (_req, res, next) => {
    try {
      const conditions = await listHealthConditions(prisma!);
      res.status(200).json({
        data: {
          conditions,
          containsDemoSeedContent: conditions.some((c) => c.isDemoSeed),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export interface CreateAdminPosesRouterOptions {
  prisma: PrismaClient | null;
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createRequireAuthMiddleware>;
  supabaseAdmin: SupabaseClient | null;
  isAdminResolver?: AdminResolver;
}

export function createAdminPosesRouter({
  prisma,
  requireAuth,
  supabaseAdmin,
  isAdminResolver,
}: CreateAdminPosesRouterOptions) {
  const router = Router();
  const requireDb = makeRequireDb(prisma);

  const requireAdmin = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const supabaseAuthId = req.auth?.supabaseAuthId;
      if (!supabaseAuthId) {
        res.status(401).json(
          ApiErrorResponseSchema.parse({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication token is required.',
            },
          })
        );
        return;
      }

      let isAdmin = false;
      if (isAdminResolver) {
        isAdmin = await isAdminResolver(supabaseAuthId);
      } else if (supabaseAdmin) {
        const { data } = await supabaseAdmin.auth.admin.getUserById(supabaseAuthId);
        const role = data.user?.app_metadata?.role;
        isAdmin = role === 'admin' || role === 'clinical_reviewer';
      }

      if (!isAdmin) {
        res.status(403).json(
          ApiErrorResponseSchema.parse({
            error: {
              code: 'FORBIDDEN_ADMIN_ONLY',
              message:
                'Only authorised clinical/content reviewers may manage pose library entries.',
            },
          })
        );
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };

  router.post(
    '/',
    requireDb,
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const pose = await upsertAdminPose(prisma!, req.auth!.userId, req.body);
        res.status(201).json({ data: { pose } });
      } catch (err) {
        next(err);
      }
    }
  );

  router.put(
    '/:slug',
    requireDb,
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const body =
          req.body && typeof req.body === 'object'
            ? { ...(req.body as Record<string, unknown>), slug: String(req.params.slug ?? '') }
            : { slug: String(req.params.slug ?? '') };
        const pose = await upsertAdminPose(prisma!, req.auth!.userId, body);
        res.status(200).json({ data: { pose } });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
