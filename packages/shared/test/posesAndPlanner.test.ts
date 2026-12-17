import { describe, expect, it } from 'vitest';
import {
  buildDeterministicSessionPlan,
  evaluateSafetyGate,
  GeneratedPlanSchema,
  HealthConditionDtoSchema,
  MAX_PLAN_DURATION_SECONDS,
  MIN_PLAN_DURATION_SECONDS,
  PLANNER_VERSION,
  PoseDtoSchema,
  RED_FLAG_DEFINITIONS,
  STARTER_CONDITIONS,
  STARTER_POSE_CATALOG,
} from '../src/index.js';

function allNegativeFlags() {
  return RED_FLAG_DEFINITIONS.map((d) => ({ flagCode: d.code, positive: false }));
}

describe('@yoga/shared pose catalog & deterministic planner', () => {
  it('validates all starter conditions and demo poses against Zod schemas', () => {
    expect(STARTER_CONDITIONS.length).toBeGreaterThanOrEqual(5);
    expect(STARTER_POSE_CATALOG.length).toBeGreaterThanOrEqual(12);

    for (const cond of STARTER_CONDITIONS) {
      const parsed = HealthConditionDtoSchema.parse(cond);
      expect(parsed.isDemoSeed).toBe(true);
    }

    const stressCond = STARTER_CONDITIONS.find((c) => c.slug === 'stress-relief');
    const pregnancyCond = STARTER_CONDITIONS.find((c) => c.slug === 'pregnancy');
    expect(stressCond?.requiresClinicianClearance).toBe(false);
    expect(pregnancyCond?.requiresClinicianClearance).toBe(true);

    for (const pose of STARTER_POSE_CATALOG) {
      const parsed = PoseDtoSchema.parse(pose);
      expect(parsed.isDemoSeed).toBe(true);
      expect(parsed.provenanceStatus).toBe('demo_only');
      expect(parsed.formChecks.length).toBeGreaterThan(0);
      expect(parsed.stopConditions.length).toBeGreaterThan(0);
    }
  });

  it('builds a deterministic 15-20 minute warmup->main->cooldown plan for eligible profiles', () => {
    const safetyGate = evaluateSafetyGate({
      selectedConditions: ['lower-back-pain'],
      currentPainRating: 3,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });
    expect(safetyGate.eligibleForPlanning).toBe(true);

    const ctx = {
      primaryGoal: 'mobility_comfort' as const,
      selectedConditions: ['lower-back-pain' as const],
      currentPainRating: 3,
      movementLimitations: [] as const,
      clinicianClearanceConfirmed: false,
      safetyGate,
      targetMinutes: 17,
    };

    const plan1 = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, ctx);
    const plan2 = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, ctx);

    const validated = GeneratedPlanSchema.parse(plan1);
    expect(validated).toEqual(plan2);
    expect(validated.plannerVersion).toBe(PLANNER_VERSION);
    expect(validated.status).toBe('ready');
    expect(validated.totalDurationSeconds).toBeGreaterThanOrEqual(MIN_PLAN_DURATION_SECONDS);
    expect(validated.totalDurationSeconds).toBeLessThanOrEqual(MAX_PLAN_DURATION_SECONDS);

    // Verify balanced phases & conservative duration for lower-back-pain
    expect(validated.items.length).toBeGreaterThanOrEqual(6);
    const halfFoldItem = validated.items.find((i) => i.poseSlug === 'ardha-uttanasana-wall');
    if (halfFoldItem) {
      expect(halfFoldItem.selectedVariant?.slug).toBe('chair-back-extension');
    }

    // Phase ordering: warmup -> main -> cooldown
    const phaseRanks = validated.items.map((i) =>
      i.phase === 'warmup' ? 0 : i.phase === 'main' ? 1 : 2
    );
    for (let i = 1; i < phaseRanks.length; i++) {
      expect(phaseRanks[i]).toBeGreaterThanOrEqual(phaseRanks[i - 1]!);
    }
  });

  it('blocks planning immediately when red-flag or clinician-clearance gate fails', () => {
    const redFlagGate = evaluateSafetyGate({
      selectedConditions: ['stress-relief'],
      currentPainRating: 2,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags().map((f, idx) => (idx === 0 ? { ...f, positive: true } : f)),
    });

    const blockedRedFlag = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'stress_calm' as const,
      selectedConditions: ['stress-relief'],
      currentPainRating: 2,
      movementLimitations: [],
      clinicianClearanceConfirmed: false,
      safetyGate: redFlagGate,
    });

    expect(blockedRedFlag.status).toBe('cannot_build_plan');
    expect(blockedRedFlag.items).toHaveLength(0);
    expect(blockedRedFlag.cannotBuildReason).toBeTruthy();

    const clearanceGate = evaluateSafetyGate({
      selectedConditions: ['pregnancy'],
      currentPainRating: 2,
      isPregnant: true,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });
    expect(clearanceGate.eligibleForPlanning).toBe(false);

    const blockedClearance = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'mobility_comfort' as const,
      selectedConditions: ['pregnancy'],
      currentPainRating: 2,
      movementLimitations: [],
      clinicianClearanceConfirmed: false,
      safetyGate: clearanceGate,
    });

    expect(blockedClearance.status).toBe('cannot_build_plan');
    expect(blockedClearance.items).toHaveLength(0);
  });

  it('automatically adapts poses to safer variants when knee/limitation avoid tags conflict', () => {
    const safetyGate = evaluateSafetyGate({
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 4,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });

    const plan = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'mobility_comfort' as const,
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 4,
      movementLimitations: ['avoid_kneeling'],
      clinicianClearanceConfirmed: false,
      safetyGate,
      targetMinutes: 16,
    });

    expect(plan.status).toBe('ready');
    expect(plan.totalDurationSeconds).toBeGreaterThanOrEqual(MIN_PLAN_DURATION_SECONDS);
    expect(plan.totalDurationSeconds).toBeLessThanOrEqual(MAX_PLAN_DURATION_SECONDS);

    // Virabhadrasana I Supported is marked avoid for knee-arthritis and must be excluded
    expect(plan.items.some((i) => i.poseSlug === 'virabhadrasana-1-supported')).toBe(false);
    expect(plan.excludedPoses.some((e) => e.poseSlug === 'virabhadrasana-1-supported')).toBe(true);

    // Balasana & Marjaryasana have kneeling/deep-knee avoid tags + chair variants resolving them
    const adaptedKneeling = plan.items.filter(
      (i) => i.poseSlug === 'balasana-childs-pose' || i.poseSlug === 'marjaryasana-cat-cow'
    );
    for (const item of adaptedKneeling) {
      expect(item.selectedVariant).not.toBeNull();
    }
  });

  it('applies user variant & eligible replacement overrides while ignoring unsafe replacements', () => {
    const safetyGate = evaluateSafetyGate({
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 3,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });

    const baseline = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'mobility_comfort' as const,
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 3,
      movementLimitations: [],
      clinicianClearanceConfirmed: false,
      safetyGate,
      targetMinutes: 18,
    });
    expect(baseline.status).toBe('ready');

    const firstPose = baseline.items[0]!;
    const variantForFirst = firstPose.availableVariants[0];
    expect(variantForFirst).toBeDefined();

    // Try swapping a pose to a contraindicated pose (virabhadrasana-1-supported) -> must ignore!
    const targetPose = baseline.items[2]!;
    const unsafeOverridePlan = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'mobility_comfort' as const,
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 3,
      movementLimitations: [],
      clinicianClearanceConfirmed: false,
      safetyGate,
      targetMinutes: 18,
      overrides: [
        {
          poseSlug: firstPose.poseSlug,
          variantSlug: variantForFirst!.slug,
        },
        {
          poseSlug: targetPose.poseSlug,
          replacementPoseSlug: 'virabhadrasana-1-supported',
        },
      ],
    });

    expect(unsafeOverridePlan.status).toBe('ready');
    expect(unsafeOverridePlan.items[0]?.selectedVariant?.slug).toBe(variantForFirst!.slug);
    expect(unsafeOverridePlan.items.some((i) => i.poseSlug === 'virabhadrasana-1-supported')).toBe(
      false
    );
    expect(unsafeOverridePlan.totalDurationSeconds).toBeGreaterThanOrEqual(
      MIN_PLAN_DURATION_SECONDS
    );
    expect(unsafeOverridePlan.totalDurationSeconds).toBeLessThanOrEqual(MAX_PLAN_DURATION_SECONDS);
  });

  it('returns cannot_build_plan instead of padding when catalog has insufficient eligible poses', () => {
    const safetyGate = evaluateSafetyGate({
      selectedConditions: ['stress-relief'],
      currentPainRating: 1,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });

    const tinyCatalog = STARTER_POSE_CATALOG.slice(0, 2);
    const plan = buildDeterministicSessionPlan(tinyCatalog, {
      primaryGoal: 'stress_calm' as const,
      selectedConditions: ['stress-relief'],
      currentPainRating: 1,
      movementLimitations: [],
      clinicianClearanceConfirmed: false,
      safetyGate,
    });

    expect(plan.status).toBe('cannot_build_plan');
    expect(plan.items).toHaveLength(0);
    expect(plan.cannotBuildReason).toBeTruthy();
  });
});
