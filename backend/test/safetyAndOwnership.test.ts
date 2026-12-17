import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import { isApprovedActiveClinicalRule } from '../src/services/safetyRules.service.js';

const USER_A_AUTH_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_A_PROFILE_ID = '11111111-1111-4111-8111-111111111111';
const USER_B_AUTH_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const USER_B_PROFILE_ID = '22222222-2222-4222-8222-222222222222';

function createInMemoryPrismaMock() {
  const effectiveDate = new Date('2026-12-01T00:00:00.000Z');
  const safetyRules = [
    {
      id: '33333333-3333-4333-8333-333333333331',
      ruleCode: 'DRAFT_UNREVIEWED_RULE',
      source: 'INTERNAL_DRAFT',
      version: '0.1.0',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: 'draft' as const,
      severity: 'caution' as const,
      rationale: 'Unreviewed draft.',
      enabledInProduction: false,
      isDemoOnly: false,
      createdAt: effectiveDate,
      updatedAt: effectiveDate,
    },
    {
      id: '33333333-3333-4333-8333-333333333332',
      ruleCode: 'DEMO_KNEE_MOD_V1',
      source: 'DEMO_PLACEHOLDER',
      version: '1.0.0-demo',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: 'demo_only' as const,
      severity: 'caution' as const,
      rationale: 'Demo only rule.',
      enabledInProduction: false,
      isDemoOnly: true,
      createdAt: effectiveDate,
      updatedAt: effectiveDate,
    },
  ];

  const profiles = [
    {
      id: USER_A_PROFILE_ID,
      supabaseAuthId: USER_A_AUTH_ID,
      displayName: 'User A',
      ageRange: '30-39',
      preferredLanguage: 'en' as const,
      units: 'metric' as const,
      reducedMotion: false,
      highContrast: false,
      primaryGoal: 'Lower back comfort',
      deletedAt: null,
      createdAt: effectiveDate,
      updatedAt: effectiveDate,
    },
    {
      id: USER_B_PROFILE_ID,
      supabaseAuthId: USER_B_AUTH_ID,
      displayName: 'User B',
      ageRange: '40-49',
      preferredLanguage: 'ta' as const,
      units: 'metric' as const,
      reducedMotion: true,
      highContrast: false,
      primaryGoal: 'Stress relief',
      deletedAt: null,
      createdAt: effectiveDate,
      updatedAt: effectiveDate,
    },
  ];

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

  let logCounter = 1;

  const prismaMock = {
    $queryRaw: async () => [{ '?column?': 1 }],
    safetyRuleMetadata: {
      findMany: async ({
        where,
      }: {
        where: { reviewStatus?: string; enabledInProduction?: boolean; isDemoOnly?: boolean };
      }) =>
        safetyRules.filter(
          (r) =>
            (where.reviewStatus === undefined || r.reviewStatus === where.reviewStatus) &&
            (where.enabledInProduction === undefined ||
              r.enabledInProduction === where.enabledInProduction) &&
            (where.isDemoOnly === undefined || r.isDemoOnly === where.isDemoOnly)
        ),
    },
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
            p.deletedAt === null
        ) ?? null,
    },
    session: {
      findFirst: async () => null,
    },
    painLog: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        painLogs.filter((l) => l.userId === where.userId && l.deletedAt === null),
      findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt: null } }) =>
        painLogs.find(
          (l) => l.id === where.id && l.userId === where.userId && l.deletedAt === null
        ) ?? null,
      create: async ({
        data,
      }: {
        data: {
          userId: string;
          sessionId: string | null;
          timing: 'pre_session' | 'post_session' | 'check_in';
          painRating: number;
          bodyArea: string | null;
          notes: string | null;
          isDemoSeed: boolean;
        };
      }) => {
        const created = {
          id: `44444444-4444-4444-8444-44444444440${logCounter++}`,
          ...data,
          loggedAt: new Date(),
          deletedAt: null,
        };
        painLogs.push(created);
        return created;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Partial<{ painRating: number; bodyArea: string | null; notes: string | null }>;
      }) => {
        const item = painLogs.find((l) => l.id === where.id);
        if (!item) throw new Error('Not found');
        Object.assign(item, data);
        return item;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; userId: string; deletedAt: null };
        data: { deletedAt: Date };
      }) => {
        const matches = painLogs.filter(
          (l) => l.id === where.id && l.userId === where.userId && l.deletedAt === null
        );
        for (const m of matches) {
          m.deletedAt = data.deletedAt;
        }
        return { count: matches.length };
      },
    },
  };

  return prismaMock as unknown as PrismaClient;
}

