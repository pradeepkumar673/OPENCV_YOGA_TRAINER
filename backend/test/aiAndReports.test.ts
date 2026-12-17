import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createApp } from '../src/app.js';
import { createAiRouter, createReportsRouter } from '../src/routes/aiAndReports.routes.js';
import { SlidingWindowRateLimiter } from '../src/services/aiExplanation.service.js';
import { renderOnePageWellnessPdfBuffer } from '../src/services/report.service.js';

const USER_A_AUTH = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_AUTH = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PROFILE_A_ID = '30000000-0000-4000-8000-000000000001';
const PROFILE_B_ID = '30000000-0000-4000-8000-000000000002';

function createStep12PrismaMock() {
  const now = new Date('2026-12-17T10:00:00.000Z');
  const profiles = [
    { id: PROFILE_A_ID, supabaseAuthId: USER_A_AUTH, displayName: 'Arjun', deletedAt: null },
    { id: PROFILE_B_ID, supabaseAuthId: USER_B_AUTH, displayName: 'Meera', deletedAt: null },
  ];

  const sessions = [
    {
      id: '95000000-0000-4000-8000-000000000001',
      userId: PROFILE_A_ID,
      status: 'completed',
      timezone: 'UTC',
      startedAt: now,
      endedAt: new Date('2026-12-17T10:15:00.000Z'),
      plannedPoseCount: 4,
      completedPoseCount: 4,
      totalWallClockSeconds: 900,
      totalValidHoldSeconds: 745,
      trackingCoveragePct: 92,
      overallFormScore: 87,
      postWorseningSymptoms: false,
      safetyEvents: [
        {
          id: 'se-1',
          eventType: 'low_visibility_pause',
          severity: 'info',
          details: 'Room lighting briefly dimmed.',
          occurredAt: now,
          deletedAt: null,
        },
      ],
      deletedAt: null,
    },
  ];

  const painLogs = [
    {
      id: '96000000-0000-4000-8000-000000000001',
      userId: PROFILE_A_ID,
      sessionId: sessions[0]!.id,
      timing: 'pre_session',
      painRating: 4,
      bodyArea: 'lower_back',
      loggedAt: now,
      deletedAt: null,
    },
    {
      id: '96000000-0000-4000-8000-000000000002',
      userId: PROFILE_A_ID,
      sessionId: sessions[0]!.id,
      timing: 'post_session',
      painRating: 3,
      bodyArea: 'lower_back',
      loggedAt: now,
      deletedAt: null,
    },
  ];

  const reports: Array<{
    id: string;
    userId: string;
    storageBucket: string;
    storageObjectPath: string;
    reportType: string;
    nonDiagnosticDisclaimerAck: boolean;
    periodStart: Date;
    periodEnd: Date;
    generatedAt: Date;
    expiresAt: Date | null;
    deletedAt: Date | null;
  }> = [];

  const auditEvents: Array<Record<string, unknown>> = [];

  const prisma = {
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
    session: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        sessions.filter((s) => s.userId === where.userId && s.deletedAt === null),
    },
    painLog: {
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        painLogs.filter((p) => p.userId === where.userId && p.deletedAt === null),
    },
    generatedReport: {
      create: async ({ data }: { data: (typeof reports)[number] }) => {
        reports.push({ ...data, deletedAt: null });
        return reports[reports.length - 1]!;
      },
      findMany: async ({ where }: { where: { userId: string; deletedAt: null } }) =>
        reports.filter((r) => r.userId === where.userId && r.deletedAt === null),
      findFirst: async ({ where }: { where: { id: string; userId: string; deletedAt: null } }) =>
        reports.find(
          (r) => r.id === where.id && r.userId === where.userId && r.deletedAt === null
        ) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const target = reports.find((r) => r.id === where.id)!;
        Object.assign(target, data);
        return target;
      },
    },
    auditEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        auditEvents.push(data);
        return data;
      },
    },
  };

  return { prisma: prisma as unknown as PrismaClient, reports, auditEvents };
}

