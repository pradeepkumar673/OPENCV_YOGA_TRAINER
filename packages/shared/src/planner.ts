import { z } from 'zod';
import {
  ConditionSlugSchema,
  MovementLimitationSchema,
  PrimaryGoalSchema,
  SafetyGateEvaluationSchema,
  type SafetyGateEvaluation,
} from './intake.js';
import type { PoseDto, PoseVariantDto } from './poses.js';

export const PLANNER_VERSION = '1.0.0';
export const MIN_PLAN_DURATION_SECONDS = 15 * 60; // 900s (15 min)
export const MAX_PLAN_DURATION_SECONDS = 20 * 60; // 1200s (20 min)
export const REST_TRANSITION_SECONDS = 15;

export const PlanItemOverrideSchema = z.object({
  poseSlug: z.string().min(1),
  replacementPoseSlug: z.string().min(1).optional(),
  variantSlug: z.string().min(1).nullable().optional(),
});

export const PlanPreviewRequestSchema = z.object({
  targetMinutes: z.number().int().min(15).max(20).default(17),
  difficultyPreference: z.enum(['gentle', 'moderate', 'restorative']).optional(),
  overrides: z.array(PlanItemOverrideSchema).default([]),
  progressionLockedBySafety: z.boolean().optional(),
});

export const PlanCreateRequestSchema = PlanPreviewRequestSchema.extend({
  title: z.string().trim().min(2).max(160).optional(),
});

export const PlanPhaseSchema = z.enum(['warmup', 'main', 'cooldown']);

export const PlannedPoseItemSchema = z.object({
  sequenceOrder: z.number().int().min(1),
  phase: PlanPhaseSchema,
  poseId: z.string().min(1),
  poseSlug: z.string().min(1),
  sanskritName: z.string().min(1),
  commonNameEn: z.string().min(1),
  commonNameTa: z.string().min(1),
  difficulty: z.enum(['gentle', 'moderate', 'restorative']),
  plannedSeconds: z.number().int().min(30),
  restAfterSeconds: z.number().int().min(0),
  selectedVariant: z
    .object({
      id: z.string().min(1),
      slug: z.string().min(1),
      titleEn: z.string().min(1),
      titleTa: z.string().min(1),
      substitutionRationale: z.string().min(1),
    })
    .nullable(),
  selectionExplanation: z.string().min(1),
  availableVariants: z.array(
    z.object({
      id: z.string().min(1),
      slug: z.string().min(1),
      titleEn: z.string().min(1),
      titleTa: z.string().min(1),
      substitutionRationale: z.string().min(1),
    })
  ),
});

export const ExcludedPoseSummarySchema = z.object({
  poseSlug: z.string().min(1),
  commonNameEn: z.string().min(1),
  reason: z.string().min(1),
});

export const GeneratedPlanSchema = z.object({
  plannerVersion: z.string(),
  status: z.enum(['ready', 'cannot_build_plan']),
  title: z.string(),
  targetDurationSeconds: z.number().int(),
  totalDurationSeconds: z.number().int(),
  poseCount: z.number().int().min(0),
  cannotBuildReason: z.string().nullable(),
  items: z.array(PlannedPoseItemSchema),
  excludedPoses: z.array(ExcludedPoseSummarySchema),
  eligiblePoseSlugs: z.array(z.string()).default([]),
  safetyGate: SafetyGateEvaluationSchema,
  isDemoCatalog: z.boolean(),
});

export type PlanPreviewRequest = z.infer<typeof PlanPreviewRequestSchema>;
export type PlanCreateRequest = z.infer<typeof PlanCreateRequestSchema>;
export type PlannedPoseItem = z.infer<typeof PlannedPoseItemSchema>;
export type ExcludedPoseSummary = z.infer<typeof ExcludedPoseSummarySchema>;
export type GeneratedPlan = z.infer<typeof GeneratedPlanSchema>;

export interface PlannerContext {
  primaryGoal: z.infer<typeof PrimaryGoalSchema>;
  selectedConditions: Array<z.infer<typeof ConditionSlugSchema>>;
  currentPainRating: number;
  movementLimitations: Array<z.infer<typeof MovementLimitationSchema>>;
  clinicianClearanceConfirmed: boolean;
  safetyGate: SafetyGateEvaluation;
  progressionLockedBySafety?: boolean;
  difficultyPreference?: 'gentle' | 'moderate' | 'restorative';
  targetMinutes?: number;
  overrides?: Array<z.infer<typeof PlanItemOverrideSchema>>;
}

