import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const PROFILE_A_ID = '30000000-0000-4000-8000-000000000001';
const PROFILE_B_ID = '30000000-0000-4000-8000-000000000002';

function createDashboardPrismaMock() {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

  const profiles = [
    {
      id: PROFILE_A_ID,
      supabaseAuthId: USER_A_AUTH,
      displayName: 'Arjun',
      primaryGoal: 'Lower back mobility',
      preferredLanguage: 'en',
      deletedAt: null,
    },
    {
      id: PROFILE_B_ID,
      supabaseAuthId: USER_B_AUTH,
      displayName: 'Meera',
      primaryGoal: 'Gentle stress relief',
      preferredLanguage: 'ta',
      deletedAt: null,
    },
  ];

  const intakes = [
    {
      id: 'i1',
      userId: PROFILE_A_ID,
      status: 'submitted',
      primaryGoal: 'Lower back mobility',
      selectedConditions: ['chronic_lower_back_stiffness'],
      currentPainRating: 4,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      safetyGateStatus: 'eligible_with_precautions',
      safetyGateReasons: ['Keep spinal flexion gentle.'],
      submittedAt: twoDaysAgo,
      deletedAt: null,
    },
    {
      id: 'i2',
      userId: PROFILE_B_ID,
      status: 'submitted',
      primaryGoal: 'Post-surgery return',
      selectedConditions: ['post_surgery_recovery'],
      currentPainRating: 6,
      isPregnant: false,
      isPostSurgery: true,
      clinicianClearanceConfirmed: false,
      safetyGateStatus: 'blocked_clinician_clearance',
      safetyGateReasons: ['Clinician clearance is required before post-surgery routine planning.'],
      submittedAt: twoDaysAgo,
      deletedAt: null,
    },
  ];

  const plans = [
    {
      id: '91000000-0000-4000-8000-000000000001',
      userId: PROFILE_A_ID,
      title: '15-Min Lower Back Gentle Flow',
      status: 'ready',
      plannerVersion: '1.0.0',
      targetDurationMin: 15,
      actualDurationMin: 15,
      blockedReason: null,
      createdAt: twoDaysAgo,
      deletedAt: null,
    },
    {
      id: '91000000-0000-4000-8000-000000000002',
      userId: PROFILE_B_ID,
      title: 'Blocked Plan Request',
      status: 'blocked',
      plannerVersion: '1.0.0',
      targetDurationMin: 15,
      actualDurationMin: 0,
      blockedReason: 'Pending clinician clearance for post-surgery recovery.',
      createdAt: twoDaysAgo,
      deletedAt: null,
    },
  ];

  const sessions = [
    {
      id: '92000000-0000-4000-8000-000000000001',
      userId: PROFILE_A_ID,
      sessionPlanId: plans[0]!.id,
      status: 'completed',
      ruleVersion: '1.0.0',
      timezone: 'Asia/Kolkata',
      startedAt: oneHourAgo,
      endedAt: now,
      plannedPoseCount: 4,
      completedPoseCount: 4,
      totalWallClockSeconds: 900,
      totalValidHoldSeconds: 720,
      trackingCoveragePct: 88,
      overallFormScore: 84,
      postWorseningSymptoms: false,
      notes: 'Steady practice',
      sessionPoses: [],
      painLogs: [],
      safetyEvents: [],
      deletedAt: null,
    },
    {
      id: '92000000-0000-4000-8000-000000000002',
      userId: PROFILE_A_ID,
      sessionPlanId: null,
      status: 'abandoned',
      ruleVersion: '1.0.0',
      timezone: 'Asia/Kolkata',
      startedAt: twoDaysAgo,
      endedAt: twoDaysAgo,
      plannedPoseCount: 4,
      completedPoseCount: 1,
      totalWallClockSeconds: 180,
      totalValidHoldSeconds: 0,
      trackingCoveragePct: null,
      overallFormScore: null,
      postWorseningSymptoms: false,
      notes: null,
      sessionPoses: [],
      painLogs: [],
      safetyEvents: [
        { id: 'se1', eventType: 'low_visibility_pause', severity: 'info', details: 'Lighting low' },
      ],
      deletedAt: null,
    },
  ];

  const painLogs = [
    {
      id: '93000000-0000-4000-8000-000000000001',
      userId: PROFILE_A_ID,
      sessionId: sessions[0]!.id,
      timing: 'pre_session',
      painRating: 4,
      bodyArea: 'lower_back',
      notes: null,
      loggedAt: oneHourAgo,
      deletedAt: null,
    },
    {
      id: '93000000-0000-4000-8000-000000000002',
      userId: PROFILE_A_ID,
      sessionId: sessions[0]!.id,
      timing: 'post_session',
      painRating: 3,
      bodyArea: 'lower_back',
      notes: 'Gentle stretch',
      loggedAt: now,
      deletedAt: null,
    },
  ];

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
        intakes.find((i) => i.userId === where.userId) ?? null,
    },
    sessionPlan: {
      findFirst: async ({ where }: { where: { userId: string } }) =>
        plans.find((p) => p.userId === where.userId) ?? null,
      findMany: async ({ where }: { where: { userId: string } }) =>
        plans.filter((p) => p.userId === where.userId),
    },
    progressState: {
      findUnique: async () => null,
    },
    session: {
      findMany: async ({
        where,
      }: {
        where: { userId: string; status?: string; deletedAt: null };
      }) =>
        sessions.filter(
          (s) =>
            s.userId === where.userId &&
            s.deletedAt === null &&
            (where.status === undefined || s.status === where.status)
        ),
    },
    painLog: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        painLogs.filter((p) => p.userId === where.userId && p.deletedAt === null),
    },
  };

  return prismaMock as unknown as PrismaClient;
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

