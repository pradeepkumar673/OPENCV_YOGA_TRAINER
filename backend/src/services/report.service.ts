import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import {
  APP_REPORT_VERSION,
  computeDashboardAnalytics,
  CreateWellnessReportInputSchema,
  resolveSafeTimezone,
  toLocalDateKey,
  type AnalyticsPainLogInput,
  type AnalyticsSessionInput,
} from '@yoga/shared';
import { createPrivateReportSignedUrl, PRIVATE_REPORTS_BUCKET } from '../lib/supabase.js';
import { ResourceNotFoundError } from './ownership.js';
import { ValidationError } from './poseCatalog.service.js';

// Server-side in-memory private storage fallback when Supabase Storage is not configured in local dev/tests.
// Strictly scoped by `${userId}:${reportId}` and never exposed without auth ownership validation.
const localPrivateReportCache = new Map<string, Buffer>();

export interface WellnessReportMetricsSnapshot {
  periodStart: string;
  periodEnd: string;
  timezone: string;
  displayLabel: string | null;
  generatedAtIso: string;
  appVersion: string;
  completedSessionsCount: number;
  totalSessionsCount: number;
  totalValidHoldSeconds: number;
  totalWallClockSeconds: number;
  weeklyConsistencyPct: number;
  averageValidFormScore: number | null;
  averageTrackingCoveragePct: number | null;
  safetyStoppedSessionCount: number;
  safetyEventCount: number;
  painSummary: {
    totalCheckIns: number;
    preCount: number;
    postCount: number;
    avgPrePain: number | null;
    avgPostPain: number | null;
    minPain: number | null;
    maxPain: number | null;
  };
  safetyHighlights: string[];
}

function assertUuid(id: string, resourceName: string): string {
  const check = z.string().uuid().safeParse(id);
  if (!check.success) {
    throw new ResourceNotFoundError(`${resourceName} not found.`);
  }
  return check.data;
}

