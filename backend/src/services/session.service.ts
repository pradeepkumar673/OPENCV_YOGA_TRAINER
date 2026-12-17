import type {
  DifficultyTier,
  PrismaClient,
  SafetyEventType,
  SessionPhase,
  SessionPoseStatus,
  SessionStatus,
} from '@prisma/client';
import {
  computeDailyStreak,
  computeDashboardAnalytics,
  CreateSafetyEventInputSchema,
  DashboardQuerySchema,
  evaluateAdaptiveProgression,
  PROGRESSION_RULE_VERSION,
  resolveSafeTimezone,
  SessionFilterQuerySchema,
  StartSessionInputSchema,
  toLocalDateKey,
  TransitionSessionInputSchema,
  UpdateProgressPreferenceInputSchema,
  type AdaptiveProgressionSessionSample,
  type AnalyticsPainLogInput,
  type AnalyticsSessionInput,
} from '@yoga/shared';
import { z } from 'zod';
import { assertSafetyGateEligible } from './intake.service.js';
import { ResourceNotFoundError } from './ownership.js';
import { ValidationError } from './poseCatalog.service.js';

function assertUuid(id: string, resourceName: string): string {
  const check = z.string().uuid().safeParse(id);
  if (!check.success) {
    throw new ResourceNotFoundError(`${resourceName} not found.`);
  }
  return check.data;
}

export async function startUserSession(prisma: PrismaClient, userId: string, rawInput: unknown) {
  await assertSafetyGateEligible(prisma, userId);

  const parsed = StartSessionInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid session start payload.', parsed.error.issues);
  }
  const input = parsed.data;
  const timezone = resolveSafeTimezone(input.timezone);

  let seedPoses: Array<{
    poseSlug: string;
    variantSlug?: string | null;
    sequenceOrder: number;
    phase: 'warmup' | 'main' | 'cooldown';
    plannedSeconds: number;
  }> = [];

  if (input.sessionPlanId) {
    const plan = await prisma.sessionPlan.findFirst({
      where: { id: input.sessionPlanId, userId, deletedAt: null },
    });
    if (!plan) {
      throw new ResourceNotFoundError('Session plan not found.');
    }
    const payload = plan.planPayload as {
      items?: Array<{
        poseSlug: string;
        selectedVariant?: { slug: string } | null;
        sequenceOrder: number;
        phase: 'warmup' | 'main' | 'cooldown';
        plannedSeconds: number;
      }>;
    };
    if (Array.isArray(payload?.items)) {
      seedPoses = payload.items.map((it, idx) => ({
        poseSlug: it.poseSlug,
        variantSlug: it.selectedVariant?.slug ?? null,
        sequenceOrder: it.sequenceOrder ?? idx + 1,
        phase: it.phase ?? 'main',
        plannedSeconds: it.plannedSeconds ?? 60,
      }));
    }
  } else if (input.poses && input.poses.length > 0) {
    seedPoses = input.poses;
  }

  const allDbPoses = await prisma.pose.findMany({
    where: { isEnabled: true },
    include: { variants: { where: { isEnabled: true } } },
  });
  const poseBySlug = new Map(allDbPoses.map((p) => [p.slug, p]));

  const resolvedSeedPoses = seedPoses
    .map((sp) => {
      const dbPose = poseBySlug.get(sp.poseSlug);
      if (!dbPose) return null;
      const dbVar = sp.variantSlug
        ? (dbPose.variants.find((v) => v.slug === sp.variantSlug) ?? null)
        : null;
      return {
        poseId: dbPose.id,
        variantId: dbVar?.id ?? null,
        sequenceOrder: sp.sequenceOrder,
        phase: sp.phase as SessionPhase,
        plannedSeconds: sp.plannedSeconds,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const session = await prisma.session.create({
    data: {
      userId,
      sessionPlanId: input.sessionPlanId ?? null,
      status: 'in_progress',
      ruleVersion: input.ruleVersion,
      timezone,
      plannedPoseCount: resolvedSeedPoses.length,
      completedPoseCount: 0,
      totalWallClockSeconds: 0,
      totalValidHoldSeconds: 0,
      isDemoSeed: false,
      ...(resolvedSeedPoses.length > 0
        ? {
            sessionPoses: {
              create: resolvedSeedPoses.map((sp) => ({
                poseId: sp.poseId,
                variantId: sp.variantId,
                sequenceOrder: sp.sequenceOrder,
                phase: sp.phase,
                plannedSeconds: sp.plannedSeconds,
                actualSeconds: 0,
                validHoldSeconds: 0,
                status: 'pending',
              })),
            },
          }
        : {}),
    },
    include: {
      sessionPoses: {
        orderBy: { sequenceOrder: 'asc' },
        include: { pose: { select: { slug: true, commonNameEn: true, commonNameTa: true } } },
      },
    },
  });

  if (typeof input.prePainRating === 'number') {
    await prisma.painLog.create({
      data: {
        userId,
        sessionId: session.id,
        timing: 'pre_session',
        painRating: input.prePainRating,
        bodyArea: input.preBodyArea ?? null,
        notes: input.prePainNotes ?? null,
        isDemoSeed: false,
      },
    });
  }

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'session_started',
      resourceType: 'Session',
      resourceId: session.id,
      metadata: {
        sessionPlanId: session.sessionPlanId,
        timezone,
        plannedPoseCount: session.plannedPoseCount,
      },
    },
  });

  return session;
}