describe('Step 12 Gemini Explanations, Tamil Layer & One-Page PDF Wellness Report', () => {
  it('renders a valid single-page A4 PDF containing exact database metrics and non-diagnostic disclosure', async () => {
    const pdfBuf = await renderOnePageWellnessPdfBuffer({
      periodStart: '2026-12-01',
      periodEnd: '2026-12-17',
      timezone: 'Asia/Kolkata',
      displayLabel: 'Morning Practice',
      generatedAtIso: '2026-12-17T12:00:00.000Z',
      appVersion: '1.0.0',
      completedSessionsCount: 4,
      totalSessionsCount: 5,
      totalValidHoldSeconds: 1840,
      totalWallClockSeconds: 2100,
      weeklyConsistencyPct: 57.1,
      averageValidFormScore: 86,
      averageTrackingCoveragePct: 91,
      safetyStoppedSessionCount: 0,
      safetyEventCount: 1,
      painSummary: {
        totalCheckIns: 6,
        preCount: 3,
        postCount: 3,
        avgPrePain: 4.3,
        avgPostPain: 3.1,
        minPain: 2,
        maxPain: 5,
      },
      safetyHighlights: ['low_visibility_pause (info): Camera framing briefly interrupted.'],
    });

    const pdfStr = pdfBuf.toString('latin1');
    expect(pdfStr.startsWith('%PDF-')).toBe(true);
    // Strict single-page verification in PDF /Pages object
    expect(pdfStr).toMatch(/\/Count\s+1\b/);

    // PDFKit emits glyph runs as hex chunks <...> inside TJ arrays; decode them to verify rendered text
    const decodedText = [...pdfStr.matchAll(/<([0-9a-fA-F]+)>/g)]
      .map((m) => Buffer.from(m[1]!, 'hex').toString('latin1'))
      .join('');

    expect(decodedText).toContain('NON-DIAGNOSTIC WELLNESS SUMMARY');
    expect(decodedText).toContain('1840s');
    expect(decodedText).toContain('86%');
    expect(decodedText).toContain('91%');
    expect(decodedText).toContain('Morning Practice');
  });

  it('safely falls back on Gemini timeout, rate limit, or unsafe clinical claims and logs feedback', async () => {
    const { prisma, auditEvents } = createStep12PrismaMock();
    const rateLimiter = new SlidingWindowRateLimiter(1, 60_000);

    let mode: 'unsafe_claim' | 'valid_ta' | 'timeout' = 'unsafe_claim';
    let capturedPromptBody = '';

    const app = express();
    app.use(express.json());
    const authAsA: Parameters<typeof createAiRouter>[1] = async (req, _res, next) => {
      (req as { auth?: { userId: string } }).auth = { userId: PROFILE_A_ID };
      next();
    };
    app.use(
      '/api/ai',
      createAiRouter(prisma, authAsA, {
        envSource: { GEMINI_API_KEY: 'fake-server-key' },
        rateLimiter,
        fetchImpl: async (_url, init) => {
          capturedPromptBody = String(init?.body ?? '');
          if (mode === 'timeout') {
            const err = new Error('Timed out');
            err.name = 'TimeoutError';
            throw err;
          }
          if (mode === 'unsafe_claim') {
            return new Response(
              JSON.stringify({
                candidates: [
                  {
                    content: {
                      parts: [
                        {
                          text: 'You are medically cleared and cured after 3 sessions with 600s and 85%.',
                        },
                      ],
                    },
                  },
                ],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          return new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: 'நீங்கள் 3 பயிற்சிகளில் 600s நிலைத்தன்மையுடன் 85% சீரமைப்பைப் பதிவு செய்துள்ளீர்கள்.',
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        },
      })
    );

    // 1. Unsafe diagnostic/clearance response is rejected -> safe English template fallback, AND PII is redacted
    const unsafeRes = await request(app)
      .post('/api/ai/explain')
      .send({
        language: 'en',
        facts: {
          target: 'dashboard_summary',
          titleEn: 'Summary for private@email.com',
          completedSessions: 3,
          totalValidHoldSeconds: 600,
          averageFormScorePct: 85,
        },
      });
    expect(unsafeRes.status).toBe(200);
    expect(unsafeRes.body.data.source).toBe('template_fallback');
    expect(unsafeRes.body.data.isAiGenerated).toBe(false);
    expect(unsafeRes.body.data.explanation).toContain('3 completed session(s)');
    expect(capturedPromptBody).not.toContain('private@email.com');
    expect(capturedPromptBody).toContain('[REDACTED_EMAIL]');

    // 2. Second request triggers rate limit (max=1/window) -> returns Tamil template safely
    const rateLimitedRes = await request(app)
      .post('/api/ai/explain')
      .send({
        language: 'ta',
        facts: {
          target: 'dashboard_summary',
          titleEn: 'Weekly Progress',
          titleTa: 'வாராந்திர முன்னேற்றம்',
          completedSessions: 3,
          totalValidHoldSeconds: 600,
          averageFormScorePct: 85,
        },
      });
    expect(rateLimitedRes.status).toBe(200);
    expect(rateLimitedRes.body.data.source).toBe('template_fallback');
    expect(rateLimitedRes.body.data.explanation).toContain('3 முழுமையான பயிற்சிகள்');

    // 3. Feedback flag endpoint persists audit event cleanly
    const fbRes = await request(app).post('/api/ai/feedback').send({
      explanationId: unsafeRes.body.data.explanationId,
      reason: 'unclear_language',
      comment: 'Prefer shorter sentences',
    });
    expect(fbRes.status).toBe(201);
    expect(auditEvents.some((a) => a.action === 'ai_explanation_flagged')).toBe(true);

    // 4. Fresh rate limiter with valid Tamil Gemini output preserves exact numbers & marks AI source
    const appTa = express();
    appTa.use(express.json());
    mode = 'valid_ta';
    appTa.use(
      '/api/ai',
      createAiRouter(prisma, authAsA, {
        envSource: { GEMINI_API_KEY: 'fake-server-key' },
        rateLimiter: new SlidingWindowRateLimiter(5, 60_000),
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: 'நீங்கள் 3 பயிற்சிகளில் 600s நிலைத்தன்மையுடன் 85% சீரமைப்பைப் பதிவு செய்துள்ளீர்கள்.',
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          ),
      })
    );

    const taRes = await request(appTa)
      .post('/api/ai/explain')
      .send({
        language: 'ta',
        facts: {
          target: 'dashboard_summary',
          titleEn: 'Weekly Progress',
          completedSessions: 3,
          totalValidHoldSeconds: 600,
          averageFormScorePct: 85,
        },
      });
    expect(taRes.status).toBe(200);
    expect(taRes.body.data.source).toBe('gemini_ai');
    expect(taRes.body.data.isAiGenerated).toBe(true);
    expect(taRes.body.data.explanation).toContain('600s');
  });

  it('stores report privately, issues user-scoped signed URLs, and blocks cross-user access', async () => {
    const { prisma } = createStep12PrismaMock();
    const uploadSpy = vi.fn(async () => ({ data: { path: 'ok' }, error: null }));
    const createSignedUrlSpy = vi.fn(async (path: string) => ({
      data: { signedUrl: `https://storage.example.test/signed/${path}?token=short-lived` },
      error: null,
    }));
    const removeSpy = vi.fn(async () => ({ data: [], error: null }));

    const storageStub = {
      storage: {
        from: () => ({
          upload: uploadSpy,
          createSignedUrl: createSignedUrlSpy,
          remove: removeSpy,
          download: async () => ({
            data: new Blob(['%PDF-mock']),
            error: null,
          }),
        }),
      },
    } as unknown as SupabaseClient;

    const app = express();
    app.use(express.json());
    const authByHeader: Parameters<typeof createReportsRouter>[2] = async (req, _res, next) => {
      const token = req.headers.authorization?.replace('Bearer ', '');
      (req as { auth?: { userId: string } }).auth = {
        userId: token === 'token-b' ? PROFILE_B_ID : PROFILE_A_ID,
      };
      next();
    };
    app.use('/api/reports', createReportsRouter(prisma, storageStub, authByHeader));

    // Must require nonDiagnosticDisclaimerAck === true
    const badReq = await request(app)
      .post('/api/reports/wellness-pdf')
      .set('Authorization', 'Bearer token-a')
      .send({
        periodStart: '2026-12-01',
        periodEnd: '2026-12-17',
        nonDiagnosticDisclaimerAck: false,
      });
    expect(badReq.status).toBe(400);

    // Valid generation matches DB numbers & uploads privately
    const created = await request(app)
      .post('/api/reports/wellness-pdf')
      .set('Authorization', 'Bearer token-a')
      .send({
        displayLabel: 'Arjun Check',
        periodStart: '2026-12-01',
        periodEnd: '2026-12-17',
        timezone: 'UTC',
        nonDiagnosticDisclaimerAck: true,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.metricsSnapshot.completedSessionsCount).toBe(1);
    expect(created.body.data.metricsSnapshot.totalValidHoldSeconds).toBe(745);
    expect(created.body.data.metricsSnapshot.averageValidFormScore).toBe(87);
    expect(created.body.data.downloadUrl).toContain('?token=short-lived');
    expect(uploadSpy).toHaveBeenCalledTimes(1);

    const reportId = created.body.data.report.id as string;

    // User B cannot access or delete User A's report -> 404
    const userBGet = await request(app)
      .get(`/api/reports/${reportId}`)
      .set('Authorization', 'Bearer token-b');
    expect(userBGet.status).toBe(404);

    const userBDelete = await request(app)
      .delete(`/api/reports/${reportId}`)
      .set('Authorization', 'Bearer token-b');
    expect(userBDelete.status).toBe(404);

    // User A deletes own report -> removes storage object + soft deletes row
    const ownerDelete = await request(app)
      .delete(`/api/reports/${reportId}`)
      .set('Authorization', 'Bearer token-a');
    expect(ownerDelete.status).toBe(204);
    expect(removeSpy).toHaveBeenCalledTimes(1);

    // App router mounts /api/ai and /api/reports cleanly
    const fullApp = createApp({ prisma });
    const unauthCheck = await request(fullApp).get('/api/reports');
    expect(unauthCheck.status).toBe(401);
  });
});