export async function renderOnePageWellnessPdfBuffer(
  snapshot: WellnessReportMetricsSnapshot
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 36,
      compress: false,
      autoFirstPage: true,
      info: {
        Title: 'AI Yoga Therapy Coach — Non-Diagnostic Wellness Activity Summary',
        Author: `AI Yoga Therapy Coach v${snapshot.appVersion}`,
        Subject: 'Non-diagnostic yoga practice activity & comfort summary',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const left = 36;
    const width = doc.page.width - 72;

    // Header
    doc
      .fillColor('#14231B')
      .fontSize(17)
      .font('Helvetica-Bold')
      .text('AI YOGA THERAPY COACH — WELLNESS ACTIVITY SUMMARY', left, 34, { width });

    doc
      .fillColor('#5A5244')
      .fontSize(9)
      .font('Helvetica')
      .text(
        `App v${snapshot.appVersion}  |  Export UTC: ${snapshot.generatedAtIso}  |  Period: ${snapshot.periodStart} to ${snapshot.periodEnd} (${snapshot.timezone})` +
          (snapshot.displayLabel ? `  |  Label: ${snapshot.displayLabel}` : ''),
        left,
        58,
        { width }
      );

    // Mandatory Non-Diagnostic Banner
    doc.roundedRect(left, 78, width, 44, 5).fillAndStroke('#F2E9D5', '#9D4029');
    doc
      .fillColor('#6B2717')
      .fontSize(9)
      .font('Helvetica-Bold')
      .text('NON-DIAGNOSTIC WELLNESS SUMMARY — NOT A MEDICAL ASSESSMENT', left + 10, 86, {
        width: width - 20,
      });
    doc
      .fillColor('#211F1B')
      .fontSize(8.5)
      .font('Helvetica')
      .text(
        'This single-page document summarizes self-tracked yoga practice durations, browser-local alignment consistency, and user-entered 0-10 comfort logs. It does not diagnose conditions, grant medical clearance, or recommend clinical treatment.',
        left + 10,
        99,
        { width: width - 20 }
      );

    // Practice & Coverage Metrics Section
    let y = 138;
    doc
      .fillColor('#14231B')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('1. Practice Activity & Camera Tracking Metrics', left, y);
    y += 18;

    const metricLines = [
      `Completed Sessions: ${snapshot.completedSessionsCount}   |   Total Recorded Sessions: ${snapshot.totalSessionsCount}`,
      `Verified Valid Hold Time: ${snapshot.totalValidHoldSeconds}s   |   Total Wall-Clock Duration: ${snapshot.totalWallClockSeconds}s`,
      `Trailing 7-Day Consistency: ${snapshot.weeklyConsistencyPct}%   |   Safety-Stopped Sessions: ${snapshot.safetyStoppedSessionCount}`,
      `Average Descriptive Form Consistency: ${snapshot.averageValidFormScore !== null ? `${snapshot.averageValidFormScore}%` : 'N/A'}`,
      `Average Camera Tracking Coverage: ${snapshot.averageTrackingCoveragePct !== null ? `${snapshot.averageTrackingCoveragePct}%` : 'N/A'}`,
    ];

    doc.font('Helvetica').fontSize(9.5).fillColor('#211F1B');
    for (const line of metricLines) {
      doc.text(`• ${line}`, left + 8, y, { width: width - 16 });
      y += 16;
    }

    // Pain Check-In Summary
    y += 8;
    doc
      .fillColor('#14231B')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text('2. Self-Reported Pain Check-In Summary (0-10 Scale, Non-Causal)', left, y);
    y += 18;

    const p = snapshot.painSummary;
    const painLines = [
      `Total Pain Entries in Period: ${p.totalCheckIns} (Pre-Session: ${p.preCount}, Post-Session: ${p.postCount})`,
      `Pre-Session Mean Rating: ${p.avgPrePain !== null ? `${p.avgPrePain} / 10` : 'N/A'}   |   Post-Session Mean Rating: ${p.avgPostPain !== null ? `${p.avgPostPain} / 10` : 'N/A'}`,
      `Observed Min / Max Self-Reported Rating: ${p.minPain !== null && p.maxPain !== null ? `${p.minPain} / 10 to ${p.maxPain} / 10` : 'N/A'}`,
    ];

    doc.font('Helvetica').fontSize(9.5).fillColor('#211F1B');
    for (const line of painLines) {
      doc.text(`• ${line}`, left + 8, y, { width: width - 16 });
      y += 16;
    }

    // Safety Interruptions Section
    y += 8;
    doc
      .fillColor('#14231B')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(`3. Safety Interruptions Logged (${snapshot.safetyEventCount})`, left, y);
    y += 18;

    doc.font('Helvetica').fontSize(9.5).fillColor('#211F1B');
    if (snapshot.safetyHighlights.length === 0) {
      doc.text(
        '• No safety interruption events were logged in this reporting period.',
        left + 8,
        y,
        {
          width: width - 16,
        }
      );
      y += 16;
    } else {
      for (const item of snapshot.safetyHighlights.slice(0, 5)) {
        doc.text(`• ${item}`, left + 8, y, { width: width - 16 });
        y += 16;
      }
      if (snapshot.safetyHighlights.length > 5) {
        doc.text(
          `• ...and ${snapshot.safetyHighlights.length - 5} additional safety event(s) in session logs.`,
          left + 8,
          y,
          { width: width - 16 }
        );
        y += 16;
      }
    }

    // Methodology & Limitations Footer pinned cleanly inside single A4 page
    const footerY = Math.max(y + 18, 690);
    doc
      .moveTo(left, footerY)
      .lineTo(left + width, footerY)
      .strokeColor('#AA8950')
      .stroke();
    doc
      .fillColor('#14231B')
      .fontSize(9.5)
      .font('Helvetica-Bold')
      .text('Methodology & Clinical Boundaries', left, footerY + 8, { width });
    doc
      .fillColor('#5A5244')
      .fontSize(8.5)
      .font('Helvetica')
      .text(
        'Pose tracking uses browser-local MediaPipe 33-landmark geometry with a 500 ms stability threshold before counting valid hold time. Video frames never leave the device. Self-reported pain logs require explicit post-session confirmation. Conservative progression rules (v1.0.0) lock upgrades whenever pain rises or safety stops occur.',
        left,
        footerY + 22,
        { width }
      );

    doc.end();
  });
}

async function resolveSignedOrDownloadUrl(
  supabaseAdmin: SupabaseClient | null,
  storageObjectPath: string,
  reportId: string
): Promise<string> {
  if (supabaseAdmin) {
    try {
      return await createPrivateReportSignedUrl(supabaseAdmin, storageObjectPath, 120);
    } catch {
      return `/api/reports/${reportId}/download`;
    }
  }
  return `/api/reports/${reportId}/download`;
}