async function recalculateAndPersistProgress(
  prisma: PrismaClient,
  userId: string,
  timezone: string,
  referenceDate = new Date()
) {
  const existingState =
    typeof prisma.progressState?.findUnique === 'function'
      ? await prisma.progressState.findUnique({ where: { userId } })
      : null;

  const allSessions = await prisma.session.findMany({
    where: { userId, deletedAt: null },
    orderBy: { startedAt: 'desc' },
    include: {
      painLogs: { where: { deletedAt: null }, orderBy: { loggedAt: 'desc' } },
      safetyEvents: { where: { deletedAt: null } },
    },
  });

  const streak = computeDailyStreak(
    allSessions.map((s) => ({
      status: s.status,
      startedAt: s.startedAt,
      completedAt: s.endedAt ?? s.startedAt,
    })),
    { timezone, referenceDate }
  );

  const recentSamples: AdaptiveProgressionSessionSample[] = allSessions
    .filter((s) => s.status !== 'in_progress')
    .slice(0, 5)
    .map((s) => {
      const pre = s.painLogs.find((p) => p.timing === 'pre_session')?.painRating ?? null;
      const post = s.painLogs.find((p) => p.timing === 'post_session')?.painRating ?? null;
      return {
        status: s.status,
        trackingCoveragePct: s.trackingCoveragePct ?? null,
        overallFormScore: s.overallFormScore ?? null,
        safetyEventCount: s.safetyEvents.length,
        postWorseningSymptoms: Boolean(s.postWorseningSymptoms),
        prePainRating: pre,
        postPainRating: post,
      };
    });

  const currentTier = (existingState?.currentDifficultyTier ?? 'gentle') as DifficultyTier;
  const decision = evaluateAdaptiveProgression({
    currentDifficultyTier: currentTier,
    progressionLockedBySafety: Boolean(existingState?.progressionLockedBySafety),
    recentSessions: recentSamples,
  });

  const latestCompletedAt =
    allSessions.find((s) => s.status === 'completed')?.endedAt ??
    allSessions.find((s) => s.status === 'completed')?.startedAt ??
    null;

  const progressState =
    typeof prisma.progressState?.upsert === 'function'
      ? await prisma.progressState.upsert({
          where: { userId },
          update: {
            currentStreakDays: streak.currentStreakDays,
            longestStreakDays: streak.longestStreakDays,
            totalCompletedSessions: streak.totalCompletedSessions,
            lastSessionAt: latestCompletedAt,
            currentDifficultyTier: decision.recommendedDifficultyTier as DifficultyTier,
            progressionLockedBySafety: decision.progressionLockedBySafety,
            lastAdjustmentReason: decision.reason.slice(0, 240),
          },
          create: {
            userId,
            currentStreakDays: streak.currentStreakDays,
            longestStreakDays: streak.longestStreakDays,
            totalCompletedSessions: streak.totalCompletedSessions,
            lastSessionAt: latestCompletedAt,
            currentDifficultyTier: decision.recommendedDifficultyTier as DifficultyTier,
            progressionLockedBySafety: decision.progressionLockedBySafety,
            lastAdjustmentReason: decision.reason.slice(0, 240),
          },
        })
      : null;

  return { progressState, streak, decision };
}

