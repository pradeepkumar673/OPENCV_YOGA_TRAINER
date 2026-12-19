import 'dotenv/config';
import {
  CameraView,
  ConditionCategory,
  ConditionSuitability,
  DifficultyTier,
  MuscleInvolvementRole,
  PainTiming,
  PoseCategory,
  PreferredLanguage,
  PrismaClient,
  ReviewStatus,
  RuleSeverity,
  SessionStatus,
} from '@prisma/client';
import { STARTER_CONDITIONS, STARTER_POSE_CATALOG } from '../packages/shared/src/poses.js';

export async function runSeed(prisma: PrismaClient): Promise<void> {
  const effectiveDate = new Date('2026-12-01T00:00:00.000Z');

  // 1. Starter Health Conditions (clearly marked demo seed)
  const conditionsBySlug = new Map<string, string>();
  for (const cond of STARTER_CONDITIONS) {
    const category = cond.category as ConditionCategory;
    const record = await prisma.healthCondition.upsert({
      where: { slug: cond.slug },
      update: {
        nameEn: cond.nameEn,
        nameTa: cond.nameTa,
        category,
        requiresClinicianClearance: cond.requiresClinicianClearance,
        descriptionEn: cond.descriptionEn,
        descriptionTa: cond.descriptionTa,
        isActive: true,
        isDemoSeed: true,
      },
      create: {
        slug: cond.slug,
        nameEn: cond.nameEn,
        nameTa: cond.nameTa,
        category,
        requiresClinicianClearance: cond.requiresClinicianClearance,
        descriptionEn: cond.descriptionEn,
        descriptionTa: cond.descriptionTa,
        isActive: true,
        isDemoSeed: true,
      },
    });
    conditionsBySlug.set(cond.slug, record.id);
  }

  // 2. Safety Rules (unreviewed rules MUST remain disabled in production / marked demo_only)
  const demoRule = await prisma.safetyRuleMetadata.upsert({
    where: { ruleCode: 'DEMO_KNEE_FLEXION_MODERATION_V1' },
    update: {
      source: 'DEMO_NON_CLINICAL_PLACEHOLDER_V1',
      version: '1.0.0-demo',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.demo_only,
      severity: RuleSeverity.caution,
      rationale:
        'Synthetic non-clinical demonstration rule advising seated/chair variant when knee discomfort or floor limitations are selected. Not clinically validated.',
      enabledInProduction: false,
      isDemoOnly: true,
    },
    create: {
      ruleCode: 'DEMO_KNEE_FLEXION_MODERATION_V1',
      source: 'DEMO_NON_CLINICAL_PLACEHOLDER_V1',
      version: '1.0.0-demo',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.demo_only,
      severity: RuleSeverity.caution,
      rationale:
        'Synthetic non-clinical demonstration rule advising seated/chair variant when knee discomfort or floor limitations are selected. Not clinically validated.',
      enabledInProduction: false,
      isDemoOnly: true,
    },
  });

  const clearanceRule = await prisma.safetyRuleMetadata.upsert({
    where: { ruleCode: 'DEMO_CLINICIAN_CLEARANCE_GATE_V1' },
    update: {
      source: 'DEMO_NON_CLINICAL_PLACEHOLDER_V1',
      version: '1.0.0-demo',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.demo_only,
      severity: RuleSeverity.hard_stop,
      rationale:
        'Conservative product gate requiring clinician clearance confirmation for pregnancy or post-surgery profiles.',
      enabledInProduction: false,
      isDemoOnly: true,
    },
    create: {
      ruleCode: 'DEMO_CLINICIAN_CLEARANCE_GATE_V1',
      source: 'DEMO_NON_CLINICAL_PLACEHOLDER_V1',
      version: '1.0.0-demo',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.demo_only,
      severity: RuleSeverity.hard_stop,
      rationale:
        'Conservative product gate requiring clinician clearance confirmation for pregnancy or post-surgery profiles.',
      enabledInProduction: false,
      isDemoOnly: true,
    },
  });

  // Explicit draft unreviewed rule (must never be returned as active clinical rule)
  await prisma.safetyRuleMetadata.upsert({
    where: { ruleCode: 'DRAFT_UNREVIEWED_SPINAL_RULE_V0' },
    update: {
      source: 'INTERNAL_DRAFT_PENDING_REVIEW',
      version: '0.1.0-draft',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.draft,
      severity: RuleSeverity.caution,
      rationale: 'Draft unreviewed rule; must stay disabled until qualified professional review.',
      enabledInProduction: false,
      isDemoOnly: false,
    },
    create: {
      ruleCode: 'DRAFT_UNREVIEWED_SPINAL_RULE_V0',
      source: 'INTERNAL_DRAFT_PENDING_REVIEW',
      version: '0.1.0-draft',
      effectiveDate,
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: ReviewStatus.draft,
      severity: RuleSeverity.caution,
      rationale: 'Draft unreviewed rule; must stay disabled until qualified professional review.',
      enabledInProduction: false,
      isDemoOnly: false,
    },
  });

  // 3. Starter Poses, Muscles, Default Constraints, Variants, and Contraindications (idempotent upsert)
  const posesBySlug = new Map<string, string>();
  for (const pose of STARTER_POSE_CATALOG) {
    const record = await prisma.pose.upsert({
      where: { slug: pose.slug },
      update: {
        sanskritName: pose.sanskritName,
        commonNameEn: pose.commonNameEn,
        commonNameTa: pose.commonNameTa,
        category: pose.category as PoseCategory,
        difficulty: pose.difficulty as DifficultyTier,
        defaultDurationSeconds: pose.defaultDurationSeconds,
        requiredCameraView: pose.requiredCameraView as CameraView,
        requiredLandmarks: pose.requiredLandmarks,
        instructionsEn: pose.instructionsEn,
        instructionsTa: pose.instructionsTa,
        breathingCueEn: pose.breathingCueEn,
        breathingCueTa: pose.breathingCueTa,
        formChecks: pose.formChecks,
        stopConditions: pose.stopConditions,
        avoidTags: pose.avoidTags,
        transitionCueEn: pose.transitionCueEn,
        transitionCueTa: pose.transitionCueTa,
        referenceImageUrl: pose.referenceImageUrl ?? `/images/poses/${pose.slug}.jpg`,
        provenanceSource: pose.provenanceSource,
        provenanceStatus: pose.provenanceStatus as ReviewStatus,
        isDemoSeed: pose.isDemoSeed,
        isEnabled: true,
      },
      create: {
        id: pose.id,
        slug: pose.slug,
        sanskritName: pose.sanskritName,
        commonNameEn: pose.commonNameEn,
        commonNameTa: pose.commonNameTa,
        category: pose.category as PoseCategory,
        difficulty: pose.difficulty as DifficultyTier,
        defaultDurationSeconds: pose.defaultDurationSeconds,
        requiredCameraView: pose.requiredCameraView as CameraView,
        requiredLandmarks: pose.requiredLandmarks,
        instructionsEn: pose.instructionsEn,
        instructionsTa: pose.instructionsTa,
        breathingCueEn: pose.breathingCueEn,
        breathingCueTa: pose.breathingCueTa,
        formChecks: pose.formChecks,
        stopConditions: pose.stopConditions,
        avoidTags: pose.avoidTags,
        transitionCueEn: pose.transitionCueEn,
        transitionCueTa: pose.transitionCueTa,
        referenceImageUrl: pose.referenceImageUrl ?? `/images/poses/${pose.slug}.jpg`,
        provenanceSource: pose.provenanceSource,
        provenanceStatus: pose.provenanceStatus as ReviewStatus,
        isDemoSeed: pose.isDemoSeed,
        isEnabled: true,
      },
    });
    posesBySlug.set(pose.slug, record.id);

    for (const muscle of pose.muscles) {
      await prisma.poseMuscle.upsert({
        where: {
          poseId_muscleRegionId: {
            poseId: record.id,
            muscleRegionId: muscle.muscleRegionId,
          },
        },
        update: {
          muscleNameEn: muscle.muscleNameEn,
          muscleNameTa: muscle.muscleNameTa,
          involvementRole: muscle.involvementRole as MuscleInvolvementRole,
        },
        create: {
          poseId: record.id,
          muscleRegionId: muscle.muscleRegionId,
          muscleNameEn: muscle.muscleNameEn,
          muscleNameTa: muscle.muscleNameTa,
          involvementRole: muscle.involvementRole as MuscleInvolvementRole,
        },
      });
    }

    for (const constraint of pose.defaultConstraints) {
      await prisma.defaultPoseConstraint.upsert({
        where: {
          poseId_jointName: {
            poseId: record.id,
            jointName: constraint.jointName,
          },
        },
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
          poseId: record.id,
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

    for (const variant of pose.variants) {
      await prisma.poseVariant.upsert({
        where: {
          parentPoseId_slug: {
            parentPoseId: record.id,
            slug: variant.slug,
          },
        },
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
          parentPoseId: record.id,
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

    for (const rule of pose.conditionRules) {
      const conditionId = conditionsBySlug.get(rule.conditionSlug);
      if (!conditionId) continue;

      const safetyRuleId =
        rule.suitability === 'needs_clinician_review' || rule.suitability === 'avoid'
          ? clearanceRule.id
          : demoRule.id;

      await prisma.contraindication.upsert({
        where: {
          poseId_conditionId: {
            poseId: record.id,
            conditionId,
          },
        },
        update: {
          safetyRuleId,
          suitability: rule.suitability as ConditionSuitability,
          avoidTag: rule.avoidTag,
          rationale: rule.rationale,
        },
        create: {
          poseId: record.id,
          conditionId,
          safetyRuleId,
          suitability: rule.suitability as ConditionSuitability,
          avoidTag: rule.avoidTag,
          rationale: rule.rationale,
        },
      });
    }
  }

  // 4. Condition-specific constraint cue for Child's Pose knee sensitivity
  const kneeId = conditionsBySlug.get('knee-arthritis');
  const childsPoseId = posesBySlug.get('balasana-childs-pose');
  if (kneeId && childsPoseId) {
    await prisma.conditionConstraint.upsert({
      where: {
        conditionId_poseId_jointName: {
          conditionId: kneeId,
          poseId: childsPoseId,
          jointName: 'knee_flexion_comfort',
        },
      },
      update: {
        safetyRuleId: demoRule.id,
        overrideMinAngleDeg: 85,
        overrideMaxAngleDeg: 135,
        holdLimitSeconds: 45,
        cautionPromptEn: 'Demo cue: keep knee bend shallow or switch to the chair variant.',
        cautionPromptTa: 'முழங்காலை அதிகம் மடக்காமல் நாற்காலி மாற்று நிலையைப் பயன்படுத்தவும்.',
      },
      create: {
        conditionId: kneeId,
        poseId: childsPoseId,
        safetyRuleId: demoRule.id,
        jointName: 'knee_flexion_comfort',
        overrideMinAngleDeg: 85,
        overrideMaxAngleDeg: 135,
        holdLimitSeconds: 45,
        cautionPromptEn: 'Demo cue: keep knee bend shallow or switch to the chair variant.',
        cautionPromptTa: 'முழங்காலை அதிகம் மடக்காமல் நாற்காலி மாற்று நிலையைப் பயன்படுத்தவும்.',
      },
    });
  }

  // 5. Starter Bilingual Content Translations
  const translations = [
    {
      namespace: 'safety',
      translationKey: 'non_diagnostic_notice',
      locale: PreferredLanguage.en,
      textValue:
        'Educational wellness prototype only — not a medical device, diagnosis, or substitute for qualified clinical care.',
    },
    {
      namespace: 'safety',
      translationKey: 'non_diagnostic_notice',
      locale: PreferredLanguage.ta,
      textValue:
        'இது ஒரு நல வழிகாட்டி முன்மாதிரி மட்டுமே; மருத்துவ சாதனம் அல்லது மருத்துவரின் ஆலோசனைக்கு மாற்று அல்ல.',
    },
    {
      namespace: 'safety',
      translationKey: 'stop_for_pain',
      locale: PreferredLanguage.en,
      textValue:
        'Stop immediately if you feel sharp pain, numbness, tingling, dizziness, or breathlessness.',
    },
    {
      namespace: 'safety',
      translationKey: 'stop_for_pain',
      locale: PreferredLanguage.ta,
      textValue:
        'கூர்மையான வலி, மரத்துப்போதல், தலைச்சுற்றல் அல்லது மூச்சுத்திணறல் ஏற்பட்டால் உடனடியாகப் பயிற்சியை நிறுத்தவும்.',
    },
  ];

  for (const t of translations) {
    await prisma.contentTranslation.upsert({
      where: {
        namespace_translationKey_locale: {
          namespace: t.namespace,
          translationKey: t.translationKey,
          locale: t.locale,
        },
      },
      update: {
        textValue: t.textValue,
        reviewStatus: ReviewStatus.demo_only,
      },
      create: {
        ...t,
        reviewStatus: ReviewStatus.demo_only,
      },
    });
  }

  // 6. Synthetic 7-Day Demo Persona History (strictly non-production, clearly flagged isDemoSeed = true)
  if (
    process.env.NODE_ENV !== 'production' &&
    typeof prisma.userProfile?.upsert === 'function' &&
    typeof prisma.session?.upsert === 'function' &&
    typeof prisma.painLog?.upsert === 'function' &&
    typeof prisma.progressState?.upsert === 'function'
  ) {
    const demoProfileId = '00000000-0000-4000-8000-0000000000d1';
    const demoAuthId = '00000000-0000-4000-8000-0000000000a1';

    await prisma.userProfile.upsert({
      where: { supabaseAuthId: demoAuthId },
      update: {
        displayName: 'DEMO ONLY — Arjun (Synthetic)',
        preferredLanguage: PreferredLanguage.en,
        primaryGoal: 'DEMO: Gentle lower-back mobility',
      },
      create: {
        id: demoProfileId,
        supabaseAuthId: demoAuthId,
        displayName: 'DEMO ONLY — Arjun (Synthetic)',
        preferredLanguage: PreferredLanguage.en,
        primaryGoal: 'DEMO: Gentle lower-back mobility',
      },
    });

    const baseEnd = new Date('2026-12-17T09:30:00.000Z');
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const idx = 7 - dayOffset;
      const sessionId = `00000000-0000-4000-8000-00000000010${idx}`;
      const prePainId = `00000000-0000-4000-8000-00000000020${idx}`;
      const postPainId = `00000000-0000-4000-8000-00000000030${idx}`;
      const start = new Date(baseEnd.getTime() - dayOffset * 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + 15 * 60 * 1000);

      await prisma.session.upsert({
        where: { id: sessionId },
        update: {
          status: SessionStatus.completed,
          notes: `DEMO ONLY: Synthetic sample session Day ${idx}`,
          isDemoSeed: true,
        },
        create: {
          id: sessionId,
          userId: demoProfileId,
          status: SessionStatus.completed,
          ruleVersion: '1.0.0',
          timezone: 'Asia/Kolkata',
          startedAt: start,
          endedAt: end,
          plannedPoseCount: 4,
          completedPoseCount: 4,
          totalWallClockSeconds: 900,
          totalValidHoldSeconds: 720 + idx * 10,
          trackingCoveragePct: 84 + idx,
          overallFormScore: 80 + idx,
          postWorseningSymptoms: false,
          isDemoSeed: true,
          notes: `DEMO ONLY: Synthetic sample session Day ${idx}`,
        },
      });

      await prisma.painLog.upsert({
        where: { id: prePainId },
        update: { painRating: 4, isDemoSeed: true },
        create: {
          id: prePainId,
          userId: demoProfileId,
          sessionId,
          timing: PainTiming.pre_session,
          painRating: 4,
          bodyArea: 'lower_back',
          notes: 'DEMO ONLY: Synthetic pre-session check-in',
          isDemoSeed: true,
          loggedAt: start,
        },
      });

      await prisma.painLog.upsert({
        where: { id: postPainId },
        update: { painRating: 3, isDemoSeed: true },
        create: {
          id: postPainId,
          userId: demoProfileId,
          sessionId,
          timing: PainTiming.post_session,
          painRating: 3,
          bodyArea: 'lower_back',
          notes: 'DEMO ONLY: Synthetic post-session check-in',
          isDemoSeed: true,
          loggedAt: end,
        },
      });
    }

    await prisma.progressState.upsert({
      where: { userId: demoProfileId },
      update: {
        currentStreakDays: 7,
        longestStreakDays: 7,
        totalCompletedSessions: 7,
        lastSessionAt: baseEnd,
        currentDifficultyTier: DifficultyTier.gentle,
        progressionLockedBySafety: false,
        lastAdjustmentReason:
          'DEMO_SEED: Synthetic 7-day sample history for non-production demonstration only.',
      },
      create: {
        userId: demoProfileId,
        currentStreakDays: 7,
        longestStreakDays: 7,
        totalCompletedSessions: 7,
        lastSessionAt: baseEnd,
        currentDifficultyTier: DifficultyTier.gentle,
        progressionLockedBySafety: false,
        lastAdjustmentReason:
          'DEMO_SEED: Synthetic 7-day sample history for non-production demonstration only.',
      },
    });
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, '/').endsWith('prisma/seed.ts');

if (isDirectExecution) {
  const prisma = new PrismaClient();
  runSeed(prisma)
    .then(() => {
      console.log('[seed] Idempotent demo seed completed successfully.');
    })
    .catch((err) => {
      console.error('[seed] Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