function limitationAvoidTags(
  limitations: Array<z.infer<typeof MovementLimitationSchema>>
): Set<string> {
  const tags = new Set<string>();
  for (const lim of limitations) {
    if (lim === 'avoid_kneeling') {
      tags.add('kneeling_load');
      tags.add('deep_knee_flexion');
    } else if (lim === 'avoid_floor_transitions') {
      tags.add('floor_transition');
    } else if (lim === 'limited_overhead_reach') {
      tags.add('overhead_reach');
    } else if (lim === 'balance_support_needed') {
      tags.add('balance_challenge');
    } else if (lim === 'seated_preferred') {
      tags.add('prolonged_standing');
      tags.add('floor_transition');
      tags.add('balance_challenge');
    }
  }
  return tags;
}

function mapPosePhase(category: PoseDto['category']): 'warmup' | 'main' | 'cooldown' {
  if (category === 'warmup') return 'warmup';
  if (category === 'cooldown') return 'cooldown';
  return 'main';
}

interface EligiblePoseEntry {
  pose: PoseDto;
  phase: 'warmup' | 'main' | 'cooldown';
  autoVariant: PoseVariantDto | null;
  reason: string;
}

function evaluatePoseEligibility(
  pose: PoseDto,
  ctx: PlannerContext,
  limitationTags: Set<string>
): { eligible: true; entry: EligiblePoseEntry } | { eligible: false; reason: string } {
  const requiredAvoidTags = new Set<string>(limitationTags);
  let cautionModifyReason: string | null = null;

  // 1. Check explicit condition rules (never infer from pose name)
  for (const condSlug of ctx.selectedConditions) {
    const rule = pose.conditionRules.find((r) => r.conditionSlug === condSlug);
    if (rule) {
      if (rule.suitability === 'avoid') {
        return {
          eligible: false,
          reason: `Excluded by condition contraindication (${condSlug}): ${rule.rationale}`,
        };
      }
      if (rule.suitability === 'needs_clinician_review' && !ctx.clinicianClearanceConfirmed) {
        return {
          eligible: false,
          reason: `Excluded pending clinician review (${condSlug}): ${rule.rationale}`,
        };
      }
      if (rule.suitability === 'caution_modify') {
        if (rule.avoidTag) {
          requiredAvoidTags.add(rule.avoidTag);
        }
        cautionModifyReason = rule.rationale;
      }
    }
  }

  // 2. Check pain / progression difficulty guard
  const restrictModerate =
    ctx.currentPainRating >= 5 ||
    ctx.progressionLockedBySafety === true ||
    ctx.difficultyPreference === 'gentle' ||
    ctx.difficultyPreference === 'restorative';

  // 3. Check pose avoidTags against requiredAvoidTags
  const conflictingTags = pose.avoidTags.filter((tag) => requiredAvoidTags.has(tag));

  if (conflictingTags.length > 0 || (restrictModerate && pose.difficulty === 'moderate')) {
    // Attempt safe substitution via an easier variant that resolves ALL conflicting tags
    const safeVariant = pose.variants.find((variant) =>
      conflictingTags.every((tag) => variant.resolvesAvoidTags.includes(tag))
    );

    if (!safeVariant) {
      const reasonParts: string[] = [];
      if (conflictingTags.length > 0) {
        reasonParts.push(`Matches avoid tags [${conflictingTags.join(', ')}] with no safe variant`);
      }
      if (restrictModerate && pose.difficulty === 'moderate') {
        reasonParts.push('Moderate intensity deferred due to pain/conservative pacing');
      }
      return { eligible: false, reason: reasonParts.join('; ') };
    }

    return {
      eligible: true,
      entry: {
        pose,
        phase: mapPosePhase(pose.category),
        autoVariant: safeVariant,
        reason: `Automatically adapted to "${safeVariant.titleEn}": ${safeVariant.substitutionRationale}`,
      },
    };
  }

  const matchedInclude = pose.conditionRules.find(
    (r) => ctx.selectedConditions.includes(r.conditionSlug) && r.suitability === 'include'
  );

  const selectionReason = matchedInclude
    ? `Selected for ${matchedInclude.conditionSlug}: ${matchedInclude.rationale}`
    : cautionModifyReason
      ? `Included with gentle pacing note: ${cautionModifyReason}`
      : `Selected for ${ctx.primaryGoal.replace(/_/g, ' ')} (${pose.category}).`;

  return {
    eligible: true,
    entry: {
      pose,
      phase: mapPosePhase(pose.category),
      autoVariant: null,
      reason: selectionReason,
    },
  };
}

/**
 * Deterministic, versioned 15-20-minute session planner.
 * Never pads insufficient eligible poses with unsuitable content.
 */