export async function transitionUserSession(
  prisma: PrismaClient,
  userId: string,
  rawSessionId: string,
  rawInput: unknown
) {
  const sessionId = assertUuid(rawSessionId, 'Session');

  const existing = await prisma.session.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
  });
  if (!existing) {
    throw new ResourceNotFoundError('Session not found.');
  }

  const parsed = TransitionSessionInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid session update payload.', parsed.error.issues);
  }
  const input = parsed.data;
  const timezone = resolveSafeTimezone(input.timezone || existing.timezone);
  const now = new Date();
  const isTerminal =
    input.status === 'completed' ||
    input.status === 'stopped_safety' ||
    input.status === 'abandoned';

  const completedCount = input.poseOutcomes.filter((p) => p.status === 'completed').length;

  const updatedSession = await prisma.session.update({
    where: { id: existing.id },
    data: {
      status: input.status as SessionStatus,
      timezone,
      ruleVersion: input.ruleVersion || PROGRESSION_RULE_VERSION,
      endedAt: isTerminal ? now : existing.endedAt,
      completedPoseCount:
        input.poseOutcomes.length > 0 ? completedCount : existing.completedPoseCount,
      plannedPoseCount:
        input.poseOutcomes.length > 0 ? input.poseOutcomes.length : existing.plannedPoseCount,
      totalWallClockSeconds: input.totalWallClockSeconds,
      totalValidHoldSeconds: input.totalValidHoldSeconds,
      trackingCoveragePct:
        input.trackingCoveragePct !== undefined
          ? input.trackingCoveragePct
          : existing.trackingCoveragePct,
      overallFormScore:
        input.overallFormScore !== undefined ? input.overallFormScore : existing.overallFormScore,
      postWorseningSymptoms:
        input.postWorseningSymptoms !== undefined
          ? input.postWorseningSymptoms
          : existing.postWorseningSymptoms,
      notes: input.notes ?? existing.notes,
    },
  });

  if (input.poseOutcomes.length > 0) {
    const poses = await prisma.pose.findMany({
      where: { slug: { in: input.poseOutcomes.map((o) => o.poseSlug) } },
      include: { variants: true },
    });
    const poseMap = new Map(poses.map((p) => [p.slug, p]));

    for (const outcome of input.poseOutcomes) {
      const dbPose = poseMap.get(outcome.poseSlug);
      if (!dbPose) continue;
      const dbVar = outcome.variantSlug
        ? (dbPose.variants.find((v) => v.slug === outcome.variantSlug) ?? null)
        : null;

      const sp = await prisma.sessionPose.upsert({
        where: {
          sessionId_sequenceOrder: {
            sessionId: existing.id,
            sequenceOrder: outcome.sequenceOrder,
          },
        },
        update: {
          variantId: dbVar?.id ?? null,
          actualSeconds: outcome.wallClockSeconds,
          validHoldSeconds: outcome.validHoldSeconds,
          status: outcome.status as SessionPoseStatus,
        },
        create: {
          sessionId: existing.id,
          poseId: dbPose.id,
          variantId: dbVar?.id ?? null,
          sequenceOrder: outcome.sequenceOrder,
          phase: outcome.phase as SessionPhase,
          plannedSeconds: outcome.plannedSeconds,
          actualSeconds: outcome.wallClockSeconds,
          validHoldSeconds: outcome.validHoldSeconds,
          status: outcome.status as SessionPoseStatus,
        },
      });

      await prisma.posePerformanceMetric.create({
        data: {
          sessionPoseId: sp.id,
          userId,
          greenPercent: outcome.greenPercent,
          amberPercent: outcome.amberPercent,
          redPercent: outcome.redPercent,
          avgAngleDeg: outcome.avgAngleDeg ?? null,
          estimatedDepthRatio: outcome.estimatedDepthRatio ?? null,
          lowVisibilityRatio: outcome.lowVisibilityRatio,
        },
      });
    }
  }

  for (const se of input.safetyEvents) {
    let poseId: string | null = null;
    if (se.poseSlug) {
      const found = await prisma.pose.findFirst({ where: { slug: se.poseSlug } });
      poseId = found?.id ?? null;
    }
    await prisma.safetyEvent.create({
      data: {
        userId,
        sessionId: existing.id,
        poseId,
        eventType: se.eventType as SafetyEventType,
        severity: se.severity,
        details: se.details,
        occurredAt: now,
      },
    });
  }

  // Persist post-session pain check-in ONLY when explicitly confirmed by the user
  let postPainLog = null;
  if (input.postPainCheckConfirmed === true && typeof input.postPainRating === 'number') {
    postPainLog = await prisma.painLog.create({
      data: {
        userId,
        sessionId: existing.id,
        timing: 'post_session',
        painRating: input.postPainRating,
        bodyArea: input.postBodyArea ?? null,
        notes: input.postPainNotes ?? null,
        isDemoSeed: false,
        loggedAt: now,
      },
    });
  }

  const { progressState, streak, decision } = await recalculateAndPersistProgress(
    prisma,
    userId,
    timezone,
    now
  );

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: `session_${input.status}`,
      resourceType: 'Session',
      resourceId: existing.id,
      metadata: {
        ruleVersion: input.ruleVersion,
        totalValidHoldSeconds: input.totalValidHoldSeconds,
        totalWallClockSeconds: input.totalWallClockSeconds,
        progressionAction: decision.action,
      },
    },
  });

  return {
    session: updatedSession,
    postPainLog,
    progressState,
    streak,
    progressionDecision: decision,
  };
}

