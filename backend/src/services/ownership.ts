import type { PrismaClient } from '@prisma/client';
import type { CreatePainLogInput, PainLogDto, UpdatePainLogInput } from '@yoga/shared';

export class ResourceNotFoundError extends Error {
  readonly status = 404;
  readonly code = 'NOT_FOUND';

  constructor(message = 'Requested resource was not found.') {
    super(message);
  }
}

export function createProfileResolver(prisma: PrismaClient) {
  return async (supabaseAuthId: string): Promise<{ id: string } | null> => {
    const profile = await prisma.userProfile.findFirst({
      where: {
        supabaseAuthId,
        deletedAt: null,
      },
      select: { id: true },
    });

    return profile;
  };
}

export async function getOwnedProfile(prisma: PrismaClient, ownerUserId: string) {
  const profile = await prisma.userProfile.findFirst({
    where: {
      id: ownerUserId,
      deletedAt: null,
    },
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

  return profile;
}

function toPainLogDto(row: {
  id: string;
  userId: string;
  sessionId: string | null;
  timing: 'pre_session' | 'post_session' | 'check_in';
  painRating: number;
  bodyArea: string | null;
  notes: string | null;
  isDemoSeed: boolean;
  loggedAt: Date;
}): PainLogDto {
  return {
    id: row.id,
    userId: row.userId,
    sessionId: row.sessionId,
    timing: row.timing,
    painRating: row.painRating,
    bodyArea: row.bodyArea,
    notes: row.notes,
    isDemoSeed: row.isDemoSeed,
    loggedAt: row.loggedAt.toISOString(),
  };
}

export async function listOwnedPainLogs(
  prisma: PrismaClient,
  ownerUserId: string
): Promise<PainLogDto[]> {
  const rows = await prisma.painLog.findMany({
    where: {
      userId: ownerUserId,
      deletedAt: null,
    },
    orderBy: { loggedAt: 'desc' },
  });

  return rows.map(toPainLogDto);
}

export async function getOwnedPainLogById(
  prisma: PrismaClient,
  ownerUserId: string,
  painLogId: string
): Promise<PainLogDto> {
  const row = await prisma.painLog.findFirst({
    where: {
      id: painLogId,
      userId: ownerUserId,
      deletedAt: null,
    },
  });

  if (!row) {
    throw new ResourceNotFoundError('Pain log not found.');
  }

  return toPainLogDto(row);
}

export async function createOwnedPainLog(
  prisma: PrismaClient,
  ownerUserId: string,
  input: CreatePainLogInput
): Promise<PainLogDto> {
  if (input.sessionId) {
    const ownedSession = await prisma.session.findFirst({
      where: {
        id: input.sessionId,
        userId: ownerUserId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!ownedSession) {
      throw new ResourceNotFoundError('Referenced session not found.');
    }
  }

  const row = await prisma.painLog.create({
    data: {
      userId: ownerUserId,
      sessionId: input.sessionId ?? null,
      timing: input.timing,
      painRating: input.painRating,
      bodyArea: input.bodyArea ?? null,
      notes: input.notes ?? null,
      isDemoSeed: false,
    },
  });

  return toPainLogDto(row);
}

export async function updateOwnedPainLog(
  prisma: PrismaClient,
  ownerUserId: string,
  painLogId: string,
  input: UpdatePainLogInput
): Promise<PainLogDto> {
  const existing = await prisma.painLog.findFirst({
    where: {
      id: painLogId,
      userId: ownerUserId,
      deletedAt: null,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new ResourceNotFoundError('Pain log not found.');
  }

  const updated = await prisma.painLog.update({
    where: { id: existing.id },
    data: {
      ...(input.painRating !== undefined ? { painRating: input.painRating } : {}),
      ...(input.bodyArea !== undefined ? { bodyArea: input.bodyArea } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
  });

  return toPainLogDto(updated);
}

export async function softDeleteOwnedPainLog(
  prisma: PrismaClient,
  ownerUserId: string,
  painLogId: string
): Promise<void> {
  const result = await prisma.painLog.updateMany({
    where: {
      id: painLogId,
      userId: ownerUserId,
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
    },
  });

  if (result.count === 0) {
    throw new ResourceNotFoundError('Pain log not found.');
  }
}

export async function getOwnedReportById(
  prisma: PrismaClient,
  ownerUserId: string,
  reportId: string
) {
  const report = await prisma.generatedReport.findFirst({
    where: {
      id: reportId,
      userId: ownerUserId,
      deletedAt: null,
    },
  });

  if (!report) {
    throw new ResourceNotFoundError('Generated report not found.');
  }

  return report;
}