export function buildDeterministicSessionPlan(
  catalog: readonly PoseDto[],
  ctx: PlannerContext
): GeneratedPlan {
  const targetMinutes = Math.min(20, Math.max(15, ctx.targetMinutes ?? 17));
  const targetDurationSeconds = targetMinutes * 60;
  const title = `Gentle ${targetMinutes}-Minute Wellness Routine`;

  // 1. Hard Red-Flag Gate & 2. Clinician-Clearance / High-Pain Gate
  if (!ctx.safetyGate.eligibleForPlanning) {
    return {
      plannerVersion: PLANNER_VERSION,
      status: 'cannot_build_plan',
      title,
      targetDurationSeconds,
      totalDurationSeconds: 0,
      poseCount: 0,
      cannotBuildReason: ctx.safetyGate.escalationMessageEn,
      items: [],
      excludedPoses: [],
      eligiblePoseSlugs: [],
      safetyGate: ctx.safetyGate,
      isDemoCatalog: catalog.some((p) => p.isDemoSeed),
    };
  }

  // 3. Deterministic Eligibility Filtering
  const limTags = limitationAvoidTags(ctx.movementLimitations);
  const eligibleEntries: EligiblePoseEntry[] = [];
  const excludedPoses: ExcludedPoseSummary[] = [];

  const sortedCatalog = [...catalog].sort((a, b) => a.slug.localeCompare(b.slug));

  for (const pose of sortedCatalog) {
    const verdict = evaluatePoseEligibility(pose, ctx, limTags);
    if (verdict.eligible) {
      eligibleEntries.push(verdict.entry);
    } else {
      excludedPoses.push({
        poseSlug: pose.slug,
        commonNameEn: pose.commonNameEn,
        reason: verdict.reason,
      });
    }
  }

  const eligibleBySlug = new Map(eligibleEntries.map((e) => [e.pose.slug, e]));

  const warmups = eligibleEntries.filter((e) => e.phase === 'warmup');
  const mains = eligibleEntries.filter((e) => e.phase === 'main');
  const cooldowns = eligibleEntries.filter((e) => e.phase === 'cooldown');

  if (warmups.length === 0 || mains.length === 0 || cooldowns.length === 0) {
    return {
      plannerVersion: PLANNER_VERSION,
      status: 'cannot_build_plan',
      title,
      targetDurationSeconds,
      totalDurationSeconds: 0,
      poseCount: 0,
      cannotBuildReason:
        'Insufficient eligible poses across warm-up, main, and cool-down phases after applying your safety and limitation filters. No unsuitable poses were added.',
      items: [],
      excludedPoses,
      eligiblePoseSlugs: eligibleEntries.map((e) => e.pose.slug),
      safetyGate: ctx.safetyGate,
      isDemoCatalog: catalog.some((p) => p.isDemoSeed),
    };
  }

  // 4. Assemble balanced Warm-up -> Main -> Cool-down sequence within 15-20 min
  const chosen: EligiblePoseEntry[] = [];
  const usedSlugs = new Set<string>();

  const pickFrom = (pool: EligiblePoseEntry[], maxCount: number) => {
    for (const item of pool) {
      if (chosen.filter((c) => c.phase === item.phase).length >= maxCount) break;
      if (usedSlugs.has(item.pose.slug)) continue;
      chosen.push(item);
      usedSlugs.add(item.pose.slug);
    }
  };

  pickFrom(warmups, 2);
  pickFrom(mains, 5);
  pickFrom(cooldowns, 2);

  // Add extra eligible poses if below 15 min minimum
  const extraPools = [...mains, ...warmups, ...cooldowns];
  const computeTotalSeconds = (list: EligiblePoseEntry[], scaleHold = 1) =>
    list.reduce((sum, entry, idx) => {
      const hold = Math.round(entry.pose.defaultDurationSeconds * scaleHold);
      const rest = idx < list.length - 1 ? REST_TRANSITION_SECONDS : 0;
      return sum + hold + rest;
    }, 0);

  for (const extra of extraPools) {
    if (computeTotalSeconds(chosen) >= targetDurationSeconds) break;
    if (usedSlugs.has(extra.pose.slug)) continue;
    chosen.push(extra);
    usedSlugs.add(extra.pose.slug);
  }

  // Order strictly warmup -> main -> cooldown
  const phaseRank: Record<'warmup' | 'main' | 'cooldown', number> = {
    warmup: 0,
    main: 1,
    cooldown: 2,
  };
  chosen.sort((a, b) => phaseRank[a.phase] - phaseRank[b.phase]);

  // Apply user replacements or easier variant selections (validated strictly against eligibleBySlug!)
  const overridesMap = new Map((ctx.overrides ?? []).map((o) => [o.poseSlug, o]));
  const finalEntries: Array<{
    entry: EligiblePoseEntry;
    selectedVariant: PoseVariantDto | null;
  }> = [];

  for (const item of chosen) {
    const override = overridesMap.get(item.pose.slug);
    let activeEntry = item;

    if (override?.replacementPoseSlug) {
      const candidate = eligibleBySlug.get(override.replacementPoseSlug);
      if (candidate) {
        activeEntry = {
          ...candidate,
          reason: `User-selected eligible replacement: ${candidate.reason}`,
        };
      }
    }

    let selectedVariant = activeEntry.autoVariant;
    if (override && override.variantSlug !== undefined) {
      if (override.variantSlug === null) {
        // Allow reverting to the base pose only when an adaptation was not required by safety rules
        if (!activeEntry.autoVariant) {
          selectedVariant = null;
        }
      } else {
        const matchedVar = activeEntry.pose.variants.find((v) => v.slug === override.variantSlug);
        if (matchedVar) {
          selectedVariant = matchedVar;
        }
      }
    }

    finalEntries.push({ entry: activeEntry, selectedVariant });
  }

  // Compute safe hold durations targeting 900s..1200s (15-20 min)
  const rawTotal = computeTotalSeconds(finalEntries.map((f) => f.entry));
  const maxSafeTotal = finalEntries.reduce(
    (sum, f, idx) =>
      sum +
      Math.min(180, Math.round(f.entry.pose.defaultDurationSeconds * 1.4)) +
      (idx < finalEntries.length - 1 ? REST_TRANSITION_SECONDS : 0),
    0
  );

  if (maxSafeTotal < MIN_PLAN_DURATION_SECONDS) {
    return {
      plannerVersion: PLANNER_VERSION,
      status: 'cannot_build_plan',
      title,
      targetDurationSeconds,
      totalDurationSeconds: 0,
      poseCount: 0,
      cannotBuildReason:
        'Only a small number of eligible poses remain after safety filtering (under 15 minutes even with gentle holds). Returning a safe pause instead of adding unsuitable poses.',
      items: [],
      excludedPoses,
      eligiblePoseSlugs: eligibleEntries.map((e) => e.pose.slug),
      safetyGate: ctx.safetyGate,
      isDemoCatalog: catalog.some((p) => p.isDemoSeed),
    };
  }

  let scale = 1;
  if (rawTotal < MIN_PLAN_DURATION_SECONDS) {
    const target = Math.min(
      MAX_PLAN_DURATION_SECONDS,
      Math.max(MIN_PLAN_DURATION_SECONDS, targetDurationSeconds)
    );
    const restSum = Math.max(0, finalEntries.length - 1) * REST_TRANSITION_SECONDS;
    const rawHoldSum = rawTotal - restSum;
    scale = (target - restSum) / Math.max(1, rawHoldSum);
  } else if (rawTotal > MAX_PLAN_DURATION_SECONDS) {
    const restSum = Math.max(0, finalEntries.length - 1) * REST_TRANSITION_SECONDS;
    const rawHoldSum = rawTotal - restSum;
    scale = (MAX_PLAN_DURATION_SECONDS - restSum) / Math.max(1, rawHoldSum);
  }

  const items: PlannedPoseItem[] = finalEntries.map(({ entry, selectedVariant }, idx) => {
    const scaledSeconds = Math.max(
      30,
      Math.min(180, Math.round((entry.pose.defaultDurationSeconds * scale) / 5) * 5)
    );
    const restAfterSeconds = idx < finalEntries.length - 1 ? REST_TRANSITION_SECONDS : 0;

    return {
      sequenceOrder: idx + 1,
      phase: entry.phase,
      poseId: entry.pose.id,
      poseSlug: entry.pose.slug,
      sanskritName: entry.pose.sanskritName,
      commonNameEn: entry.pose.commonNameEn,
      commonNameTa: entry.pose.commonNameTa,
      difficulty: entry.pose.difficulty,
      plannedSeconds: scaledSeconds,
      restAfterSeconds,
      selectedVariant: selectedVariant
        ? {
            id: selectedVariant.id,
            slug: selectedVariant.slug,
            titleEn: selectedVariant.titleEn,
            titleTa: selectedVariant.titleTa,
            substitutionRationale: selectedVariant.substitutionRationale,
          }
        : null,
      selectionExplanation: selectedVariant
        ? `${entry.reason} Variant active: ${selectedVariant.titleEn}.`
        : entry.reason,
      availableVariants: entry.pose.variants.map((v) => ({
        id: v.id,
        slug: v.slug,
        titleEn: v.titleEn,
        titleTa: v.titleTa,
        substitutionRationale: v.substitutionRationale,
      })),
    };
  });

  const totalDurationSeconds = items.reduce(
    (sum, item) => sum + item.plannedSeconds + item.restAfterSeconds,
    0
  );

  return {
    plannerVersion: PLANNER_VERSION,
    status: 'ready',
    title,
    targetDurationSeconds,
    totalDurationSeconds,
    poseCount: items.length,
    cannotBuildReason: null,
    items,
    excludedPoses,
    eligiblePoseSlugs: eligibleEntries.map((e) => e.pose.slug),
    safetyGate: ctx.safetyGate,
    isDemoCatalog: catalog.some((p) => p.isDemoSeed),
  };
}
