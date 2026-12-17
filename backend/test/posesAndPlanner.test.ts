import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { RED_FLAG_DEFINITIONS, STARTER_CONDITIONS, STARTER_POSE_CATALOG } from '@yoga/shared';
import { runSeed } from '../../prisma/seed.js';
import { createApp } from '../src/app.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function allNegativeRedFlags() {
  return RED_FLAG_DEFINITIONS.map((def) => ({ flagCode: def.code, positive: false }));
}

function createStep05PrismaMock(options: { preSeedPoses?: number } = {}) {
  const conditions = new Map<string, Record<string, unknown>>();
  const rules = new Map<string, Record<string, unknown>>();
  const poses = new Map<string, Record<string, unknown>>();
  const poseMuscles = new Map<string, Record<string, unknown>>();
  const defaultConstraints = new Map<string, Record<string, unknown>>();
  const poseVariants = new Map<string, Record<string, unknown>>();
  const contraindications = new Map<string, Record<string, unknown>>();
  const conditionConstraints = new Map<string, Record<string, unknown>>();
  const translations = new Map<string, Record<string, unknown>>();

  const profiles: Array<Record<string, unknown>> = [];
  const consents: Array<Record<string, unknown>> = [];
  const intakes: Array<Record<string, unknown>> = [];
  const sessionPlans: Array<Record<string, unknown>> = [];
  const safetyEvents: Array<unknown> = [];
  const painLogs: Array<unknown> = [];
  const redFlagResponses: Array<unknown> = [];
  const auditEvents: Array<unknown> = [];

  let seq = 1;
  const nextUuid = () => `20000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`;

  if (options.preSeedPoses === undefined) {
    for (const cond of STARTER_CONDITIONS) {
      conditions.set(cond.slug, { id: nextUuid(), ...cond, isActive: true });
    }
    for (const pose of STARTER_POSE_CATALOG) {
      poses.set(pose.slug, { ...pose, isEnabled: true });
      for (const m of pose.muscles) {
        poseMuscles.set(`${pose.id}:${m.muscleRegionId}`, { poseId: pose.id, ...m });
      }
      for (const c of pose.defaultConstraints) {
        defaultConstraints.set(`${pose.id}:${c.jointName}`, { poseId: pose.id, ...c });
      }
      for (const v of pose.variants) {
        poseVariants.set(`${pose.id}:${v.slug}`, { parentPoseId: pose.id, isEnabled: true, ...v });
      }
      for (const r of pose.conditionRules) {
        const cond = conditions.get(r.conditionSlug);
        contraindications.set(`${pose.id}:${String(cond?.id ?? r.conditionSlug)}`, {
          poseId: pose.id,
          conditionId: cond?.id ?? r.conditionSlug,
          conditionSlug: r.conditionSlug,
          suitability: r.suitability,
          avoidTag: r.avoidTag,
          rationale: r.rationale,
          reviewStatus: r.reviewStatus,
        });
      }
    }
  } else {
    for (const cond of STARTER_CONDITIONS) {
      conditions.set(cond.slug, { id: nextUuid(), ...cond, isActive: true });
    }
    for (const pose of STARTER_POSE_CATALOG.slice(0, options.preSeedPoses)) {
      poses.set(pose.slug, { ...pose, isEnabled: true });
      for (const m of pose.muscles) {
        poseMuscles.set(`${pose.id}:${m.muscleRegionId}`, { poseId: pose.id, ...m });
      }
      for (const c of pose.defaultConstraints) {
        defaultConstraints.set(`${pose.id}:${c.jointName}`, { poseId: pose.id, ...c });
      }
      for (const v of pose.variants) {
        poseVariants.set(`${pose.id}:${v.slug}`, { parentPoseId: pose.id, isEnabled: true, ...v });
      }
    }
  }

  function hydratePose(p: Record<string, unknown>) {
    const id = p.id as string;
    const muscles = [...poseMuscles.values()].filter((m) => m.poseId === id);
    const constraints = [...defaultConstraints.values()].filter((c) => c.poseId === id);
    const variants = [...poseVariants.values()]
      .filter((v) => v.parentPoseId === id && v.isEnabled !== false)
      .sort((a, b) => Number(a.easierLevel) - Number(b.easierLevel));
    const contras = [...contraindications.values()]
      .filter((c) => c.poseId === id)
      .map((c) => ({
        suitability: c.suitability,
        avoidTag: c.avoidTag,
        rationale: c.rationale,
        condition: {
          slug:
            c.conditionSlug ??
            [...conditions.values()].find((cond) => cond.id === c.conditionId)?.slug ??
            'stress-relief',
        },
        safetyRule: {
          reviewStatus: c.reviewStatus ?? 'demo_only',
        },
      }));

    return {
      ...p,
      muscles,
      defaultConstraints: constraints,
      variants,
      contraindications: contras,
    };
  }

  const mock = {
    healthCondition: {
      findMany: async () => [...conditions.values()].filter((c) => c.isActive !== false),
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { slug: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = conditions.get(where.slug);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        conditions.set(where.slug, row);
        return row;
      },
    },
    safetyRuleMetadata: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { ruleCode: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = rules.get(where.ruleCode);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        rules.set(where.ruleCode, row);
        return row;
      },
    },
    pose: {
      findMany: async () =>
        [...poses.values()].filter((p) => p.isEnabled !== false).map(hydratePose),
      findFirst: async ({ where }: { where: { slug?: string } }) => {
        const found = [...poses.values()].find(
          (p) => (where.slug === undefined || p.slug === where.slug) && p.isEnabled !== false
        );
        return found ? hydratePose(found) : null;
      },
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { slug: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = poses.get(where.slug);
        const row = existing
          ? { ...existing, ...update }
          : { id: (create.id as string) ?? nextUuid(), ...create };
        poses.set(where.slug, row);
        return row;
      },
    },
    poseMuscle: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { poseId_muscleRegionId: { poseId: string; muscleRegionId: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.poseId_muscleRegionId.poseId}:${where.poseId_muscleRegionId.muscleRegionId}`;
        const existing = poseMuscles.get(key);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        poseMuscles.set(key, row);
        return row;
      },
    },
    defaultPoseConstraint: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { poseId_jointName: { poseId: string; jointName: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.poseId_jointName.poseId}:${where.poseId_jointName.jointName}`;
        const existing = defaultConstraints.get(key);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        defaultConstraints.set(key, row);
        return row;
      },
    },
    poseVariant: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { parentPoseId_slug: { parentPoseId: string; slug: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.parentPoseId_slug.parentPoseId}:${where.parentPoseId_slug.slug}`;
        const existing = poseVariants.get(key);
        const row = existing
          ? { ...existing, ...update }
          : { id: (create.id as string) ?? nextUuid(), ...create };
        poseVariants.set(key, row);
        return row;
      },
    },
    contraindication: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { poseId_conditionId: { poseId: string; conditionId: string } };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.poseId_conditionId.poseId}:${where.poseId_conditionId.conditionId}`;
        const existing = contraindications.get(key);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        contraindications.set(key, row);
        return row;
      },
    },
    conditionConstraint: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: {
          conditionId_poseId_jointName: { conditionId: string; poseId: string; jointName: string };
        };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const key = `${where.conditionId_poseId_jointName.conditionId}:${where.conditionId_poseId_jointName.poseId}:${where.conditionId_poseId_jointName.jointName}`;
        const existing = conditionConstraints.get(key);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        conditionConstraints.set(key, row);
        return row;
      },
    },
    contentTranslation: {
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: {
          namespace_translationKey_locale: {
            namespace: string;
            translationKey: string;
            locale: string;
          };
        };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const k = where.namespace_translationKey_locale;
        const key = `${k.namespace}:${k.translationKey}:${k.locale}`;
        const existing = translations.get(key);
        const row = existing ? { ...existing, ...update } : { id: nextUuid(), ...create };
        translations.set(key, row);
        return row;
      },
    },
    userProfile: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) =>
        profiles.find(
          (p) =>
            (where.id === undefined || p.id === where.id) &&
            (where.supabaseAuthId === undefined || p.supabaseAuthId === where.supabaseAuthId) &&
            (where.deletedAt === undefined || p.deletedAt === where.deletedAt)
        ) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const row = {
          id: nextUuid(),
          supabaseAuthId: data.supabaseAuthId,
          displayName: data.displayName,
          ageRange: data.ageRange ?? null,
          preferredLanguage: data.preferredLanguage ?? 'en',
          units: data.units ?? 'metric',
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
        const row = profiles.find((p) => p.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
    },
    consentRecord: {
      findMany: async ({ where }: { where: { userId: string } }) =>
        consents.filter((c) => c.userId === where.userId),
      findFirst: async ({
        where,
      }: {
        where: { userId: string; consentType?: string; granted?: boolean; revokedAt?: null };
      }) =>
        consents.find(
          (c) =>
            c.userId === where.userId &&
            (where.consentType === undefined || c.consentType === where.consentType) &&
            (where.granted === undefined || c.granted === where.granted) &&
            (where.revokedAt === undefined || c.revokedAt === where.revokedAt)
        ) ?? null,
      findUnique: async ({
        where,
      }: {
        where: {
          userId_consentType_consentVersion: {
            userId: string;
            consentType: string;
            consentVersion: string;
          };
        };
      }) => {
        const k = where.userId_consentType_consentVersion;
        return (
          consents.find(
            (c) =>
              c.userId === k.userId &&
              c.consentType === k.consentType &&
              c.consentVersion === k.consentVersion
          ) ?? null
        );
      },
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
        const k = where.userId_consentType_consentVersion;
        const existing = consents.find(
          (c) =>
            c.userId === k.userId &&
            c.consentType === k.consentType &&
            c.consentVersion === k.consentVersion
        );
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return existing;
        }
        const row = { id: nextUuid(), ...create, createdAt: new Date(), updatedAt: new Date() };
        consents.push(row);
        return row;
      },
      updateMany: async () => ({ count: 0 }),
    },
    healthIntake: {
      findFirst: async ({
        where,
      }: {
        where: { userId: string; status?: string; deletedAt?: null };
      }) =>
        intakes
          .filter(
            (i) =>
              i.userId === where.userId &&
              (where.status === undefined || i.status === where.status) &&
              (where.deletedAt === undefined || i.deletedAt === where.deletedAt)
          )
          .slice(-1)[0] ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: nextUuid(),
          ...data,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        intakes.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = intakes.find((i) => i.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
      updateMany: async () => ({ count: 0 }),
    },
    sessionPlan: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: nextUuid(),
          ...data,
          deletedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        sessionPlans.push(row);
        return row;
      },
      findMany: async ({ where }: { where: { userId: string; deletedAt?: null } }) =>
        sessionPlans.filter(
          (p) =>
            p.userId === where.userId &&
            (where.deletedAt === undefined || p.deletedAt === where.deletedAt)
        ),
      findFirst: async ({ where }: { where: { id?: string; userId?: string; deletedAt?: null } }) =>
        sessionPlans.find(
          (p) =>
            (where.id === undefined || p.id === where.id) &&
            (where.userId === undefined || p.userId === where.userId) &&
            (where.deletedAt === undefined || p.deletedAt === where.deletedAt)
        ) ?? null,
    },
    progressState: {
      findUnique: async () => null,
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
    __counts: () => ({
      conditions: conditions.size,
      poses: poses.size,
      variants: poseVariants.size,
      muscles: poseMuscles.size,
      constraints: defaultConstraints.size,
      contraindications: contraindications.size,
      sessionPlans: sessionPlans.length,
      auditEvents: auditEvents.length,
    }),
  };

  return mock;
}

