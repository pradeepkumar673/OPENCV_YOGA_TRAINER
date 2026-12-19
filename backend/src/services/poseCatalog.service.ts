import type {
  CameraView,
  ConditionSuitability,
  DifficultyTier,
  MuscleInvolvementRole,
  PoseCategory,
  PrismaClient,
  ReviewStatus,
} from '@prisma/client';
import {
  CreatePoseAdminInputSchema,
  HealthConditionDtoSchema,
  PoseDtoSchema,
  STARTER_CONDITIONS,
  STARTER_POSE_CATALOG,
  type HealthConditionDto,
  type PoseCategory as SharedPoseCategory,
  type DifficultyTier as SharedDifficultyTier,
  type PoseDto,
  type PoseVariantDto,
} from '@yoga/shared';

export class PoseNotFoundError extends Error {
  readonly status = 404;
  readonly code = 'POSE_NOT_FOUND';

  constructor(slug: string) {
    super(`Pose "${slug}" was not found.`);
  }
}

export class ValidationError extends Error {
  readonly status = 400;
  readonly code = 'VALIDATION_ERROR';
  readonly details: unknown[];

  constructor(message: string, details: unknown[] = []) {
    super(message);
    this.details = details;
  }
}

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback;
  const items = value.filter((item): item is string => typeof item === 'string' && item.length > 0);
  return items.length > 0 ? items : fallback;
}

function asTargetAngleOverride(value: unknown): PoseVariantDto['targetAngleOverrides'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.jointName === 'string' &&
    typeof record.minAngleDeg === 'number' &&
    typeof record.maxAngleDeg === 'number'
  ) {
    return {
      jointName: record.jointName,
      minAngleDeg: record.minAngleDeg,
      maxAngleDeg: record.maxAngleDeg,
    };
  }
  return null;
}

interface DbPoseRow {
  id: string;
  slug: string;
  sanskritName: string;
  commonNameEn: string;
  commonNameTa: string;
  category: PoseCategory;
  difficulty: DifficultyTier;
  defaultDurationSeconds: number;
  requiredCameraView: CameraView;
  requiredLandmarks: unknown;
  instructionsEn: string;
  instructionsTa: string;
  breathingCueEn: string;
  breathingCueTa: string;
  formChecks: unknown;
  stopConditions: unknown;
  avoidTags: unknown;
  transitionCueEn: string | null;
  transitionCueTa: string | null;
  provenanceSource: string;
  provenanceStatus: ReviewStatus;
  referenceImageUrl?: string | null;
  isDemoSeed: boolean;
  muscles: Array<{
    muscleRegionId: string;
    muscleNameEn: string;
    muscleNameTa: string;
    involvementRole: MuscleInvolvementRole;
  }>;
  defaultConstraints: Array<{
    jointName: string;
    landmarkTriplet: unknown;
    minAngleDeg: number;
    maxAngleDeg: number;
    amberToleranceDeg: number;
    minVisibility: number;
    cueEn: string;
    cueTa: string;
    provenanceSource: string;
    reviewStatus: ReviewStatus;
  }>;
  variants: Array<{
    id: string;
    slug: string;
    titleEn: string;
    titleTa: string;
    easierLevel: number;
    substitutionRationale: string;
    instructionsEn: string;
    instructionsTa: string;
    resolvesAvoidTags: unknown;
    targetAngleOverrides: unknown;
    isDemoSeed: boolean;
  }>;
  contraindications: Array<{
    suitability: ConditionSuitability;
    avoidTag: string | null;
    rationale: string;
    condition: { slug: string };
    safetyRule: { reviewStatus: ReviewStatus };
  }>;
}