export async function logSessionSafetyEvent(
  prisma: PrismaClient,
  userId: string,
  rawSessionId: string,
  rawInput: unknown
) {
  const sessionId = assertUuid(rawSessionId, 'Session');
  const existing = await prisma.session.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
  });
  if (!existing) {
    throw new ResourceNotFoundError('Session not found.');
  }

  const parsed = CreateSafetyEventInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid safety event payload.', parsed.error.issues);
  }
  const input = parsed.data;

  let poseId: string | null = null;
  if (input.poseSlug) {
    const found = await prisma.pose.findFirst({ where: { slug: input.poseSlug } });
    poseId = found?.id ?? null;
  }

  const event = await prisma.safetyEvent.create({
    data: {
      userId,
      sessionId: existing.id,
      poseId,
      eventType: input.eventType as SafetyEventType,
      severity: input.severity,
      details: input.details,
    },
  });

  const { progressState, decision } = await recalculateAndPersistProgress(
    prisma,
    userId,
    existing.timezone
  );

  return { safetyEvent: event, progressState, progressionDecision: decision };
}

export async function listOwnedSessions(prisma: PrismaClient, userId: string, rawQuery?: unknown) {
  const parsedFilters = SessionFilterQuerySchema.safeParse(rawQuery ?? {});
  if (!parsedFilters.success) {
    throw new ValidationError('Invalid session filter query.', parsedFilters.error.issues);
  }
  const filters = parsedFilters.data;
  const tz = resolveSafeTimezone(filters.timezone);

  const sessions = await prisma.session.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(filters.status ? { status: filters.status as SessionStatus } : {}),
    },
    orderBy: { startedAt: 'desc' },
    include: {
      sessionPoses: {
        orderBy: { sequenceOrder: 'asc' },
        include: {
          pose: {
            select: { slug: true, commonNameEn: true, commonNameTa: true, sanskritName: true },
          },
          variant: { select: { slug: true, titleEn: true } },
        },
      },
      painLogs: { where: { deletedAt: null }, orderBy: { loggedAt: 'desc' } },
      safetyEvents: { where: { deletedAt: null }, orderBy: { occurredAt: 'desc' } },
    },
  });

  const filteredSessions = sessions.filter((s) => {
    if (!filters.from && !filters.to) return true;
    const localDay = toLocalDateKey(s.startedAt, tz);
    if (filters.from && localDay < filters.from) return false;
    if (filters.to && localDay > filters.to) return false;
    return true;
  });

  const planIds = [
    ...new Set(
      filteredSessions
        .map((s) => s.sessionPlanId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    ),
  ];

  const planTitleMap = new Map<string, string>();
  if (planIds.length > 0 && typeof prisma.sessionPlan?.findMany === 'function') {
    const plans = await prisma.sessionPlan.findMany({
      where: { id: { in: planIds }, userId, deletedAt: null },
      select: { id: true, title: true },
    });
    for (const pl of plans) {
      planTitleMap.set(pl.id, pl.title);
    }
  }

  const enrichedSessions = filteredSessions.map((s) => ({
    ...s,
    sessionPlanTitle: s.sessionPlanId ? (planTitleMap.get(s.sessionPlanId) ?? null) : null,
  }));

  const progressState =
    typeof prisma.progressState?.findUnique === 'function'
      ? await prisma.progressState.findUnique({ where: { userId } })
      : null;

  return { sessions: enrichedSessions, progressState };
}