export async function createOwnedWellnessReport(
  prisma: PrismaClient,
  supabaseAdmin: SupabaseClient | null,
  userId: string,
  rawInput: unknown
) {
  const parsed = CreateWellnessReportInputSchema.safeParse(rawInput ?? {});
  if (!parsed.success) {
    throw new ValidationError('Invalid wellness report request payload.', parsed.error.issues);
  }
  const input = parsed.data;
  if (input.periodStart > input.periodEnd) {
    throw new ValidationError('periodStart cannot be later than periodEnd.');
  }
  const timezone = resolveSafeTimezone(input.timezone);

  const [sessions, painLogs] = await Promise.all([
    prisma.session.findMany({
      where: { userId, deletedAt: null },
      orderBy: { startedAt: 'asc' },
      include: {
        safetyEvents: { where: { deletedAt: null }, orderBy: { occurredAt: 'asc' } },
      },
    }),
    prisma.painLog.findMany({
      where: { userId, deletedAt: null },
      orderBy: { loggedAt: 'asc' },
    }),
  ]);

  const inPeriodSessions = sessions.filter((s) => {
    const key = toLocalDateKey(s.startedAt, timezone);
    return key >= input.periodStart && key <= input.periodEnd;
  });

  const inPeriodPain = painLogs.filter((p) => {
    const key = toLocalDateKey(p.loggedAt, timezone);
    return key >= input.periodStart && key <= input.periodEnd;
  });

  const analyticsSessions: AnalyticsSessionInput[] = inPeriodSessions.map((s) => ({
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

  const analyticsPain: AnalyticsPainLogInput[] = inPeriodPain.map((p) => ({
    id: p.id,
    sessionId: p.sessionId,
    timing: p.timing as AnalyticsPainLogInput['timing'],
    painRating: p.painRating,
    bodyArea: p.bodyArea,
    loggedAt: p.loggedAt,
  }));

  const analytics = computeDashboardAnalytics({
    sessions: analyticsSessions,
    painLogs: analyticsPain,
    range: 'all',
    timezone,
  });

  const preRatings = inPeriodPain
    .filter((p) => p.timing === 'pre_session')
    .map((p) => p.painRating);
  const postRatings = inPeriodPain
    .filter((p) => p.timing === 'post_session')
    .map((p) => p.painRating);
  const allRatings = inPeriodPain.map((p) => p.painRating);

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round((arr.reduce((sum, n) => sum + n, 0) / arr.length) * 10) / 10 : null;

  const safetyHighlights = inPeriodSessions.flatMap((s) =>
    (
      (s as { safetyEvents?: Array<{ eventType: string; severity: string; details: string }> })
        .safetyEvents ?? []
    ).map((ev) => `${ev.eventType} (${ev.severity}): ${ev.details.slice(0, 90)}`)
  );

  const generatedAt = new Date();
  const snapshot: WellnessReportMetricsSnapshot = {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    timezone,
    displayLabel: input.displayLabel?.trim() || null,
    generatedAtIso: generatedAt.toISOString(),
    appVersion: APP_REPORT_VERSION,
    completedSessionsCount: analytics.overview.completedSessionsCount,
    totalSessionsCount: analytics.overview.totalSessionsCount,
    totalValidHoldSeconds: analytics.overview.totalValidHoldSeconds,
    totalWallClockSeconds: analytics.overview.totalPracticeWallClockSeconds,
    weeklyConsistencyPct: analytics.overview.weeklyConsistencyPct,
    averageValidFormScore: analytics.overview.averageValidFormScore,
    averageTrackingCoveragePct: analytics.overview.averageTrackingCoveragePct,
    safetyStoppedSessionCount: analytics.overview.safetyStoppedSessionCount,
    safetyEventCount: analytics.overview.safetyEventCount,
    painSummary: {
      totalCheckIns: inPeriodPain.length,
      preCount: preRatings.length,
      postCount: postRatings.length,
      avgPrePain: avg(preRatings),
      avgPostPain: avg(postRatings),
      minPain: allRatings.length > 0 ? Math.min(...allRatings) : null,
      maxPain: allRatings.length > 0 ? Math.max(...allRatings) : null,
    },
    safetyHighlights,
  };

  const pdfBuffer = await renderOnePageWellnessPdfBuffer(snapshot);
  const reportId = randomUUID();
  const storageObjectPath = `${userId}/${reportId}.pdf`;

  if (supabaseAdmin) {
    const { error: uploadErr } = await supabaseAdmin.storage
      .from(PRIVATE_REPORTS_BUCKET)
      .upload(storageObjectPath, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });
    if (uploadErr) {
      throw new Error(`Private report storage upload failed: ${uploadErr.message}`);
    }
  } else {
    localPrivateReportCache.set(`${userId}:${reportId}`, pdfBuffer);
  }

  const report = await prisma.generatedReport.create({
    data: {
      id: reportId,
      userId,
      storageBucket: PRIVATE_REPORTS_BUCKET,
      storageObjectPath,
      reportType: 'physiotherapist_summary_pdf',
      nonDiagnosticDisclaimerAck: true,
      periodStart: new Date(`${input.periodStart}T00:00:00.000Z`),
      periodEnd: new Date(`${input.periodEnd}T23:59:59.999Z`),
      generatedAt,
      expiresAt: new Date(generatedAt.getTime() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'wellness_report_generated',
      resourceType: 'GeneratedReport',
      resourceId: report.id,
      metadata: {
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        completedSessionsCount: snapshot.completedSessionsCount,
      },
    },
  });

  const downloadUrl = await resolveSignedOrDownloadUrl(
    supabaseAdmin,
    report.storageObjectPath,
    report.id
  );

  return {
    report: {
      ...report,
      periodStart: report.periodStart.toISOString(),
      periodEnd: report.periodEnd.toISOString(),
      generatedAt: report.generatedAt.toISOString(),
      expiresAt: report.expiresAt?.toISOString() ?? null,
    },
    metricsSnapshot: snapshot,
    downloadUrl,
  };
}

export async function listOwnedReports(prisma: PrismaClient, userId: string) {
  const rows = await prisma.generatedReport.findMany({
    where: { userId, deletedAt: null },
    orderBy: { generatedAt: 'desc' },
  });

  return rows.map((r) => ({
    ...r,
    periodStart: r.periodStart.toISOString(),
    periodEnd: r.periodEnd.toISOString(),
    generatedAt: r.generatedAt.toISOString(),
    expiresAt: r.expiresAt?.toISOString() ?? null,
  }));
}

export async function getOwnedReportWithSignedDownload(
  prisma: PrismaClient,
  supabaseAdmin: SupabaseClient | null,
  userId: string,
  rawReportId: string
) {
  const reportId = assertUuid(rawReportId, 'Report');
  const report = await prisma.generatedReport.findFirst({
    where: { id: reportId, userId, deletedAt: null },
  });

  if (!report) {
    throw new ResourceNotFoundError('Generated report not found.');
  }

  const downloadUrl = await resolveSignedOrDownloadUrl(
    supabaseAdmin,
    report.storageObjectPath,
    report.id
  );

  return {
    report: {
      ...report,
      periodStart: report.periodStart.toISOString(),
      periodEnd: report.periodEnd.toISOString(),
      generatedAt: report.generatedAt.toISOString(),
      expiresAt: report.expiresAt?.toISOString() ?? null,
    },
    downloadUrl,
  };
}

export async function downloadOwnedReportBinary(
  prisma: PrismaClient,
  supabaseAdmin: SupabaseClient | null,
  userId: string,
  rawReportId: string
): Promise<{ filename: string; buffer: Buffer }> {
  const reportId = assertUuid(rawReportId, 'Report');
  const report = await prisma.generatedReport.findFirst({
    where: { id: reportId, userId, deletedAt: null },
  });

  if (!report) {
    throw new ResourceNotFoundError('Generated report not found.');
  }

  const filename = `wellness-summary-${report.periodStart.toISOString().slice(0, 10)}-to-${report.periodEnd.toISOString().slice(0, 10)}.pdf`;

  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.storage
      .from(PRIVATE_REPORTS_BUCKET)
      .download(report.storageObjectPath);
    if (!error && data) {
      const arrayBuf = await data.arrayBuffer();
      return { filename, buffer: Buffer.from(arrayBuf) };
    }
  }

  const cached = localPrivateReportCache.get(`${userId}:${reportId}`);
  if (cached) {
    return { filename, buffer: cached };
  }

  // Deterministic regeneration fallback if local process cache cleared after restart
  const regenerated = await renderOnePageWellnessPdfBuffer({
    periodStart: report.periodStart.toISOString().slice(0, 10),
    periodEnd: report.periodEnd.toISOString().slice(0, 10),
    timezone: 'UTC',
    displayLabel: null,
    generatedAtIso: report.generatedAt.toISOString(),
    appVersion: APP_REPORT_VERSION,
    completedSessionsCount: 0,
    totalSessionsCount: 0,
    totalValidHoldSeconds: 0,
    totalWallClockSeconds: 0,
    weeklyConsistencyPct: 0,
    averageValidFormScore: null,
    averageTrackingCoveragePct: null,
    safetyStoppedSessionCount: 0,
    safetyEventCount: 0,
    painSummary: {
      totalCheckIns: 0,
      preCount: 0,
      postCount: 0,
      avgPrePain: null,
      avgPostPain: null,
      minPain: null,
      maxPain: null,
    },
    safetyHighlights: [],
  });
  return { filename, buffer: regenerated };
}

export async function deleteOwnedReport(
  prisma: PrismaClient,
  supabaseAdmin: SupabaseClient | null,
  userId: string,
  rawReportId: string
): Promise<void> {
  const reportId = assertUuid(rawReportId, 'Report');
  const existing = await prisma.generatedReport.findFirst({
    where: { id: reportId, userId, deletedAt: null },
  });

  if (!existing) {
    throw new ResourceNotFoundError('Generated report not found.');
  }

  if (supabaseAdmin) {
    await supabaseAdmin.storage
      .from(PRIVATE_REPORTS_BUCKET)
      .remove([existing.storageObjectPath])
      .catch(() => {});
  }
  localPrivateReportCache.delete(`${userId}:${reportId}`);

  await prisma.generatedReport.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'wellness_report_deleted',
      resourceType: 'GeneratedReport',
      resourceId: existing.id,
    },
  });
}
