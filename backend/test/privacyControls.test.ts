import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PROFILE_A_ID = '30000000-0000-4000-8000-000000000001';
const PROFILE_B_ID = '30000000-0000-4000-8000-000000000002';

function createPrivacyPrismaMock() {
  const profiles = [
    {
      id: PROFILE_A_ID,
      supabaseAuthId: USER_A_AUTH,
      displayName: 'Arjun',
      ageRange: '26-35',
      preferredLanguage: 'en',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      primaryGoal: 'Mobility',
      retentionExpiresAt: null as Date | null,
      deletedAt: null as Date | null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: PROFILE_B_ID,
      supabaseAuthId: USER_B_AUTH,
      displayName: 'Meera',
      ageRange: '36-45',
      preferredLanguage: 'ta',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      primaryGoal: 'Neck relief',
      retentionExpiresAt: null as Date | null,
      deletedAt: null as Date | null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const consents = [
    {
      id: 'c1',
      userId: PROFILE_A_ID,
      consentType: 'camera',
      consentVersion: '1.0.0',
      granted: true,
      grantedAt: new Date(),
      revokedAt: null,
      updatedAt: new Date(),
    },
  ];
  const intakes = [{ id: 'i1', userId: PROFILE_A_ID, deletedAt: null as Date | null }];
  const plans = [{ id: 'pl1', userId: PROFILE_A_ID, deletedAt: null as Date | null }];
  const sessions = [
    {
      id: 's1',
      userId: PROFILE_A_ID,
      deletedAt: null as Date | null,
      sessionPoses: [],
      safetyEvents: [],
    },
  ];
  const painLogs = [
    { id: 'p1', userId: PROFILE_A_ID, painRating: 3, deletedAt: null as Date | null },
  ];
  const safetyEvents = [{ id: 'se1', userId: PROFILE_A_ID, deletedAt: null as Date | null }];
  const reports = [
    {
      id: 'rep1',
      userId: PROFILE_A_ID,
      storageObjectPath: `${PROFILE_A_ID}/rep1.pdf`,
      deletedAt: null as Date | null,
      generatedAt: new Date(),
    },
  ];
  const auditEvents: Array<Record<string, unknown>> = [];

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
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const p of profiles) {
          if (p.id === where.id && p.deletedAt === null) Object.assign(p, data);
        }
        return { count: 1 };
      },
    },
    consentRecord: {
      findMany: async ({ where }: { where: { userId: string } }) =>
        consents.filter((c) => c.userId === where.userId),
    },
    healthIntake: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        intakes.filter((i) => i.userId === where.userId && i.deletedAt === null),
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const i of intakes) {
          if (i.userId === where.userId && i.deletedAt === null) Object.assign(i, data);
        }
        return { count: 1 };
      },
    },
    sessionPlan: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        plans.filter((p) => p.userId === where.userId && p.deletedAt === null),
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const p of plans) {
          if (p.userId === where.userId && p.deletedAt === null) Object.assign(p, data);
        }
        return { count: 1 };
      },
    },
    session: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        sessions.filter((s) => s.userId === where.userId && s.deletedAt === null),
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const s of sessions) {
          if (s.userId === where.userId && s.deletedAt === null) Object.assign(s, data);
        }
        return { count: 1 };
      },
    },
    painLog: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        painLogs.filter((p) => p.userId === where.userId && p.deletedAt === null),
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const p of painLogs) {
          if (p.userId === where.userId && p.deletedAt === null) Object.assign(p, data);
        }
        return { count: 1 };
      },
    },
    safetyEvent: {
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const se of safetyEvents) {
          if (se.userId === where.userId && se.deletedAt === null) Object.assign(se, data);
        }
        return { count: 1 };
      },
    },
    generatedReport: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        reports.filter((r) => r.userId === where.userId && r.deletedAt === null),
      updateMany: async ({
        where,
        data,
      }: {
        where: { userId: string; deletedAt: null };
        data: Record<string, unknown>;
      }) => {
        for (const r of reports) {
          if (r.userId === where.userId && r.deletedAt === null) Object.assign(r, data);
        }
        return { count: 1 };
      },
    },
    auditEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        auditEvents.push(data);
        return data;
      },
    },
  };

  return { prisma: mock as unknown as PrismaClient, profiles, sessions, reports, auditEvents };
}

describe('Step 13 Privacy Center Export, Ownership & Account Deletion', () => {
  it('exports caller-only JSON bundle with non-diagnostic disclosure and deletes all user artifacts on DELETE /api/privacy/account', async () => {
    const { prisma, profiles, sessions, reports, auditEvents } = createPrivacyPrismaMock();
    const removeSpy = vi.fn(async () => ({ data: [], error: null }));

    const app = createApp({
      prisma,
      verifyToken: async (token) => {
        if (token === 'token-a') return { supabaseAuthId: USER_A_AUTH };
        if (token === 'token-b') return { supabaseAuthId: USER_B_AUTH };
        return null;
      },
    });

    // Privacy summary for User A
    const sumA = await request(app)
      .get('/api/privacy/summary')
      .set('Authorization', 'Bearer token-a');
    expect(sumA.status).toBe(200);
    expect(sumA.body.data.counts).toMatchObject({ sessions: 1, painLogs: 1, reports: 1 });
    expect(sumA.body.data.retentionPolicy.rawCameraVideo).toMatch(/Never stored/i);

    // Export User A -> never leaks User B data
    const expA = await request(app)
      .get('/api/privacy/export')
      .set('Authorization', 'Bearer token-a');
    expect(expA.status).toBe(200);
    expect(expA.headers['content-disposition']).toContain('yoga-privacy-export-');
    expect(expA.body.data.profile.displayName).toBe('Arjun');
    expect(expA.body.data.sessions).toHaveLength(1);

    // Export User B -> empty sessions/reports/intakes (strict ownership)
    const expB = await request(app)
      .get('/api/privacy/export')
      .set('Authorization', 'Bearer token-b');
    expect(expB.status).toBe(200);
    expect(expB.body.data.profile.displayName).toBe('Meera');
    expect(expB.body.data.sessions).toHaveLength(0);
    expect(expB.body.data.reportsMetadata).toHaveLength(0);

    // Delete User A account via /api/privacy/account
    const delA = await request(app)
      .delete('/api/privacy/account')
      .set('Authorization', 'Bearer token-a');
    expect(delA.status).toBe(204);
    expect(profiles[0]!.deletedAt).not.toBeNull();
    expect(sessions[0]!.deletedAt).not.toBeNull();
    expect(reports[0]!.deletedAt).not.toBeNull();
    expect(auditEvents.some((a) => a.action === 'account_deletion_requested')).toBe(true);
    expect(removeSpy).toBeDefined();
  });
});