export function mapDbPoseToDto(row: DbPoseRow): PoseDto {
  return PoseDtoSchema.parse({
    id: row.id,
    slug: row.slug,
    sanskritName: row.sanskritName,
    commonNameEn: row.commonNameEn,
    commonNameTa: row.commonNameTa,
    category: row.category,
    difficulty: row.difficulty,
    defaultDurationSeconds: row.defaultDurationSeconds,
    requiredCameraView: row.requiredCameraView,
    requiredLandmarks: asStringArray(row.requiredLandmarks, [
      'left_shoulder',
      'right_shoulder',
      'left_hip',
    ]),
    instructionsEn: row.instructionsEn,
    instructionsTa: row.instructionsTa,
    breathingCueEn: row.breathingCueEn,
    breathingCueTa: row.breathingCueTa,
    formChecks: asStringArray(row.formChecks, ['Maintain calm, steady alignment without strain']),
    stopConditions: asStringArray(row.stopConditions, [
      'Stop immediately if you feel sharp pain, numbness, dizziness, or breathlessness.',
    ]),
    avoidTags: asStringArray(row.avoidTags, []),
    transitionCueEn: row.transitionCueEn ?? 'Move gently and breathe evenly into the next pose.',
    transitionCueTa: row.transitionCueTa ?? 'அடுத்த நிலைக்கு மெதுவாகவும் சீரான மூச்சுடனும் செல்லவும்.',
    muscles: row.muscles.map((m) => ({
      muscleRegionId: m.muscleRegionId,
      muscleNameEn: m.muscleNameEn,
      muscleNameTa: m.muscleNameTa,
      involvementRole: m.involvementRole,
    })),
    defaultConstraints: row.defaultConstraints.map((c) => ({
      jointName: c.jointName,
      landmarkTriplet: asStringArray(c.landmarkTriplet, ['left_shoulder', 'left_hip', 'left_knee']),
      minAngleDeg: c.minAngleDeg,
      maxAngleDeg: c.maxAngleDeg,
      amberToleranceDeg: c.amberToleranceDeg,
      minVisibility: c.minVisibility,
      cueEn: c.cueEn,
      cueTa: c.cueTa,
      provenanceSource: c.provenanceSource,
      reviewStatus: c.reviewStatus,
    })),
    variants: row.variants.map((v) => ({
      id: v.id,
      slug: v.slug,
      titleEn: v.titleEn,
      titleTa: v.titleTa,
      easierLevel: v.easierLevel,
      substitutionRationale: v.substitutionRationale,
      instructionsEn: v.instructionsEn,
      instructionsTa: v.instructionsTa,
      resolvesAvoidTags: asStringArray(v.resolvesAvoidTags, []),
      targetAngleOverrides: asTargetAngleOverride(v.targetAngleOverrides),
      isDemoSeed: v.isDemoSeed,
    })),
    conditionRules: row.contraindications.map((c) => ({
      conditionSlug: c.condition.slug,
      suitability: c.suitability,
      avoidTag: c.avoidTag,
      rationale: c.rationale,
      reviewStatus: c.safetyRule.reviewStatus,
    })),
    provenanceSource: row.provenanceSource,
    provenanceStatus: row.provenanceStatus,
    referenceImageUrl: row.referenceImageUrl ?? `/images/poses/${row.slug}.jpg`,
    isDemoSeed: row.isDemoSeed,
  });
}

const POSE_INCLUDE = {
  muscles: true,
  defaultConstraints: true,
  variants: {
    where: { isEnabled: true },
    orderBy: { easierLevel: 'asc' as const },
  },
  contraindications: {
    include: {
      condition: { select: { slug: true } },
      safetyRule: { select: { reviewStatus: true } },
    },
  },
};

export async function loadPoseCatalog(prisma: PrismaClient | null): Promise<PoseDto[]> {
  if (!prisma) {
    return [...STARTER_POSE_CATALOG];
  }

  const rows = await prisma.pose.findMany({
    where: { isEnabled: true },
    include: POSE_INCLUDE,
    orderBy: { slug: 'asc' },
  });

  return rows.map((row) => mapDbPoseToDto(row as unknown as DbPoseRow));
}

export interface PoseListFilter {
  q?: string;
  category?: SharedPoseCategory;
  difficulty?: SharedDifficultyTier;
  condition?: string;
}