describe('Safety rule governance and per-user ownership boundaries', () => {
  it('never promotes draft or demo_only rules as approved active clinical rules', async () => {
    expect(
      isApprovedActiveClinicalRule({
        reviewStatus: 'draft',
        enabledInProduction: true,
        isDemoOnly: false,
      })
    ).toBe(false);
    expect(
      isApprovedActiveClinicalRule({
        reviewStatus: 'demo_only',
        enabledInProduction: true,
        isDemoOnly: true,
      })
    ).toBe(false);
    expect(
      isApprovedActiveClinicalRule({
        reviewStatus: 'reviewed',
        enabledInProduction: true,
        isDemoOnly: false,
      })
    ).toBe(true);

    const app = createApp({ prisma: createInMemoryPrismaMock() });
    const res = await request(app).get('/api/safety-rules?includeDemo=true');

    expect(res.status).toBe(200);
    expect(res.body.activeClinicalRules).toEqual([]);
    expect(res.body.demoOnlyRules).toHaveLength(1);
    expect(res.body.demoOnlyRules[0].ruleCode).toBe('DEMO_KNEE_MOD_V1');
    expect(JSON.stringify(res.body)).not.toContain('DRAFT_UNREVIEWED_RULE');
  });

  it('blocks unauthenticated access and prevents User B from reading, updating, or deleting User A records', async () => {
    const app = createApp({
      prisma: createInMemoryPrismaMock(),
      verifyToken: async (token) => {
        if (token === 'token-user-a') return { supabaseAuthId: USER_A_AUTH_ID };
        if (token === 'token-user-b') return { supabaseAuthId: USER_B_AUTH_ID };
        return null;
      },
    });

    // Unauthenticated rejected
    const unauth = await request(app).get('/api/me/pain-logs');
    expect(unauth.status).toBe(401);

    // User A creates a pain log
    const created = await request(app)
      .post('/api/me/pain-logs')
      .set('Authorization', 'Bearer token-user-a')
      .send({ timing: 'post_session', painRating: 3, bodyArea: 'lower_back', notes: 'Mild' });
    expect(created.status).toBe(201);
    const logId = created.body.data.id as string;

    // Invalid pain rating rejected by Zod
    const badRating = await request(app)
      .post('/api/me/pain-logs')
      .set('Authorization', 'Bearer token-user-a')
      .send({ timing: 'check_in', painRating: 15 });
    expect(badRating.status).toBe(400);

    // User B cannot list User A's pain logs
    const listB = await request(app)
      .get('/api/me/pain-logs')
      .set('Authorization', 'Bearer token-user-b');
    expect(listB.status).toBe(200);
    expect(listB.body.data).toEqual([]);

    // User B cannot read User A's pain log by ID
    const readB = await request(app)
      .get(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-b');
    expect(readB.status).toBe(404);

    // User B cannot update User A's pain log
    const patchB = await request(app)
      .patch(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-b')
      .send({ painRating: 9 });
    expect(patchB.status).toBe(404);

    // User B cannot delete User A's pain log
    const deleteB = await request(app)
      .delete(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-b');
    expect(deleteB.status).toBe(404);

    // User A still sees intact original painRating = 3
    const readA = await request(app)
      .get(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-a');
    expect(readA.status).toBe(200);
    expect(readA.body.data.painRating).toBe(3);

    // User A can update and delete their own log
    const patchA = await request(app)
      .patch(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-a')
      .send({ painRating: 2 });
    expect(patchA.status).toBe(200);
    expect(patchA.body.data.painRating).toBe(2);

    const deleteA = await request(app)
      .delete(`/api/me/pain-logs/${logId}`)
      .set('Authorization', 'Bearer token-user-a');
    expect(deleteA.status).toBe(204);
  });
});
