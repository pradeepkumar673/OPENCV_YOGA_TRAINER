import type { PrismaClient } from '@prisma/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CONSENT_VERSIONS,
  evaluateSafetyGate,
  type ConsentUpdateInput,
  type IntakeDraftInput,
  type IntakeSubmissionInput,
  type OnboardingInput,
  type SafetyGateEvaluation,
} from '@yoga/shared';

export class SafetyGateBlockedError extends Error {
  readonly status = 403;
  readonly code = 'SAFETY_GATE_BLOCKED';
  readonly details: unknown[];

  constructor(evaluation: SafetyGateEvaluation) {
    super(evaluation.escalationMessageEn);
    this.details = [evaluation];
  }
}

export class ConsentRequiredError extends Error {
  readonly status = 403;
  readonly code = 'CONSENT_REQUIRED';

  constructor(message = 'Explicit data-processing consent is required before continuing.') {
    super(message);
  }
}

export class AccountDeletedError extends Error {
  readonly status = 403;
  readonly code = 'ACCOUNT_DELETED';

  constructor() {
    super('This account has been marked for deletion.');
  }
}

function consentVersionForType(
  type: 'camera' | 'data_processing' | 'clinician_clearance_ack',
  explicitVersion?: string
): string {
  if (explicitVersion) return explicitVersion;
  if (type === 'camera') return CONSENT_VERSIONS.camera;
  if (type === 'data_processing') return CONSENT_VERSIONS.dataProcessing;
  return CONSENT_VERSIONS.clinicianClearanceAck;
}

export async function bootstrapUserProfile(
  prisma: PrismaClient,
  supabaseAuthId: string,
  displayName = 'Sanctuary Member'
) {
  const existing = await prisma.userProfile.findFirst({
    where: { supabaseAuthId },
  });

  if (existing?.deletedAt) {
    throw new AccountDeletedError();
  }

  if (existing) {
    return existing;
  }

  return prisma.userProfile.create({
    data: {
      supabaseAuthId,
      displayName: displayName.slice(0, 100),
    },
  });
}

export async function getOnboardingAndConsents(prisma: PrismaClient, userId: string) {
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
      updatedAt: true,
    },
  });

  const consents = await prisma.consentRecord.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  });

  return { profile, consents };
}

export async function saveOnboardingAndConsents(
  prisma: PrismaClient,
  supabaseAuthId: string,
  input: OnboardingInput
) {
  const existing = await prisma.userProfile.findFirst({
    where: { supabaseAuthId },
  });

  if (existing?.deletedAt) {
    throw new AccountDeletedError();
  }

  const profile = existing
    ? await prisma.userProfile.update({
        where: { id: existing.id },
        data: {
          displayName: input.displayName,
          ageRange: input.ageRange,
          preferredLanguage: input.preferredLanguage,
          units: input.units,
          reducedMotion: input.reducedMotion,
          highContrast: input.highContrast,
        },
      })
    : await prisma.userProfile.create({
        data: {
          supabaseAuthId,
          displayName: input.displayName,
          ageRange: input.ageRange,
          preferredLanguage: input.preferredLanguage,
          units: input.units,
          reducedMotion: input.reducedMotion,
          highContrast: input.highContrast,
        },
      });

  const now = new Date();
  await prisma.consentRecord.upsert({
    where: {
      userId_consentType_consentVersion: {
        userId: profile.id,
        consentType: 'camera',
        consentVersion: CONSENT_VERSIONS.camera,
      },
    },
    update: {
      granted: input.cameraConsentGranted,
      grantedAt: input.cameraConsentGranted ? now : null,
      revokedAt: input.cameraConsentGranted ? null : now,
    },
    create: {
      userId: profile.id,
      consentType: 'camera',
      consentVersion: CONSENT_VERSIONS.camera,
      granted: input.cameraConsentGranted,
      grantedAt: input.cameraConsentGranted ? now : null,
      revokedAt: input.cameraConsentGranted ? null : now,
    },
  });

  await prisma.consentRecord.upsert({
    where: {
      userId_consentType_consentVersion: {
        userId: profile.id,
        consentType: 'data_processing',
        consentVersion: CONSENT_VERSIONS.dataProcessing,
      },
    },
    update: {
      granted: input.dataProcessingConsentGranted,
      grantedAt: input.dataProcessingConsentGranted ? now : null,
      revokedAt: input.dataProcessingConsentGranted ? null : now,
    },
    create: {
      userId: profile.id,
      consentType: 'data_processing',
      consentVersion: CONSENT_VERSIONS.dataProcessing,
      granted: input.dataProcessingConsentGranted,
      grantedAt: input.dataProcessingConsentGranted ? now : null,
      revokedAt: input.dataProcessingConsentGranted ? null : now,
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId: profile.id,
      actorRole: 'user',
      action: 'onboarding_updated',
      resourceType: 'UserProfile',
      resourceId: profile.id,
      metadata: {
        cameraConsentGranted: input.cameraConsentGranted,
        dataProcessingConsentGranted: input.dataProcessingConsentGranted,
      },
    },
  });

  return getOnboardingAndConsents(prisma, profile.id);
}