export async function listPoses(
  prisma: PrismaClient | null,
  filters: PoseListFilter = {}
): Promise<PoseDto[]> {
  const catalog = await loadPoseCatalog(prisma);
  const query = filters.q?.trim().toLowerCase();

  return catalog.filter((pose) => {
    if (filters.category && pose.category !== filters.category) return false;
    if (filters.difficulty && pose.difficulty !== filters.difficulty) return false;

    if (filters.condition) {
      const rule = pose.conditionRules.find((r) => r.conditionSlug === filters.condition);
      if (rule?.suitability === 'avoid') return false;
    }

    if (query) {
      const haystack = [
        pose.slug,
        pose.sanskritName,
        pose.commonNameEn,
        pose.commonNameTa,
        ...pose.muscles.map((m) => `${m.muscleNameEn} ${m.muscleNameTa}`),
        ...pose.variants.map((v) => `${v.titleEn} ${v.titleTa}`),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export async function getPoseBySlug(prisma: PrismaClient | null, slug: string): Promise<PoseDto> {
  if (!prisma) {
    const found = STARTER_POSE_CATALOG.find((p) => p.slug === slug);
    if (!found) throw new PoseNotFoundError(slug);
    return found;
  }

  const row = await prisma.pose.findFirst({
    where: { slug, isEnabled: true },
    include: POSE_INCLUDE,
  });

  if (!row) {
    throw new PoseNotFoundError(slug);
  }

  return mapDbPoseToDto(row as unknown as DbPoseRow);
}

export async function getPoseVariantsBySlug(prisma: PrismaClient | null, slug: string) {
  const pose = await getPoseBySlug(prisma, slug);
  return {
    poseSlug: pose.slug,
    commonNameEn: pose.commonNameEn,
    commonNameTa: pose.commonNameTa,
    variants: pose.variants,
  };
}

export async function listHealthConditions(
  prisma: PrismaClient | null
): Promise<HealthConditionDto[]> {
  if (!prisma) {
    return [...STARTER_CONDITIONS];
  }

  const rows = await prisma.healthCondition.findMany({
    where: { isActive: true },
    orderBy: { slug: 'asc' },
  });

  return rows.map((row) =>
    HealthConditionDtoSchema.parse({
      slug: row.slug,
      nameEn: row.nameEn,
      nameTa: row.nameTa,
      category: row.category,
      requiresClinicianClearance: row.requiresClinicianClearance,
      descriptionEn: row.descriptionEn,
      descriptionTa: row.descriptionTa,
      isDemoSeed: row.isDemoSeed,
    })
  );
}

export async function upsertAdminPose(
  prisma: PrismaClient,
  actorUserId: string,
  rawInput: unknown
): Promise<PoseDto> {
  const parsedResult = CreatePoseAdminInputSchema.safeParse(rawInput);
  if (!parsedResult.success) {
    throw new ValidationError('Invalid pose payload.', parsedResult.error.issues);
  }

  const input = parsedResult.data;

  const savedPose = await prisma.pose.upsert({
    where: { slug: input.slug },
    update: {
      sanskritName: input.sanskritName,
      commonNameEn: input.commonNameEn,
      commonNameTa: input.commonNameTa,
      category: input.category as PoseCategory,
      difficulty: input.difficulty as DifficultyTier,
      defaultDurationSeconds: input.defaultDurationSeconds,
      requiredCameraView: input.requiredCameraView as CameraView,
      requiredLandmarks: input.requiredLandmarks,
      instructionsEn: input.instructionsEn,
      instructionsTa: input.instructionsTa,
      breathingCueEn: input.breathingCueEn,
      breathingCueTa: input.breathingCueTa,
      formChecks: input.formChecks,
      stopConditions: input.stopConditions,
      avoidTags: input.avoidTags,
      transitionCueEn: input.transitionCueEn,
      transitionCueTa: input.transitionCueTa,
      provenanceSource: input.provenanceSource,
      provenanceStatus: input.provenanceStatus as ReviewStatus,
      isDemoSeed: input.isDemoSeed,
      isEnabled: true,
    },
    create: {
      ...(input.id ? { id: input.id } : {}),
      slug: input.slug,
      sanskritName: input.sanskritName,
      commonNameEn: input.commonNameEn,
      commonNameTa: input.commonNameTa,
      category: input.category as PoseCategory,
      difficulty: input.difficulty as DifficultyTier,
      defaultDurationSeconds: input.defaultDurationSeconds,
      requiredCameraView: input.requiredCameraView as CameraView,
      requiredLandmarks: input.requiredLandmarks,
      instructionsEn: input.instructionsEn,
      instructionsTa: input.instructionsTa,
      breathingCueEn: input.breathingCueEn,
      breathingCueTa: input.breathingCueTa,
      formChecks: input.formChecks,
      stopConditions: input.stopConditions,
      avoidTags: input.avoidTags,
      transitionCueEn: input.transitionCueEn,
      transitionCueTa: input.transitionCueTa,
      provenanceSource: input.provenanceSource,
      provenanceStatus: input.provenanceStatus as ReviewStatus,
      isDemoSeed: input.isDemoSeed,
      isEnabled: true,
    },
  });

  for (const muscle of input.muscles) {
    await prisma.poseMuscle.upsert({
      where: {
        poseId_muscleRegionId: { poseId: savedPose.id, muscleRegionId: muscle.muscleRegionId },
      },
      update: {
        muscleNameEn: muscle.muscleNameEn,
        muscleNameTa: muscle.muscleNameTa,
        involvementRole: muscle.involvementRole as MuscleInvolvementRole,
      },
      create: {
        poseId: savedPose.id,
        muscleRegionId: muscle.muscleRegionId,
        muscleNameEn: muscle.muscleNameEn,
        muscleNameTa: muscle.muscleNameTa,
        involvementRole: muscle.involvementRole as MuscleInvolvementRole,
      },
    });
  }

  for (const constraint of input.defaultConstraints) {
    await prisma.defaultPoseConstraint.upsert({
      where: { poseId_jointName: { poseId: savedPose.id, jointName: constraint.jointName } },
      update: {
        landmarkTriplet: constraint.landmarkTriplet,
        minAngleDeg: constraint.minAngleDeg,
        maxAngleDeg: constraint.maxAngleDeg,
        amberToleranceDeg: constraint.amberToleranceDeg,
        minVisibility: constraint.minVisibility,
        cueEn: constraint.cueEn,
        cueTa: constraint.cueTa,
        provenanceSource: constraint.provenanceSource,
        reviewStatus: constraint.reviewStatus as ReviewStatus,
      },
      create: {
        poseId: savedPose.id,
        jointName: constraint.jointName,
        landmarkTriplet: constraint.landmarkTriplet,
        minAngleDeg: constraint.minAngleDeg,
        maxAngleDeg: constraint.maxAngleDeg,
        amberToleranceDeg: constraint.amberToleranceDeg,
        minVisibility: constraint.minVisibility,
        cueEn: constraint.cueEn,
        cueTa: constraint.cueTa,
        provenanceSource: constraint.provenanceSource,
        reviewStatus: constraint.reviewStatus as ReviewStatus,
      },
    });
  }

  for (const variant of input.variants) {
    await prisma.poseVariant.upsert({
      where: { parentPoseId_slug: { parentPoseId: savedPose.id, slug: variant.slug } },
      update: {
        titleEn: variant.titleEn,
        titleTa: variant.titleTa,
        easierLevel: variant.easierLevel,
        substitutionRationale: variant.substitutionRationale,
        instructionsEn: variant.instructionsEn,
        instructionsTa: variant.instructionsTa,
        resolvesAvoidTags: variant.resolvesAvoidTags,
        targetAngleOverrides: variant.targetAngleOverrides ?? undefined,
        isDemoSeed: variant.isDemoSeed,
        isEnabled: true,
      },
      create: {
        id: variant.id,
        parentPoseId: savedPose.id,
        slug: variant.slug,
        titleEn: variant.titleEn,
        titleTa: variant.titleTa,
        easierLevel: variant.easierLevel,
        substitutionRationale: variant.substitutionRationale,
        instructionsEn: variant.instructionsEn,
        instructionsTa: variant.instructionsTa,
        resolvesAvoidTags: variant.resolvesAvoidTags,
        targetAngleOverrides: variant.targetAngleOverrides ?? undefined,
        isDemoSeed: variant.isDemoSeed,
        isEnabled: true,
      },
    });
  }

  await prisma.auditEvent.create({
    data: {
      userId: actorUserId,
      actorRole: 'admin_reviewer',
      action: 'admin_pose_upserted',
      resourceType: 'Pose',
      resourceId: savedPose.id,
      metadata: {
        slug: savedPose.slug,
        provenanceStatus: input.provenanceStatus,
      },
    },
  });

  return getPoseBySlug(prisma, savedPose.slug);
}
