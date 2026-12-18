import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { APP_REPORT_VERSION } from '@yoga/shared';
import { PRIVATE_REPORTS_BUCKET } from '../lib/supabase.js';
import { ResourceNotFoundError } from './ownership.js';

export async function getOwnedPrivacySummary(prisma: PrismaClient, userId: string) {
  const [profile, consents, sessionsCount, painLogsCount, reportsCount] = await Promise.all([
    prisma.userProfile.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        displayName: true,
        preferredLanguage: true,
        reducedMotion: true,
        highContrast: true,
        createdAt: true,
        retentionExpiresAt: true,
      },
    }),
    prisma.consentRecord.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    }),
    typeof prisma.session?.count === 'function'
      ? prisma.session.count({ where: { userId, deletedAt: null } })
      : prisma.session.findMany({ where: { userId, deletedAt: null } }).then((r) => r.length),
    typeof prisma.painLog?.count === 'function'
      ? prisma.painLog.count({ where: { userId, deletedAt: null } })
      : prisma.painLog.findMany({ where: { userId, deletedAt: null } }).then((r) => r.length),
    typeof prisma.generatedReport?.count === 'function'
      ? prisma.generatedReport.count({ where: { userId, deletedAt: null } })
      : prisma.generatedReport
          .findMany({ where: { userId, deletedAt: null } })
          .then((r) => r.length),
  ]);

  if (!profile) {
    throw new ResourceNotFoundError('Profile not found.');
  }

  return {
    profile,
    consents,
    counts: {
      sessions: sessionsCount,
      painLogs: painLogsCount,
      reports: reportsCount,
    },
    retentionPolicy: {
      rawCameraVideo: 'Never stored or uploaded — processed strictly in browser memory.',
      defaultRetentionSummary:
        'Account records remain available while your account is active and are soft-deleted immediately on account deletion.',
      privateReportSignedUrlExpirySeconds: 120,
    },
  };
}

export async function exportOwnedUserData(prisma: PrismaClient, userId: string) {
  const profile = await prisma.userProfile.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      displayName: true,
      ageRange: true,
      preferredLanguage: true,
      units: true,
      reducedMotion: true,
      highContrast: true,
      primaryGoal: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!profile) {
    throw new ResourceNotFoundError('Profile not found.');
  }

  const [
    consents,
    healthIntakes,
    sessionPlans,
    sessions,
    painLogs,
    progressState,
    reportsMetadata,
  ] = await Promise.all([
    prisma.consentRecord.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } }),
    prisma.healthIntake.findMany({
      where: { userId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
    }),
    typeof prisma.sessionPlan?.findMany === 'function'
      ? prisma.sessionPlan.findMany({
          where: { userId, deletedAt: null },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
    prisma.session.findMany({
      where: { userId, deletedAt: null },
      orderBy: { startedAt: 'desc' },
      include: {
        sessionPoses: { orderBy: { sequenceOrder: 'asc' } },
        safetyEvents: { where: { deletedAt: null }, orderBy: { occurredAt: 'desc' } },
      },
    }),
    prisma.painLog.findMany({ where: { userId, deletedAt: null }, orderBy: { loggedAt: 'desc' } }),
    typeof prisma.progressState?.findUnique === 'function'
      ? prisma.progressState.findUnique({ where: { userId } })
      : Promise.resolve(null),
    typeof prisma.generatedReport?.findMany === 'function'
      ? prisma.generatedReport.findMany({
          where: { userId, deletedAt: null },
          orderBy: { generatedAt: 'desc' },
        })
      : Promise.resolve([]),
  ]);

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'privacy_data_exported',
      resourceType: 'UserProfile',
      resourceId: userId,
    },
  });

  return {
    exportedAt: new Date().toISOString(),
    appVersion: APP_REPORT_VERSION,
    nonDiagnosticNotice:
      'Personal wellness data export. Raw camera frames are never recorded or included.',
    profile,
    consents,
    healthIntakes,
    sessionPlans,
    sessions,
    painLogs,
    progressState,
    reportsMetadata,
  };
}

export async function deleteOwnedAccountAndData(
  prisma: PrismaClient,
  userId: string,
  supabaseAuthId: string,
  supabaseAdmin: SupabaseClient | null
): Promise<void> {
  const now = new Date();

  const reports =
    typeof prisma.generatedReport?.findMany === 'function'
      ? await prisma.generatedReport.findMany({
          where: { userId, deletedAt: null },
          select: { id: true, storageObjectPath: true },
        })
      : [];

  if (supabaseAdmin && reports.length > 0) {
    const paths = reports.map((r) => r.storageObjectPath).filter(Boolean);
    if (paths.length > 0) {
      await supabaseAdmin.storage
        .from(PRIVATE_REPORTS_BUCKET)
        .remove(paths)
        .catch(() => {});
    }
  }

  if (typeof prisma.generatedReport?.updateMany === 'function') {
    await prisma.generatedReport.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now },
    });
  }

  if (typeof prisma.sessionPlan?.updateMany === 'function') {
    await prisma.sessionPlan.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now },
    });
  }

  if (typeof prisma.safetyEvent?.updateMany === 'function') {
    await prisma.safetyEvent.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now },
    });
  }

  if (typeof prisma.session?.updateMany === 'function') {
    await prisma.session.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now },
    });
  }

  await prisma.painLog.updateMany({
    where: { userId, deletedAt: null },
    data: { deletedAt: now },
  });

  await prisma.healthIntake.updateMany({
    where: { userId, deletedAt: null },
    data: { deletedAt: now },
  });

  await prisma.userProfile.updateMany({
    where: { id: userId, deletedAt: null },
    data: {
      deletedAt: now,
      retentionExpiresAt: now,
      displayName: 'Deleted Account',
      primaryGoal: null,
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId: null,
      actorRole: 'user',
      action: 'account_deletion_requested',
      resourceType: 'UserProfile',
      resourceId: userId,
    },
  });

  if (supabaseAdmin?.auth?.admin) {
    await supabaseAdmin.auth.admin.deleteUser(supabaseAuthId).catch(() => {});
  }
}