export async function updateConsentRecord(
  prisma: PrismaClient,
  userId: string,
  input: ConsentUpdateInput
) {
  const version = consentVersionForType(input.consentType, input.consentVersion);
  const now = new Date();

  const record = await prisma.consentRecord.upsert({
    where: {
      userId_consentType_consentVersion: {
        userId,
        consentType: input.consentType,
        consentVersion: version,
      },
    },
    update: {
      granted: input.granted,
      grantedAt: input.granted ? now : null,
      revokedAt: input.granted ? null : now,
    },
    create: {
      userId,
      consentType: input.consentType,
      consentVersion: version,
      granted: input.granted,
      grantedAt: input.granted ? now : null,
      revokedAt: input.granted ? null : now,
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: input.granted ? 'consent_granted' : 'consent_revoked',
      resourceType: 'ConsentRecord',
      resourceId: record.id,
      metadata: { consentType: input.consentType, consentVersion: version },
    },
  });

  return record;
}

export async function requestAccountDeletion(
  prisma: PrismaClient,
  userId: string,
  supabaseAuthId: string,
  supabaseAdmin: SupabaseClient | null
) {
  const now = new Date();

  await prisma.userProfile.updateMany({
    where: { id: userId, deletedAt: null },
    data: {
      deletedAt: now,
      retentionExpiresAt: now,
      displayName: 'Deleted Account',
      primaryGoal: null,
    },
  });

  await prisma.healthIntake.updateMany({
    where: { userId, deletedAt: null },
    data: { deletedAt: now },
  });

  await prisma.painLog.updateMany({
    where: { userId, deletedAt: null },
    data: { deletedAt: now },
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

export async function getCurrentIntake(prisma: PrismaClient, userId: string) {
  const intake = await prisma.healthIntake.findFirst({
    where: { userId, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
  });

  if (!intake) {
    return {
      intake: null,
      safetyGate: null,
    };
  }

  const safetyGate = evaluateSafetyGate({
    selectedConditions: Array.isArray(intake.selectedConditions)
      ? (intake.selectedConditions as IntakeDraftInput['selectedConditions'])
      : [],
    currentPainRating: intake.currentPainRating,
    isPregnant: intake.isPregnant,
    isPostSurgery: intake.isPostSurgery,
    clinicianClearanceConfirmed: intake.clinicianClearanceConfirmed,
    redFlags: Array.isArray(intake.redFlags)
      ? (intake.redFlags as IntakeDraftInput['redFlags'])
      : [],
  });

  return { intake, safetyGate };
}

async function assertDataProcessingConsent(prisma: PrismaClient, userId: string): Promise<void> {
  const consent = await prisma.consentRecord.findFirst({
    where: {
      userId,
      consentType: 'data_processing',
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (!consent || !consent.granted || consent.revokedAt !== null) {
    throw new ConsentRequiredError(
      'Active data-processing consent is required to save intake health details.'
    );
  }
}

export async function saveIntakeDraft(
  prisma: PrismaClient,
  userId: string,
  input: IntakeDraftInput
) {
  await assertDataProcessingConsent(prisma, userId);

  const evaluation = evaluateSafetyGate(input);
  const existingDraft = await prisma.healthIntake.findFirst({
    where: { userId, status: 'draft', deletedAt: null },
    orderBy: { updatedAt: 'desc' },
  });

  const payload = {
    primaryGoal: input.primaryGoal,
    selectedConditions: input.selectedConditions,
    currentPainRating: input.currentPainRating,
    movementLimitations: input.movementLimitations,
    isPregnant: input.isPregnant,
    isPostSurgery: input.isPostSurgery,
    clinicianClearanceConfirmed: input.clinicianClearanceConfirmed,
    limitationNote: input.limitationNote ?? null,
    redFlags: input.redFlags,
    nonMedicalClearanceAcknowledged: input.nonMedicalClearanceAcknowledged,
    safetyGateStatus: evaluation.gateStatus,
    safetyGateReasons: evaluation.reasons,
  };

  const intake = existingDraft
    ? await prisma.healthIntake.update({
        where: { id: existingDraft.id },
        data: payload,
      })
    : await prisma.healthIntake.create({
        data: {
          userId,
          status: 'draft',
          ...payload,
        },
      });

  return { intake, safetyGate: evaluation };
}

export async function submitIntake(
  prisma: PrismaClient,
  userId: string,
  input: IntakeSubmissionInput
) {
  await assertDataProcessingConsent(prisma, userId);

  const evaluation = evaluateSafetyGate(input);
  const now = new Date();

  const intake = await prisma.healthIntake.create({
    data: {
      userId,
      status: 'submitted',
      primaryGoal: input.primaryGoal,
      selectedConditions: input.selectedConditions,
      currentPainRating: input.currentPainRating,
      movementLimitations: input.movementLimitations,
      isPregnant: input.isPregnant,
      isPostSurgery: input.isPostSurgery,
      clinicianClearanceConfirmed: input.clinicianClearanceConfirmed,
      limitationNote: input.limitationNote ?? null,
      redFlags: input.redFlags,
      nonMedicalClearanceAcknowledged: true,
      safetyGateStatus: evaluation.gateStatus,
      safetyGateReasons: evaluation.reasons,
      submittedAt: now,
    },
  });

  await prisma.userProfile.update({
    where: { id: userId },
    data: { primaryGoal: input.primaryGoal },
  });

  // Sync condition selections for matching catalog rows
  const conditions = await prisma.healthCondition.findMany({
    where: { slug: { in: input.selectedConditions } },
    select: { id: true, slug: true },
  });

  await prisma.userConditionSelection.updateMany({
    where: { userId, isActive: true },
    data: { isActive: false },
  });

  for (const cond of conditions) {
    await prisma.userConditionSelection.upsert({
      where: { userId_conditionId: { userId, conditionId: cond.id } },
      update: {
        isActive: true,
        deletedAt: null,
        clinicianClearanceConfirmed: input.clinicianClearanceConfirmed,
        clearanceConfirmedAt: input.clinicianClearanceConfirmed ? now : null,
      },
      create: {
        userId,
        conditionId: cond.id,
        isActive: true,
        clinicianClearanceConfirmed: input.clinicianClearanceConfirmed,
        clearanceConfirmedAt: input.clinicianClearanceConfirmed ? now : null,
      },
    });
  }

  for (const rf of input.redFlags) {
    await prisma.redFlagResponse.create({
      data: {
        userId,
        flagCode: rf.flagCode,
        promptKey: rf.flagCode,
        responsePositive: rf.positive,
        blockedSessionPlanning: rf.positive,
        assessedAt: now,
      },
    });
  }

  await prisma.painLog.create({
    data: {
      userId,
      timing: 'check_in',
      painRating: input.currentPainRating,
      bodyArea: null,
      notes: null,
      isDemoSeed: false,
      loggedAt: now,
    },
  });

  if (evaluation.requiresClinicianClearance) {
    await prisma.consentRecord.upsert({
      where: {
        userId_consentType_consentVersion: {
          userId,
          consentType: 'clinician_clearance_ack',
          consentVersion: CONSENT_VERSIONS.clinicianClearanceAck,
        },
      },
      update: {
        granted: input.clinicianClearanceConfirmed,
        grantedAt: input.clinicianClearanceConfirmed ? now : null,
        revokedAt: input.clinicianClearanceConfirmed ? null : now,
      },
      create: {
        userId,
        consentType: 'clinician_clearance_ack',
        consentVersion: CONSENT_VERSIONS.clinicianClearanceAck,
        granted: input.clinicianClearanceConfirmed,
        grantedAt: input.clinicianClearanceConfirmed ? now : null,
        revokedAt: input.clinicianClearanceConfirmed ? null : now,
      },
    });
  }

  if (!evaluation.eligibleForPlanning) {
    await prisma.safetyEvent.create({
      data: {
        userId,
        eventType:
          evaluation.gateStatus === 'blocked_red_flag'
            ? 'red_flag_block'
            : 'clinician_clearance_block',
        severity: evaluation.gateStatus === 'blocked_red_flag' ? 'hard_stop' : 'caution',
        details: `Intake safety gate status: ${evaluation.gateStatus}`,
        occurredAt: now,
      },
    });
  }

  await prisma.auditEvent.create({
    data: {
      userId,
      actorRole: 'user',
      action: 'intake_submitted',
      resourceType: 'HealthIntake',
      resourceId: intake.id,
      metadata: {
        safetyGateStatus: evaluation.gateStatus,
        eligibleForPlanning: evaluation.eligibleForPlanning,
      },
    },
  });

  return { intake, safetyGate: evaluation };
}

export async function assertSafetyGateEligible(
  prisma: PrismaClient,
  userId: string
): Promise<SafetyGateEvaluation> {
  await assertDataProcessingConsent(prisma, userId);

  const submitted = await prisma.healthIntake.findFirst({
    where: { userId, status: 'submitted', deletedAt: null },
    orderBy: { submittedAt: 'desc' },
  });

  if (!submitted) {
    const blocked = evaluateSafetyGate({
      selectedConditions: [],
      currentPainRating: 0,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: [],
    });
    throw new SafetyGateBlockedError({
      ...blocked,
      eligibleForPlanning: false,
      gateStatus: 'blocked_clinician_clearance',
      reasons: [
        'Completed health intake and red-flag screening is required before session planning.',
      ],
      escalationMessageEn:
        'Please complete the health intake and red-flag safety screening before generating a session plan.',
      escalationMessageTa:
        'அமர்வு திட்டமிடுவதற்கு முன் உடல் நல மதிப்பீடு மற்றும் பாதுகாப்பு சோதனையை முடிக்கவும்.',
    });
  }

  const evaluation = evaluateSafetyGate({
    selectedConditions: Array.isArray(submitted.selectedConditions)
      ? (submitted.selectedConditions as IntakeDraftInput['selectedConditions'])
      : [],
    currentPainRating: submitted.currentPainRating,
    isPregnant: submitted.isPregnant,
    isPostSurgery: submitted.isPostSurgery,
    clinicianClearanceConfirmed: submitted.clinicianClearanceConfirmed,
    redFlags: Array.isArray(submitted.redFlags)
      ? (submitted.redFlags as IntakeDraftInput['redFlags'])
      : [],
  });

  if (!evaluation.eligibleForPlanning) {
    throw new SafetyGateBlockedError(evaluation);
  }

  return evaluation;
}