export async function getOwnedSessionById(
  prisma: PrismaClient,
  userId: string,
  rawSessionId: string
) {
  const sessionId = assertUuid(rawSessionId, 'Session');
  const session = await prisma.session.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
    include: {
      sessionPoses: {
        orderBy: { sequenceOrder: 'asc' },
        include: {
          pose: {
            select: { slug: true, commonNameEn: true, commonNameTa: true, sanskritName: true },
          },
          variant: { select: { slug: true, titleEn: true } },
          performanceMetrics: true,
        },
      },
      painLogs: { where: { deletedAt: null }, orderBy: { loggedAt: 'desc' } },
      safetyEvents: { where: { deletedAt: null }, orderBy: { occurredAt: 'desc' } },
    },
  });

  if (!session) {
    throw new ResourceNotFoundError('Session not found.');
  }

  return session;
}

export async function softDeleteOwnedSession(
  prisma: PrismaClient,
  userId: string,
  rawSessionId: string
) {
  const sessionId = assertUuid(rawSessionId, 'Session');
  const existing = await prisma.session.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
  });
  if (!existing) {
    throw new ResourceNotFoundError('Session not found.');
  }

  const now = new Date();
  await prisma.session.update({
    where: { id: sessionId },
    data: { deletedAt: now },
  });
  await prisma.painLog.updateMany({
    where: { userId, sessionId, deletedAt: null },
    data: { deletedAt: now },
  });
  await prisma.safetyEvent.updateMany({
    where: { userId, sessionId, deletedAt: null },
    data: { deletedAt: now },
  });

  await recalculateAndPersistProgress(prisma, userId, existing.timezone, now);

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'session_deleted',
      resourceType: 'Session',
      resourceId: sessionId,
    },
  });
}

export async function updateOwnedProgressPreference(
  prisma: PrismaClient,
  userId: string,
  rawInput: unknown
) {
  const parsed = UpdateProgressPreferenceInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid progression preference payload.', parsed.error.issues);
  }

  const existing =
    typeof prisma.progressState?.findUnique === 'function'
      ? await prisma.progressState.findUnique({ where: { userId } })
      : null;

  const currentTier = (existing?.currentDifficultyTier ?? 'gentle') as DifficultyTier;
  const nextTier: DifficultyTier =
    parsed.data.action === 'reduce_difficulty'
      ? currentTier === 'moderate'
        ? 'gentle'
        : 'restorative'
      : currentTier;

  const reason =
    parsed.data.reason ??
    (parsed.data.action === 'reduce_difficulty'
      ? `User opted to reduce target difficulty tier (${currentTier} -> ${nextTier}).`
      : `User chose to keep target difficulty steady (${currentTier}).`);

  const updated = await prisma.progressState.upsert({
    where: { userId },
    update: {
      currentDifficultyTier: nextTier,
      lastAdjustmentReason: reason.slice(0, 240),
    },
    create: {
      userId,
      currentDifficultyTier: nextTier,
      lastAdjustmentReason: reason.slice(0, 240),
    },
  });

  return updated;
}

