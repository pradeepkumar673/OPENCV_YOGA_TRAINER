import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function createStep10PrismaMock() {
  let seq = 1;
  const nextUuid = () => `20000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`;

  const PROFILE_A_ID = '30000000-0000-4000-8000-000000000001';
  const PROFILE_B_ID = '30000000-0000-4000-8000-000000000002';

  const profiles = [
    {
      id: PROFILE_A_ID,
      supabaseAuthId: USER_A_AUTH,
      displayName: 'Arjun',
      deletedAt: null as Date | null,
    },
    {
      id: PROFILE_B_ID,
      supabaseAuthId: USER_B_AUTH,
      displayName: 'Meera',
      deletedAt: null as Date | null,
    },
  ];

  // User A passes safety gate; User B is blocked until cleared.
  const intakes = new Map<
    string,
    {
      userId: string;
      status: string;
      selectedConditions: string[];
      currentPainRating: number;
      isPregnant: boolean;
      isPostSurgery: boolean;
      clinicianClearanceConfirmed: boolean;
      redFlags: Array<{ flagCode: string; positive: boolean }>;
      safetyGateStatus: string;
      deletedAt: null;
    }
  >([
    [
      PROFILE_A_ID,
      {
        userId: PROFILE_A_ID,
        status: 'submitted',
        selectedConditions: ['chronic_lower_back_stiffness'],
        currentPainRating: 3,
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: [],
        safetyGateStatus: 'eligible',
        deletedAt: null,
      },
    ],
    [
      PROFILE_B_ID,
      {
        userId: PROFILE_B_ID,
        status: 'submitted',
        selectedConditions: ['chronic_lower_back_stiffness'],
        currentPainRating: 9,
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: [],
        safetyGateStatus: 'blocked_severe_pain',
        deletedAt: null,
      },
    ],
  ]);

  const consents = [
    { userId: PROFILE_A_ID, consentType: 'camera', granted: true, revokedAt: null },
    { userId: PROFILE_A_ID, consentType: 'data_processing', granted: true, revokedAt: null },
    {
      userId: PROFILE_A_ID,
      consentType: 'clinician_clearance_ack',
      granted: true,
      revokedAt: null,
    },
    { userId: PROFILE_B_ID, consentType: 'camera', granted: true, revokedAt: null },
    { userId: PROFILE_B_ID, consentType: 'data_processing', granted: true, revokedAt: null },
    {
      userId: PROFILE_B_ID,
      consentType: 'clinician_clearance_ack',
      granted: true,
      revokedAt: null,
    },
  ];

  const poses = [
    {
      id: '40000000-0000-4000-8000-000000000001',
      slug: 'cat-cow',
      commonNameEn: 'Cat-Cow',
      commonNameTa: 'பூனை-மாடு நிலை',
      sanskritName: 'Marjaryasana-Bitilasana',
      isEnabled: true,
      variants: [
        {
          id: '50000000-0000-4000-8000-000000000001',
          slug: 'seated-cat-cow',
          titleEn: 'Seated Cat-Cow',
          isEnabled: true,
        },
      ],
    },
    {
      id: '40000000-0000-4000-8000-000000000002',
      slug: 'childs-pose',
      commonNameEn: "Child's Pose",
      commonNameTa: 'குழந்தை நிலை',
      sanskritName: 'Balasana',
      isEnabled: true,
      variants: [],
    },
  ];

  const sessions: Array<{
    id: string;
    userId: string;
    sessionPlanId: string | null;
    status: string;
    ruleVersion: string;
    timezone: string;
    startedAt: Date;
    endedAt: Date | null;
    plannedPoseCount: number;
    completedPoseCount: number;
    totalWallClockSeconds: number;
    totalValidHoldSeconds: number;
    trackingCoveragePct: number | null;
    overallFormScore: number | null;
    postWorseningSymptoms: boolean;
    notes: string | null;
    isDemoSeed: boolean;
    deletedAt: Date | null;
  }> = [];

  const sessionPoses: Array<{
    id: string;
    sessionId: string;
    poseId: string;
    variantId: string | null;
    sequenceOrder: number;
    phase: string;
    plannedSeconds: number;
    actualSeconds: number;
    validHoldSeconds: number;
    status: string;
  }> = [];

  const metrics: Array<Record<string, unknown>> = [];

  const painLogs: Array<{
    id: string;
    userId: string;
    sessionId: string | null;
    timing: 'pre_session' | 'post_session' | 'check_in';
    painRating: number;
    bodyArea: string | null;
    notes: string | null;
    isDemoSeed: boolean;
    loggedAt: Date;
    deletedAt: Date | null;
  }> = [];

  const safetyEvents: Array<{
    id: string;
    userId: string;
    sessionId: string | null;
    poseId: string | null;
    eventType: string;
    severity: string;
    details: string;
    occurredAt: Date;
    deletedAt: Date | null;
  }> = [];

  const progressStates = new Map<
    string,
    {
      userId: string;
      currentStreakDays: number;
      longestStreakDays: number;
      totalCompletedSessions: number;
      lastSessionAt: Date | null;
      currentDifficultyTier: 'restorative' | 'gentle' | 'moderate';
      progressionLockedBySafety: boolean;
      lastAdjustmentReason: string | null;
    }
  >();

  const sessionPlans: Array<{
    id: string;
    userId: string;
    planPayload: unknown;
    deletedAt: Date | null;
  }> = [];

  const auditEvents: Array<Record<string, unknown>> = [];

  const hydrateSession = (s: (typeof sessions)[number], includeMetrics = false) => ({
    ...s,
    sessionPoses: sessionPoses
      .filter((sp) => sp.sessionId === s.id)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
      .map((sp) => {
        const p = poses.find((row) => row.id === sp.poseId);
        const v = p?.variants.find((row) => row.id === sp.variantId) ?? null;
        return {
          ...sp,
          pose: p
            ? {
                slug: p.slug,
                commonNameEn: p.commonNameEn,
                commonNameTa: p.commonNameTa,
                sanskritName: p.sanskritName,
              }
            : null,
          variant: v ? { slug: v.slug, titleEn: v.titleEn } : null,
          ...(includeMetrics
            ? { performanceMetrics: metrics.filter((m) => m.sessionPoseId === sp.id) }
            : {}),
        };
      }),
    painLogs: painLogs
      .filter((p) => p.sessionId === s.id && p.deletedAt === null)
      .sort((a, b) => b.loggedAt.getTime() - a.loggedAt.getTime()),
    safetyEvents: safetyEvents
      .filter((se) => se.sessionId === s.id && se.deletedAt === null)
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()),
  });

  const prismaMock = {
    userProfile: {
      findFirst: async ({
        where,
      }: {
        where: { id?: string; supabaseAuthId?: string; deletedAt?: null };
      }) =>
        profiles.find(
          (p) =>
            (where.id === undefined || p.id === where.id) &&
            (where.supabaseAuthId === undefined || p.supabaseAuthId === where.supabaseAuthId) &&
            (where.deletedAt === undefined || p.deletedAt === where.deletedAt)
        ) ?? null,
    },
    healthIntake: {
      findFirst: async ({ where }: { where: { userId: string } }) =>
        intakes.get(where.userId) ?? null,
    },
    consentRecord: {
      findMany: async ({ where }: { where: { userId: string } }) =>
        consents.filter((c) => c.userId === where.userId),
      findFirst: async ({ where }: { where: { userId: string; consentType?: string } }) =>
        consents.find(
          (c) =>
            c.userId === where.userId &&
            (where.consentType === undefined || c.consentType === where.consentType)
        ) ?? null,
    },
    sessionPlan: {
      findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt: null } }) =>
        sessionPlans.find(
          (sp) => sp.id === where.id && sp.userId === where.userId && sp.deletedAt === null
        ) ?? null,
    },
    pose: {
      findMany: async () => poses,
      findFirst: async ({ where }: { where: { slug?: string } }) =>
        poses.find((p) => !where.slug || p.slug === where.slug) ?? null,
    },
    session: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const row = {
          id: nextUuid(),
          userId: data.userId as string,
          sessionPlanId: (data.sessionPlanId as string | null) ?? null,
          status: (data.status as string) ?? 'in_progress',
          ruleVersion: (data.ruleVersion as string) ?? '1.0.0',
          timezone: (data.timezone as string) ?? 'UTC',
          startedAt: now,
          endedAt: null,
          plannedPoseCount: Number(data.plannedPoseCount ?? 0),
          completedPoseCount: Number(data.completedPoseCount ?? 0),
          totalWallClockSeconds: Number(data.totalWallClockSeconds ?? 0),
          totalValidHoldSeconds: Number(data.totalValidHoldSeconds ?? 0),
          trackingCoveragePct: null,
          overallFormScore: null,
          postWorseningSymptoms: false,
          notes: null,
          isDemoSeed: false,
          deletedAt: null,
        };
        sessions.push(row);

        const nestedPoses = (
          data.sessionPoses as { create?: Array<Record<string, unknown>> } | undefined
        )?.create;
        if (Array.isArray(nestedPoses)) {
          for (const sp of nestedPoses) {
            sessionPoses.push({
              id: nextUuid(),
              sessionId: row.id,
              poseId: sp.poseId as string,
              variantId: (sp.variantId as string | null) ?? null,
              sequenceOrder: Number(sp.sequenceOrder),
              phase: sp.phase as string,
              plannedSeconds: Number(sp.plannedSeconds),
              actualSeconds: Number(sp.actualSeconds ?? 0),
              validHoldSeconds: Number(sp.validHoldSeconds ?? 0),
              status: sp.status as string,
            });
          }
        }
        return hydrateSession(row);
      },
      findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt: null } }) => {
        const found = sessions.find(
          (s) => s.id === where.id && s.userId === where.userId && s.deletedAt === null
        );
        return found ? hydrateSession(found, true) : null;
      },
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        sessions
          .filter((s) => s.userId === where.userId && s.deletedAt === null)
          .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
          .map((s) => hydrateSession(s)),
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const target = sessions.find((s) => s.id === where.id)!;
        Object.assign(target, data);
        return hydrateSession(target);
      },
    },
    sessionPose: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { sessionId_sequenceOrder: { sessionId: string; sequenceOrder: number } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = where.sessionId_sequenceOrder;
        const existing = sessionPoses.find(
          (sp) => sp.sessionId === key.sessionId && sp.sequenceOrder === key.sequenceOrder
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const created = {
          id: nextUuid(),
          sessionId: create.sessionId as string,
          poseId: create.poseId as string,
          variantId: (create.variantId as string | null) ?? null,
          sequenceOrder: Number(create.sequenceOrder),
          phase: create.phase as string,
          plannedSeconds: Number(create.plannedSeconds),
          actualSeconds: Number(create.actualSeconds),
          validHoldSeconds: Number(create.validHoldSeconds),
          status: create.status as string,
        };
        sessionPoses.push(created);
        return created;
      },
    },
    posePerformanceMetric: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: nextUuid(), ...data };
        metrics.push(row);
        return row;
      },
    },
    painLog: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        painLogs
          .filter((p) => p.userId === where.userId && p.deletedAt === null)
          .sort((a, b) => b.loggedAt.getTime() - a.loggedAt.getTime()),
      findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt: null } }) =>
        painLogs.find(
          (p) => p.id === where.id && p.userId === where.userId && p.deletedAt === null
        ) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: nextUuid(),
          userId: data.userId as string,
          sessionId: (data.sessionId as string | null) ?? null,
          timing: data.timing as 'pre_session' | 'post_session' | 'check_in',
          painRating: Number(data.painRating),
          bodyArea: (data.bodyArea as string | null) ?? null,
          notes: (data.notes as string | null) ?? null,
          isDemoSeed: Boolean(data.isDemoSeed),
          loggedAt: (data.loggedAt as Date) ?? new Date(),
          deletedAt: null,
        };
        painLogs.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const target = painLogs.find((p) => p.id === where.id)!;
        Object.assign(target, data);
        return target;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id?: string; userId: string; sessionId?: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        let count = 0;
        for (const p of painLogs) {
          if (
            (where.id === undefined || p.id === where.id) &&
            p.userId === where.userId &&
            (where.sessionId === undefined || p.sessionId === where.sessionId) &&
            p.deletedAt === null
          ) {
            Object.assign(p, data);
            count++;
          }
        }
        return { count };
      },
    },
    safetyEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: nextUuid(),
          userId: data.userId as string,
          sessionId: (data.sessionId as string | null) ?? null,
          poseId: (data.poseId as string | null) ?? null,
          eventType: data.eventType as string,
          severity: data.severity as string,
          details: data.details as string,
          occurredAt: (data.occurredAt as Date) ?? new Date(),
          deletedAt: null,
        };
        safetyEvents.push(row);
        return row;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; sessionId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        let count = 0;
        for (const se of safetyEvents) {
          if (
            se.userId === where.userId &&
            se.sessionId === where.sessionId &&
            se.deletedAt === null
          ) {
            Object.assign(se, data);
            count++;
          }
        }
        return { count };
      },
    },
    progressState: {
      findUnique: async ({ where }: { where: { userId: string } }) =>
        progressStates.get(where.userId) ?? null,
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { userId: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = progressStates.get(where.userId);
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        const created = {
          userId: create.userId as string,
          currentStreakDays: Number(create.currentStreakDays ?? 0),
          longestStreakDays: Number(create.longestStreakDays ?? 0),
          totalCompletedSessions: Number(create.totalCompletedSessions ?? 0),
          lastSessionAt: (create.lastSessionAt as Date | null) ?? null,
          currentDifficultyTier:
            (create.currentDifficultyTier as 'restorative' | 'gentle' | 'moderate') ?? 'gentle',
          progressionLockedBySafety: Boolean(create.progressionLockedBySafety),
          lastAdjustmentReason: (create.lastAdjustmentReason as string | null) ?? null,
        };
        progressStates.set(where.userId, created);
        return created;
      },
    },
    auditEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        auditEvents.push(data);
        return data;
      },
    },
  };

  return {
    prisma: prismaMock as unknown as PrismaClient,
    sessions,
    painLogs,
    safetyEvents,
    progressStates,
  };
}