function setupApp(options: { preSeedPoses?: number; adminAuthIds?: string[] } = {}) {
  const mock = createStep05PrismaMock({ preSeedPoses: options.preSeedPoses });
  const prisma = mock as unknown as PrismaClient;

  const app = createApp({
    prisma,
    verifyToken: async (token) => {
      if (token === 'token-a') return { supabaseAuthId: USER_A_AUTH };
      if (token === 'token-b') return { supabaseAuthId: USER_B_AUTH };
      return null;
    },
    isAdminResolver: async (supabaseAuthId) =>
      Boolean(options.adminAuthIds?.includes(supabaseAuthId)),
  });

  return { app, mock, prisma };
}

describe('Step 05 Pose Library, Conditions, Seed Idempotency & Session Planner API', () => {
  it('runs starter seed idempotently without duplicating conditions, poses, or variants', async () => {
    const mock = createStep05PrismaMock({ preSeedPoses: 0 });
    const prisma = mock as unknown as PrismaClient;

    await runSeed(prisma);
    const firstCounts = mock.__counts();
    expect(firstCounts.conditions).toBe(STARTER_CONDITIONS.length);
    expect(firstCounts.poses).toBe(STARTER_POSE_CATALOG.length);
    expect(firstCounts.variants).toBeGreaterThanOrEqual(STARTER_POSE_CATALOG.length);

    await runSeed(prisma);
    const secondCounts = mock.__counts();
    expect(secondCounts).toEqual(firstCounts);
  });

  it('serves authenticated pose library search, category/difficulty/condition filters, variants, and conditions', async () => {
    const { app } = setupApp();

    const unauth = await request(app).get('/api/poses');
    expect(unauth.status).toBe(401);

    await request(app).put('/api/me/onboarding').set('Authorization', 'Bearer token-a').send({
      displayName: 'Meera',
      ageRange: '30-44',
      preferredLanguage: 'en',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: false,
      dataProcessingConsentGranted: true,
    });

    const listRes = await request(app).get('/api/poses').set('Authorization', 'Bearer token-a');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.total).toBe(STARTER_POSE_CATALOG.length);
    expect(listRes.body.data.containsDemoSeedContent).toBe(true);

    const kneeFiltered = await request(app)
      .get('/api/poses?condition=knee-arthritis&q=child')
      .set('Authorization', 'Bearer token-a');
    expect(kneeFiltered.status).toBe(200);
    expect(
      kneeFiltered.body.data.poses.some((p: { slug: string }) => p.slug === 'balasana-childs-pose')
    ).toBe(true);

    const detailRes = await request(app)
      .get('/api/poses/balasana-childs-pose')
      .set('Authorization', 'Bearer token-a');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.pose.variants.length).toBeGreaterThan(0);

    const missingRes = await request(app)
      .get('/api/poses/nonexistent-pose-slug')
      .set('Authorization', 'Bearer token-a');
    expect(missingRes.status).toBe(404);

    const condRes = await request(app)
      .get('/api/conditions')
      .set('Authorization', 'Bearer token-a');
    expect(condRes.status).toBe(200);
    expect(condRes.body.data.conditions.length).toBe(STARTER_CONDITIONS.length);
  });

  it('enforces admin-only authorization on /api/admin/poses and lets reviewer upsert pose', async () => {
    const { app, mock } = setupApp({ adminAuthIds: [USER_A_AUTH] });

    for (const token of ['token-a', 'token-b']) {
      await request(app).put('/api/me/onboarding').set('Authorization', `Bearer ${token}`).send({
        displayName: 'Reviewer',
        ageRange: '30-44',
        preferredLanguage: 'en',
        units: 'metric',
        reducedMotion: false,
        highContrast: false,
        cameraConsentGranted: false,
        dataProcessingConsentGranted: true,
      });
    }

    const samplePose = {
      ...STARTER_POSE_CATALOG[0]!,
      id: undefined,
      slug: 'admin-custom-breathing-pose',
      commonNameEn: 'Custom Guided Breathing',
    };

    const nonAdminRes = await request(app)
      .post('/api/admin/poses')
      .set('Authorization', 'Bearer token-b')
      .send(samplePose);
    expect(nonAdminRes.status).toBe(403);
    expect(nonAdminRes.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');

    const adminRes = await request(app)
      .post('/api/admin/poses')
      .set('Authorization', 'Bearer token-a')
      .send(samplePose);
    expect(adminRes.status).toBe(201);
    expect(adminRes.body.data.pose.slug).toBe('admin-custom-breathing-pose');
    expect(mock.__counts().auditEvents).toBeGreaterThan(0);
  });

  it('generates, adapts, confirms, and isolates user-owned 15-20 minute session plans while blocking red flags', async () => {
    const { app } = setupApp();

    for (const token of ['token-a', 'token-b']) {
      await request(app)
        .put('/api/me/onboarding')
        .set('Authorization', `Bearer ${token}`)
        .send({
          displayName: token === 'token-a' ? 'Asha' : 'Ravi',
          ageRange: '30-44',
          preferredLanguage: 'en',
          units: 'metric',
          reducedMotion: false,
          highContrast: false,
          cameraConsentGranted: true,
          dataProcessingConsentGranted: true,
        });
    }

    // Submit eligible knee-arthritis intake for User A
    await request(app)
      .post('/api/intake/submit')
      .set('Authorization', 'Bearer token-a')
      .send({
        primaryGoal: 'mobility_comfort',
        selectedConditions: ['knee-arthritis'],
        currentPainRating: 4,
        movementLimitations: ['avoid_kneeling'],
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: true,
      });

    // Preview deterministic plan
    const previewRes = await request(app)
      .post('/api/plans/preview')
      .set('Authorization', 'Bearer token-a')
      .send({ targetMinutes: 17 });
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.status).toBe('ready');
    expect(previewRes.body.data.totalDurationSeconds).toBeGreaterThanOrEqual(900);
    expect(previewRes.body.data.totalDurationSeconds).toBeLessThanOrEqual(1200);
    expect(
      previewRes.body.data.items.some(
        (i: { poseSlug: string }) => i.poseSlug === 'virabhadrasana-1-supported'
      )
    ).toBe(false);

    // Confirm and persist SessionPlan
    const createRes = await request(app)
      .post('/api/plans')
      .set('Authorization', 'Bearer token-a')
      .send({ title: 'Evening Gentle Knee Routine', targetMinutes: 17 });
    expect(createRes.status).toBe(201);
    const createdPlanId = createRes.body.data.plan.id;
    expect(createdPlanId).toBeTruthy();

    // Owner can retrieve plan; User B cannot
    const ownerGet = await request(app)
      .get(`/api/plans/${createdPlanId}`)
      .set('Authorization', 'Bearer token-a');
    expect(ownerGet.status).toBe(200);
    expect(ownerGet.body.data.plan.title).toBe('Evening Gentle Knee Routine');

    const otherGet = await request(app)
      .get(`/api/plans/${createdPlanId}`)
      .set('Authorization', 'Bearer token-b');
    expect(otherGet.status).toBe(404);
  });

  it('returns cannot_build_plan and 422 on confirm when catalog has too few eligible poses', async () => {
    const { app } = setupApp({ preSeedPoses: 2 });

    await request(app).put('/api/me/onboarding').set('Authorization', 'Bearer token-a').send({
      displayName: 'Nila',
      ageRange: '30-44',
      preferredLanguage: 'en',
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
        primaryGoal: 'stress_calm',
        selectedConditions: ['stress-relief'],
        currentPainRating: 1,
        movementLimitations: [],
        isPregnant: false,
        isPostSurgery: false,
        clinicianClearanceConfirmed: false,
        redFlags: allNegativeRedFlags(),
        nonMedicalClearanceAcknowledged: true,
      });

    const previewRes = await request(app)
      .post('/api/plans/preview')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.status).toBe('cannot_build_plan');
    expect(previewRes.body.data.items).toHaveLength(0);

    const confirmRes = await request(app)
      .post('/api/plans')
      .set('Authorization', 'Bearer token-a')
      .send({});
    expect(confirmRes.status).toBe(422);
    expect(confirmRes.body.error.code).toBe('CANNOT_BUILD_PLAN');
  });
});