describe('Step 11 Dashboard Summary, Trends, Filters & Ownership Isolation', () => {
  it('returns truthful totals matching fixtures, preserves null gaps, and includes context', async () => {
    const app = buildTestApp(createDashboardPrismaMock());

    const res = await request(app)
      .get('/api/progress/summary?range=30d&timezone=Asia/Kolkata')
      .set('Authorization', 'Bearer token-a');

    expect(res.status).toBe(200);
    const { analytics, context } = res.body.data;
    expect(analytics.overview.completedSessionsCount).toBe(1);
    expect(analytics.overview.totalSessionsCount).toBe(2);
    expect(analytics.overview.averageValidFormScore).toBe(84);
    expect(analytics.overview.formScoreSampleCount).toBe(1);
    expect(analytics.overview.averageTrackingCoveragePct).toBe(88);
    expect(analytics.overview.safetyEventCount).toBe(1);
    expect(analytics.painTrend.length).toBeGreaterThanOrEqual(1);
    expect(context.primaryGoal).toBe('Lower back mobility');
    expect(context.latestPlan.title).toBe('15-Min Lower Back Gentle Flow');

    // Trends endpoint validates range and returns series cleanly
    const trendsRes = await request(app)
      .get('/api/progress/trends?range=7d&timezone=Asia/Kolkata')
      .set('Authorization', 'Bearer token-a');
    expect(trendsRes.status).toBe(200);
    expect(trendsRes.body.data.range).toBe('7d');

    const badRange = await request(app)
      .get('/api/progress/summary?range=invalid')
      .set('Authorization', 'Bearer token-a');
    expect(badRange.status).toBe(400);
  });

  it('prevents User B from seeing User A charts/history and surfaces blocked plan guidance', async () => {
    const app = buildTestApp(createDashboardPrismaMock());

    const resB = await request(app)
      .get('/api/progress/summary?range=all&timezone=UTC')
      .set('Authorization', 'Bearer token-b');

    expect(resB.status).toBe(200);
    expect(resB.body.data.analytics.overview.completedSessionsCount).toBe(0);
    expect(resB.body.data.analytics.overview.totalSessionsCount).toBe(0);
    expect(resB.body.data.analytics.painTrend).toEqual([]);
    expect(resB.body.data.analytics.formTrend).toEqual([]);
    expect(resB.body.data.context.safetyGateStatus).toBe('blocked_clinician_clearance');
    expect(resB.body.data.context.latestPlan.blockedReason).toMatch(/clinician clearance/i);

    // Status filter on GET /api/sessions returns only matching owned sessions + plan title
    const filteredA = await request(app)
      .get('/api/sessions?status=completed')
      .set('Authorization', 'Bearer token-a');
    expect(filteredA.status).toBe(200);
    expect(filteredA.body.data.sessions).toHaveLength(1);
    expect(filteredA.body.data.sessions[0].sessionPlanTitle).toBe('15-Min Lower Back Gentle Flow');
  });
});