function buildTestApp(prisma: PrismaClient) {
  return createApp({
    prisma,
    verifyToken: async (token: string) => {
      if (token === 'token-a') return { supabaseAuthId: USER_A_AUTH, email: 'a@example.com' };
      if (token === 'token-b') return { supabaseAuthId: USER_B_AUTH, email: 'b@example.com' };
      return null;
    },
  });
}

describe('Step 10: Session persistence, pain logs, streaks, ownership, and conservative progression', () => {
  it('enforces the safety gate on POST /api/sessions and creates an owned session + pre-session pain log', async () => {
    const { prisma } = createStep10PrismaMock();
    const app = buildTestApp(prisma);

    // User B is blocked by safety gate -> 403
    const blockedRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-b')
      .send({ timezone: 'Asia/Kolkata' });
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.error.code).toBe('SAFETY_GATE_BLOCKED');

    // User A starts a guided session with pre-session pain check-in and variant
    const startRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({
        timezone: 'Asia/Kolkata',
        prePainRating: 3,
        preBodyArea: 'lower_back',
        prePainNotes: 'Mild morning stiffness',
        poses: [
          {
            poseSlug: 'cat-cow',
            variantSlug: 'seated-cat-cow',
            sequenceOrder: 1,
            phase: 'warmup',
            plannedSeconds: 60,
          },
          {
            poseSlug: 'childs-pose',
            sequenceOrder: 2,
            phase: 'cooldown',
            plannedSeconds: 60,
          },
        ],
      });

    expect(startRes.status).toBe(201);
    const session = startRes.body.data.session;
    expect(session.status).toBe('in_progress');
    expect(session.timezone).toBe('Asia/Kolkata');
    expect(session.plannedPoseCount).toBe(2);
    expect(session.sessionPoses[0].variantId).toBe('50000000-0000-4000-8000-000000000001');
  });

  it('persists completion metrics, strictly requires explicit confirmation for post-session pain logs, and computes streaks + conservative step-up', async () => {
    const { prisma, painLogs } = createStep10PrismaMock();
    const app = buildTestApp(prisma);

    // Session 1: complete WITHOUT postPainCheckConfirmed -> post pain log must NOT save
    const s1 = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({
        timezone: 'Asia/Kolkata',
        prePainRating: 4,
        poses: [{ poseSlug: 'cat-cow', sequenceOrder: 1, phase: 'warmup', plannedSeconds: 40 }],
      });
    const s1Id = s1.body.data.session.id as string;

    const c1 = await request(app)
      .post(`/api/sessions/${s1Id}/complete`)
      .set('Authorization', 'Bearer token-a')
      .send({
        status: 'completed',
        timezone: 'Asia/Kolkata',
        ruleVersion: '1.0.0',
        totalWallClockSeconds: 45,
        totalValidHoldSeconds: 36,
        trackingCoveragePct: 85,
        overallFormScore: 82,
        postPainRating: 3,
        postPainCheckConfirmed: false,
        poseOutcomes: [
          {
            poseSlug: 'cat-cow',
            variantSlug: 'seated-cat-cow',
            sequenceOrder: 1,
            phase: 'warmup',
            plannedSeconds: 40,
            wallClockSeconds: 45,
            validHoldSeconds: 36,
            status: 'completed',
            greenPercent: 80,
            amberPercent: 15,
            redPercent: 5,
            avgAngleDeg: 148.5,
            estimatedDepthRatio: 0.72,
            lowVisibilityRatio: 0.08,
          },
        ],
      });

    expect(c1.status).toBe(200);
    expect(c1.body.data.postPainLog).toBeNull();
    expect(painLogs.filter((p) => p.timing === 'post_session')).toHaveLength(0);
    expect(c1.body.data.streak.currentStreakDays).toBe(1);
    expect(c1.body.data.progressionDecision.action).toBe('hold_steady');
    expect(c1.body.data.progressionDecision.recommendedDifficultyTier).toBe('gentle');

    // Session 2 on same day: same-day completion deduplicates streak to 1, but enables conservative step_up after 2 clean sessions
    const s2 = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({
        timezone: 'Asia/Kolkata',
        prePainRating: 3,
        poses: [
          { poseSlug: 'childs-pose', sequenceOrder: 1, phase: 'cooldown', plannedSeconds: 45 },
        ],
      });
    const s2Id = s2.body.data.session.id as string;

    const c2 = await request(app)
      .post(`/api/sessions/${s2Id}/complete`)
      .set('Authorization', 'Bearer token-a')
      .send({
        status: 'completed',
        timezone: 'Asia/Kolkata',
        totalWallClockSeconds: 50,
        totalValidHoldSeconds: 42,
        trackingCoveragePct: 88,
        overallFormScore: 86,
        postPainRating: 3,
        postWorseningSymptoms: false,
        postPainCheckConfirmed: true,
        postPainNotes: 'Felt steady',
        poseOutcomes: [
          {
            poseSlug: 'childs-pose',
            sequenceOrder: 1,
            phase: 'cooldown',
            plannedSeconds: 45,
            wallClockSeconds: 50,
            validHoldSeconds: 42,
            status: 'completed',
            greenPercent: 86,
            amberPercent: 14,
            redPercent: 0,
            lowVisibilityRatio: 0.05,
          },
        ],
      });

    expect(c2.status).toBe(200);
    expect(c2.body.data.postPainLog).not.toBeNull();
    expect(c2.body.data.postPainLog.painRating).toBe(3);
    expect(c2.body.data.streak.currentStreakDays).toBe(1);
    expect(c2.body.data.streak.totalCompletedSessions).toBe(2);
    expect(c2.body.data.progressionDecision.action).toBe('gentle_step_up');
    expect(c2.body.data.progressionDecision.recommendedDifficultyTier).toBe('moderate');
  });

  it('blocks progression and avoids streak credit on safety-stopped or rising-pain sessions, and allows user difficulty reduction', async () => {
    const { prisma } = createStep10PrismaMock();
    const app = buildTestApp(prisma);

    const startRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({ timezone: 'UTC', prePainRating: 2 });
    const sessionId = startRes.body.data.session.id as string;

    const stoppedRes = await request(app)
      .patch(`/api/sessions/${sessionId}`)
      .set('Authorization', 'Bearer token-a')
      .send({
        status: 'stopped_safety',
        totalWallClockSeconds: 20,
        totalValidHoldSeconds: 10,
        trackingCoveragePct: 75,
        overallFormScore: 70,
        postPainRating: 6,
        postWorseningSymptoms: true,
        postPainCheckConfirmed: true,
        safetyEvents: [
          {
            eventType: 'user_stopped_pain',
            severity: 'hard_stop',
            details: 'User reported acute lower back pinch during transition.',
            poseSlug: 'cat-cow',
          },
        ],
      });

    expect(stoppedRes.status).toBe(200);
    expect(stoppedRes.body.data.streak.currentStreakDays).toBe(0);
    expect(stoppedRes.body.data.streak.totalCompletedSessions).toBe(0);
    expect(stoppedRes.body.data.progressionDecision.progressionLockedBySafety).toBe(true);
    expect(stoppedRes.body.data.progressionDecision.recommendedDifficultyTier).toBe('restorative');

    // User can reduce difficulty manually via PATCH /api/progress/preference
    const prefRes = await request(app)
      .patch('/api/progress/preference')
      .set('Authorization', 'Bearer token-a')
      .send({ action: 'reduce_difficulty' });

    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.progressState.currentDifficultyTier).toBe('restorative');
  });

  it('enforces strict server-side ownership on sessions and pain logs + supports user edit/delete', async () => {
    const { prisma } = createStep10PrismaMock();
    const app = buildTestApp(prisma);

    const startRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({ timezone: 'UTC', prePainRating: 4, preBodyArea: 'neck' });
    const sessionId = startRes.body.data.session.id as string;

    // User B cannot view, modify, or delete User A's session
    const otherGet = await request(app)
      .get(`/api/sessions/${sessionId}`)
      .set('Authorization', 'Bearer token-b');
    expect(otherGet.status).toBe(404);

    const otherDel = await request(app)
      .delete(`/api/sessions/${sessionId}`)
      .set('Authorization', 'Bearer token-b');
    expect(otherDel.status).toBe(404);

    // Pain log CRUD under /api/pain-logs
    const createPain = await request(app)
      .post('/api/pain-logs')
      .set('Authorization', 'Bearer token-a')
      .send({
        sessionId,
        timing: 'post_session',
        painRating: 3,
        bodyArea: 'neck',
        notes: 'Initial note',
      });
    expect(createPain.status).toBe(201);
    const painId = createPain.body.data.id as string;

    const otherPainPatch = await request(app)
      .patch(`/api/pain-logs/${painId}`)
      .set('Authorization', 'Bearer token-b')
      .send({ painRating: 1 });
    expect(otherPainPatch.status).toBe(404);

    const ownerPainPatch = await request(app)
      .patch(`/api/pain-logs/${painId}`)
      .set('Authorization', 'Bearer token-a')
      .send({ painRating: 2, notes: 'Edited note' });
    expect(ownerPainPatch.status).toBe(200);
    expect(ownerPainPatch.body.data.painRating).toBe(2);

    const delPain = await request(app)
      .delete(`/api/pain-logs/${painId}`)
      .set('Authorization', 'Bearer token-a');
    expect(delPain.status).toBe(204);

    const delSession = await request(app)
      .delete(`/api/sessions/${sessionId}`)
      .set('Authorization', 'Bearer token-a');
    expect(delSession.status).toBe(204);

    const listAfterDelete = await request(app)
      .get('/api/sessions')
      .set('Authorization', 'Bearer token-a');
    expect(listAfterDelete.status).toBe(200);
    expect(listAfterDelete.body.data.sessions).toHaveLength(0);
  });
});