async function computeOwnedDashboardCore(prisma: PrismaClient, userId: string, rawQuery?: unknown) {
  const parsed = DashboardQuerySchema.safeParse(rawQuery ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid dashboard query parameters.', parsed.error.issues);
  }
  const { range, timezone } = parsed.data;

  const [sessions, painLogs, progressState] = await Promise.all([
    prisma.session.findMany({
      where: { userId, deletedAt: null },
      orderBy: { startedAt: 'desc' },
      include: {
        safetyEvents: { where: { deletedAt: null } },
      },
    }),
    prisma.painLog.findMany({
      where: { userId, deletedAt: null },
      orderBy: { loggedAt: 'desc' },
    }),
    typeof prisma.progressState?.findUnique === 'function'
      ? prisma.progressState.findUnique({ where: { userId } })
      : Promise.resolve(null),
  ]);

  const sessionSamples: AnalyticsSessionInput[] = sessions.map((s) => ({
    id: s.id,
    status: s.status as AnalyticsSessionInput['status'],
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    timezone: s.timezone,
    plannedPoseCount: s.plannedPoseCount,
    completedPoseCount: s.completedPoseCount,
    totalWallClockSeconds: s.totalWallClockSeconds,
    totalValidHoldSeconds: s.totalValidHoldSeconds,
    trackingCoveragePct: s.trackingCoveragePct ?? null,
    overallFormScore: s.overallFormScore ?? null,
    postWorseningSymptoms: Boolean(s.postWorseningSymptoms),
    safetyEventCount: Array.isArray((s as { safetyEvents?: unknown[] }).safetyEvents)
      ? (s as { safetyEvents: unknown[] }).safetyEvents.length
      : 0,
  }));

  const painSamples: AnalyticsPainLogInput[] = painLogs.map((p) => ({
    id: p.id,
    sessionId: p.sessionId,
    timing: p.timing as AnalyticsPainLogInput['timing'],
    painRating: p.painRating,
    bodyArea: p.bodyArea,
    loggedAt: p.loggedAt,
  }));

  const analytics = computeDashboardAnalytics({
    sessions: sessionSamples,
    painLogs: painSamples,
    range,
    timezone,
  });

  return { analytics, progressState };
}

export async function getOwnedDashboardSummary(
  prisma: PrismaClient,
  userId: string,
  rawQuery?: unknown
) {
  const { analytics, progressState } = await computeOwnedDashboardCore(prisma, userId, rawQuery);

  const [profile, latestIntake, latestPlan] = await Promise.all([
    typeof prisma.userProfile?.findFirst === 'function'
      ? prisma.userProfile.findFirst({
          where: { id: userId, deletedAt: null },
        })
      : Promise.resolve(null),
    typeof prisma.healthIntake?.findFirst === 'function'
      ? prisma.healthIntake.findFirst({
          where: { userId, status: 'submitted', deletedAt: null },
          orderBy: { submittedAt: 'desc' },
        })
      : Promise.resolve(null),
    typeof prisma.sessionPlan?.findFirst === 'function'
      ? prisma.sessionPlan.findFirst({
          where: { userId, deletedAt: null },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve(null),
  ]);

  const rawReasons = latestIntake?.safetyGateReasons;
  const safetyGateReasons = Array.isArray(rawReasons)
    ? rawReasons.filter((r): r is string => typeof r === 'string')
    : [];
  const rawConditions = latestIntake?.selectedConditions;
  const selectedConditions = Array.isArray(rawConditions)
    ? rawConditions.filter((c): c is string => typeof c === 'string')
    : [];

  return {
    analytics,
    progressState,
    context: {
      primaryGoal: latestIntake?.primaryGoal ?? profile?.primaryGoal ?? null,
      selectedConditions,
      currentPainRating: latestIntake?.currentPainRating ?? null,
      isPregnant: Boolean(latestIntake?.isPregnant),
      isPostSurgery: Boolean(latestIntake?.isPostSurgery),
      clinicianClearanceConfirmed: Boolean(latestIntake?.clinicianClearanceConfirmed),
      safetyGateStatus: latestIntake?.safetyGateStatus ?? 'unassessed',
      safetyGateReasons,
      intakeSubmittedAt: latestIntake?.submittedAt?.toISOString() ?? null,
      latestPlan: latestPlan
        ? {
            id: latestPlan.id,
            title: latestPlan.title,
            status: latestPlan.status,
            plannerVersion: latestPlan.plannerVersion,
            targetDurationMin: latestPlan.targetDurationMin,
            actualDurationMin: latestPlan.actualDurationMin,
            blockedReason: latestPlan.blockedReason,
            createdAt: latestPlan.createdAt.toISOString(),
          }
        : null,
    },
  };
}

export async function getOwnedDashboardTrends(
  prisma: PrismaClient,
  userId: string,
  rawQuery?: unknown
) {
  const { analytics } = await computeOwnedDashboardCore(prisma, userId, rawQuery);
  return {
    range: analytics.range,
    timezoneUsed: analytics.timezoneUsed,
    painTrend: analytics.painTrend,
    formTrend: analytics.formTrend,
    definitions: analytics.definitions,
  };
}
