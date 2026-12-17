import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { RED_FLAG_DEFINITIONS, STARTER_POSE_CATALOG } from '@yoga/shared';
import { createApp } from '../src/app.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function allNegativeRedFlags() {
  return RED_FLAG_DEFINITIONS.map((def) => ({ flagCode: def.code, positive: false }));
}

function createStep04PrismaMock() {
  const profiles: Array<{
    id: string;
    supabaseAuthId: string;
    displayName: string;
    ageRange: string | null;
    preferredLanguage: 'en' | 'ta';
    units: 'metric' | 'imperial';
    reducedMotion: boolean;
    highContrast: boolean;
    primaryGoal: string | null;
    retentionExpiresAt: Date | null;
    deletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const consents: Array<{
    id: string;
    userId: string;
    consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack';
    consentVersion: string;
    granted: boolean;
    grantedAt: Date | null;
    revokedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const intakes: Array<{
    id: string;
    userId: string;
    status: 'draft' | 'submitted';
    primaryGoal: string;
    selectedConditions: unknown;
    currentPainRating: number;
    movementLimitations: unknown;
    isPregnant: boolean;
    isPostSurgery: boolean;
    clinicianClearanceConfirmed: boolean;
    limitationNote: string | null;
    redFlags: unknown;
    nonMedicalClearanceAcknowledged: boolean;
    safetyGateStatus: string;
    safetyGateReasons: unknown;
    submittedAt: Date | null;
    deletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const safetyEvents: unknown[] = [];
  const painLogs: unknown[] = [];
  const redFlagResponses: unknown[] = [];
  const auditEvents: unknown[] = [];
  let seq = 1;
  const nextUuid = () => `10000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`;

  const mock = {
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
      create: async ({
        data,
      }: {
        data: { supabaseAuthId: string; displayName: string } & Record<string, unknown>;
      }) => {
        const now = new Date();
        const row = {
          id: nextUuid(),
          supabaseAuthId: data.supabaseAuthId,
          displayName: data.displayName,
          ageRange: (data.ageRange as string) ?? null,
          preferredLanguage: (data.preferredLanguage as 'en' | 'ta') ?? 'en',
          units: (data.units as 'metric' | 'imperial') ?? 'metric',
          reducedMotion: Boolean(data.reducedMotion),
          highContrast: Boolean(data.highContrast),
          primaryGoal: null,
          retentionExpiresAt: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        profiles.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const p = profiles.find((row) => row.id === where.id)!;
        Object.assign(p, data, { updatedAt: new Date() });
        return p;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        const targets = profiles.filter((p) => p.id === where.id && p.deletedAt === null);
        for (const t of targets) Object.assign(t, data);
        return { count: targets.length };
      },
    },
    consentRecord: {
      findMany: async ({ where }: { where: { userId: string } }) =>
        consents.filter((c) => c.userId === where.userId),
      findFirst: async ({ where }: { where: { userId: string; consentType: string } }) =>
        [...consents]
          .reverse()
          .find((c) => c.userId === where.userId && c.consentType === where.consentType) ?? null,
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: {
          userId_consentType_consentVersion: {
            userId: string;
            consentType: string;
            consentVersion: string;
          };
        };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = where.userId_consentType_consentVersion;
        const existing = consents.find(
          (c) =>
            c.userId === key.userId &&
            c.consentType === key.consentType &&
            c.consentVersion === key.consentVersion
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const created = {
          id: nextUuid(),
          userId: create.userId as string,
          consentType: create.consentType as
            'camera' | 'data_processing' | 'clinician_clearance_ack',
          consentVersion: create.consentVersion as string,
          granted: Boolean(create.granted),
          grantedAt: (create.grantedAt as Date | null) ?? null,
          revokedAt: (create.revokedAt as Date | null) ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        consents.push(created);
        return created;
      },
    },
    healthIntake: {
      findFirst: async ({
        where,
      }: {
        where: { userId: string; status?: 'draft' | 'submitted'; deletedAt: null };
      }) =>
        [...intakes]
          .reverse()
          .find(
            (i) =>
              i.userId === where.userId &&
              (where.status === undefined || i.status === where.status) &&
              i.deletedAt === null
          ) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const row = {
          id: nextUuid(),
          userId: data.userId as string,
          status: data.status as 'draft' | 'submitted',
          primaryGoal: data.primaryGoal as string,
          selectedConditions: data.selectedConditions,
          currentPainRating: data.currentPainRating as number,
          movementLimitations: data.movementLimitations,
          isPregnant: Boolean(data.isPregnant),
          isPostSurgery: Boolean(data.isPostSurgery),
          clinicianClearanceConfirmed: Boolean(data.clinicianClearanceConfirmed),
          limitationNote: (data.limitationNote as string | null) ?? null,
          redFlags: data.redFlags,
          nonMedicalClearanceAcknowledged: Boolean(data.nonMedicalClearanceAcknowledged),
          safetyGateStatus: data.safetyGateStatus as string,
          safetyGateReasons: data.safetyGateReasons,
          submittedAt: (data.submittedAt as Date | null) ?? null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        intakes.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const target = intakes.find((i) => i.id === where.id)!;
        Object.assign(target, data, { updatedAt: new Date() });
        return target;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        const targets = intakes.filter((i) => i.userId === where.userId && i.deletedAt === null);
        for (const t of targets) Object.assign(t, data);
        return { count: targets.length };
      },
    },
    healthCondition: { findMany: async () => [] },
    pose: {
      findMany: async () =>
        STARTER_POSE_CATALOG.map((p) => ({
          ...p,
          isEnabled: true,
          contraindications: p.conditionRules.map((r) => ({
            suitability: r.suitability,
            avoidTag: r.avoidTag,
            rationale: r.rationale,
            condition: { slug: r.conditionSlug },
            safetyRule: { reviewStatus: r.reviewStatus },
          })),
        })),
    },
    userConditionSelection: { updateMany: async () => ({ count: 0 }), upsert: async () => ({}) },
    redFlagResponse: {
      create: async ({ data }: { data: unknown }) => {
        redFlagResponses.push(data);
        return data;
      },
    },
    painLog: {
      create: async ({ data }: { data: unknown }) => {
        painLogs.push(data);
        return data;
      },
      updateMany: async () => ({ count: 0 }),
    },
    safetyEvent: {
      create: async ({ data }: { data: unknown }) => {
        safetyEvents.push(data);
        return data;
      },
    },
    auditEvent: {
      create: async ({ data }: { data: unknown }) => {
        auditEvents.push(data);
        return data;
      },
    },
  };

  return mock as unknown as PrismaClient;
}

describe('Step 04 Onboarding, Health Intake, Safety Gate & Ownership', () => {
  function setupApp() {
    const prisma = createStep04PrismaMock();
    const app = createApp({
      prisma,
      verifyToken: async (token) => {
        if (token === 'token-a') return { supabaseAuthId: USER_A_AUTH };
        if (token === 'token-b') return { supabaseAuthId: USER_B_AUTH };
        return null;
      },
    });
    return { app };
  }

  it('rejects invalid onboarding/intake payloads and blocks planner/session endpoints on red-flag positive', async () => {
    const { app } = setupApp();

    // Invalid onboarding rejected
    const badOnboard = await request(app)
      .put('/api/me/onboarding')
      .set('Authorization', 'Bearer token-a')
      .send({ displayName: 'A' });
    expect(badOnboard.status).toBe(400);

    // Valid onboarding succeeds
    const okOnboard = await request(app)
      .put('/api/me/onboarding')
      .set('Authorization', 'Bearer token-a')
      .send({
        displayName: 'Priya',
        ageRange: '30-44',
        preferredLanguage: 'ta',
        units: 'metric',
        reducedMotion: false,
        highContrast: false,
        cameraConsentGranted: true,
        dataProcessingConsentGranted: true,
      });
    expect(okOnboard.status).toBe(200);

    // Submit red-flag positive intake
    const rfFlags = allNegativeRedFlags().map((f) =>
      f.flagCode === 'sudden_neuro_deficit' ? { ...f, positive: true } : f
    );

    const submitRedFlag = await request(app)
      .post('/api/intake/submit')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'mobility_comfort',
        selectedConditions: ['lower-back-pain'],
        currentPainRating: 4,
        movementLimitations: ['avoid_kneeling'],
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: rfFlags,
        nonMedicalClearanceAcknowledged: true,
      });

    expect(submitRedFlag.status).toBe(200);
    expect(submitRedFlag.body.data.safetyGate.eligibleForPlanning).toBe(false);
    expect(submitRedFlag.body.data.safetyGate.gateStatus).toBe('blocked_red_flag');

    // Direct calls to planner and session-start MUST be blocked (403)
    const previewRes = await request(app)
      .post('/api/plans/preview')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(previewRes.status).toBe(403);
    expect(previewRes.body.error.code).toBe('SAFETY_GATE_BLOCKED');

    const createPlanRes = await request(app)
      .post('/api/plans')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(createPlanRes.status).toBe(403);

    const startSessionRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(startSessionRes.status).toBe(403);
  });

  it('blocks pregnancy/post-surgery without clinician clearance and passes gate once cleared and eligible', async () => {
    const { app } = setupApp();

    await request(app).put('/api/me/onboarding').set('Authorization', 'Bearer token-a').send({
      displayName: 'Kavya',
      ageRange: '30-44',
      preferredLanguage: 'en',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: false,
      dataProcessingConsentGranted: true,
    });

    // Save draft and resume
    const draftRes = await request(app)
      .put('/api/intake/draft')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'stress_calm',
        selectedConditions: ['pregnancy'],
        currentPainRating: 2,
        isPregnant: true,
        clinicianClearanceConfirmed: false,
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: false,
      });
    expect(draftRes.status).toBe(200);

    const resumed = await request(app)
      .get('/api/intake/current')
      .set('Authorization', 'Bearer token-a');
    expect(resumed.status).toBe(200);
    expect(resumed.body.data.intake.status).toBe('draft');

    // Submit pregnancy without clearance -> blocked
    const blockedPreg = await request(app)
      .post('/api/intake/submit')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'stress_calm',
        selectedConditions: ['pregnancy'],
        currentPainRating: 2,
        movementLimitations: [],
        isPregnant: true,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: true,
      });
    expect(blockedPreg.status).toBe(200);
    expect(blockedPreg.body.data.safetyGate.gateStatus).toBe('blocked_clinician_clearance');

    const blockedPlan = await request(app)
      .post('/api/plans')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(blockedPlan.status).toBe(403);

    // Submit with clinician clearance -> passes safety gate and generates plan preview
    const clearedPreg = await request(app)
      .post('/api/intake/submit')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'stress_calm',
        selectedConditions: ['pregnancy'],
        currentPainRating: 2,
        movementLimitations: [],
        isPregnant: true,
        isPostSurgery: false,
        clinicianClearanceConfirmed: true,
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: true,
      });
    expect(clearedPreg.status).toBe(200);
    expect(clearedPreg.body.data.safetyGate.eligibleForPlanning).toBe(true);

    const eligiblePlan = await request(app)
      .post('/api/plans/preview')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(eligiblePlan.status).toBe(200);
    expect(eligiblePlan.body.data.status).toBe('ready');
    expect(eligiblePlan.body.data.totalDurationSeconds).toBeGreaterThanOrEqual(900);
    expect(eligiblePlan.body.data.totalDurationSeconds).toBeLessThanOrEqual(1200);

    // Consent revocation blocks further intake/planning
    const revokeRes = await request(app)
      .put('/api/me/consent')
      .set('Authorization', 'Bearer token-a')
      .send({ consentType: 'data_processing', granted: false });
    expect(revokeRes.status).toBe(200);

    const blockedAfterRevoke = await request(app)
      .post('/api/plans/preview')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(blockedAfterRevoke.status).toBe(403);
    expect(blockedAfterRevoke.body.error.code).toBe('CONSENT_REQUIRED');
  });

  it('isolates User A intake from User B and closes profile on account deletion', async () => {
    const { app } = setupApp();

    await request(app).put('/api/me/onboarding').set('Authorization', 'Bearer token-a').send({
      displayName: 'User A',
      ageRange: '30-44',
      preferredLanguage: 'en',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: false,
      dataProcessingConsentGranted: true,
    });

    await request(app).put('/api/me/onboarding').set('Authorization', 'Bearer token-b').send({
      displayName: 'User B',
      ageRange: '45-59',
      preferredLanguage: 'ta',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: false,
      dataProcessingConsentGranted: true,
    });

    await request(app)
      .post('/api/intake/submit')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'mobility_comfort',
        selectedConditions: ['knee-arthritis'],
        currentPainRating: 3,
        movementLimitations: ['avoid_kneeling'],
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        limitationNote: 'Private knee note A',
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: true,
      });

    const userBIntake = await request(app)
      .get('/api/intake/current')
      .set('Authorization', 'Bearer token-b');
    expect(userBIntake.status).toBe(200);
    expect(userBIntake.body.data.intake).toBeNull();
    expect(JSON.stringify(userBIntake.body)).not.toContain('Private knee note A');

    // Account deletion blocks subsequent access
    const delRes = await request(app).delete('/api/me').set('Authorization', 'Bearer token-a');
    expect(delRes.status).toBe(204);

    const afterDelete = await request(app)
      .get('/api/intake/current')
      .set('Authorization', 'Bearer token-a');
    expect(afterDelete.status).toBe(403);
  });
});
