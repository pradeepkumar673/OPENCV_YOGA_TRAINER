import type { Prisma, PrismaClient } from '@prisma/client';
import {
  buildDeterministicSessionPlan,
  MovementLimitationSchema,
  PlanCreateRequestSchema,
  PlanPreviewRequestSchema,
  PrimaryGoalSchema,
  ConditionSlugSchema,
  type GeneratedPlan,
  type PlanCreateRequest,
  type PlanPreviewRequest,
} from '@yoga/shared';
import { z } from 'zod';
import { assertSafetyGateEligible } from './intake.service.js';
import { loadPoseCatalog, ValidationError } from './poseCatalog.service.js';

export class CannotBuildPlanError extends Error {
  readonly status = 422;
  readonly code = 'CANNOT_BUILD_PLAN';
  readonly details: unknown[];

  constructor(plan: GeneratedPlan) {
    super(
      plan.cannotBuildReason ?? 'Unable to build a safe 15-20 minute session from eligible poses.'
    );
    this.details = [plan];
  }
}

export class PlanNotFoundError extends Error {
  readonly status = 404;
  readonly code = 'PLAN_NOT_FOUND';

  constructor(planId: string) {
    super(`Session plan "${planId}" was not found.`);
  }
}

function parsePrimaryGoal(raw: string): z.infer<typeof PrimaryGoalSchema> {
  const res = PrimaryGoalSchema.safeParse(raw);
  return res.success ? res.data : 'mobility_comfort';
}

function parseConditions(raw: unknown): Array<z.infer<typeof ConditionSlugSchema>> {
  if (!Array.isArray(raw)) return [];
  const out: Array<z.infer<typeof ConditionSlugSchema>> = [];
  for (const item of raw) {
    const parsed = ConditionSlugSchema.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  return out;
}

function parseLimitations(raw: unknown): Array<z.infer<typeof MovementLimitationSchema>> {
  if (!Array.isArray(raw)) return [];
  const out: Array<z.infer<typeof MovementLimitationSchema>> = [];
  for (const item of raw) {
    const parsed = MovementLimitationSchema.safeParse(item);
    if (parsed.success) out.push(parsed.data);
  }
  return out;
}

async function computePlanForUser(
  prisma: PrismaClient,
  userId: string,
  input: PlanPreviewRequest
): Promise<GeneratedPlan> {
  // Always enforce the red-flag & clinician-clearance safety gate first
  const safetyGate = await assertSafetyGateEligible(prisma, userId);

  const submitted = await prisma.healthIntake.findFirst({
    where: { userId, status: 'submitted', deletedAt: null },
    orderBy: { submittedAt: 'desc' },
  });

  const progress =
    typeof prisma.progressState?.findUnique === 'function'
      ? await prisma.progressState.findUnique({ where: { userId } })
      : null;

  const catalog = await loadPoseCatalog(prisma);

  return buildDeterministicSessionPlan(catalog, {
    primaryGoal: parsePrimaryGoal(submitted?.primaryGoal ?? 'mobility_comfort'),
    selectedConditions: parseConditions(submitted?.selectedConditions),
    currentPainRating: submitted?.currentPainRating ?? 0,
    movementLimitations: parseLimitations(submitted?.movementLimitations),
    clinicianClearanceConfirmed: submitted?.clinicianClearanceConfirmed ?? false,
    safetyGate,
    progressionLockedBySafety:
      input.progressionLockedBySafety ?? progress?.progressionLockedBySafety ?? false,
    difficultyPreference: input.difficultyPreference,
    targetMinutes: input.targetMinutes,
    overrides: input.overrides,
  });
}

export async function previewUserPlan(
  prisma: PrismaClient,
  userId: string,
  rawInput: unknown
): Promise<GeneratedPlan> {
  const parsed = PlanPreviewRequestSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid session plan preview parameters.', parsed.error.issues);
  }
  return computePlanForUser(prisma, userId, parsed.data);
}

export async function createAndConfirmPlan(
  prisma: PrismaClient,
  userId: string,
  rawInput: unknown
) {
  const parsed = PlanCreateRequestSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid session plan confirmation payload.', parsed.error.issues);
  }

  const input: PlanCreateRequest = parsed.data;
  const generatedPlan = await computePlanForUser(prisma, userId, input);

  if (generatedPlan.status === 'cannot_build_plan') {
    throw new CannotBuildPlanError(generatedPlan);
  }

  const plan = await prisma.sessionPlan.create({
    data: {
      userId,
      title: input.title ?? generatedPlan.title,
      plannerVersion: generatedPlan.plannerVersion,
      status: 'confirmed',
      targetDurationMin: Math.round(generatedPlan.targetDurationSeconds / 60),
      actualDurationMin: Math.round(generatedPlan.totalDurationSeconds / 60),
      blockedReason: null,
      isDemoSeed: generatedPlan.isDemoCatalog,
      planPayload: generatedPlan as unknown as Prisma.InputJsonValue,
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'session_plan_confirmed',
      resourceType: 'SessionPlan',
      resourceId: plan.id,
      metadata: {
        plannerVersion: generatedPlan.plannerVersion,
        poseCount: generatedPlan.poseCount,
        totalDurationSeconds: generatedPlan.totalDurationSeconds,
      },
    },
  });

  return { plan, generatedPlan };
}

export async function listUserPlans(prisma: PrismaClient, userId: string) {
  return prisma.sessionPlan.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getOwnedPlanById(prisma: PrismaClient, userId: string, planId: string) {
  const uuidCheck = z.string().uuid().safeParse(planId);
  if (!uuidCheck.success) {
    throw new PlanNotFoundError(planId);
  }

  const plan = await prisma.sessionPlan.findFirst({
    where: { id: uuidCheck.data, userId, deletedAt: null },
  });

  if (!plan) {
    throw new PlanNotFoundError(planId);
  }

  return plan;
}
