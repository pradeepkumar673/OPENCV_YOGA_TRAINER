import 'dotenv/config';
import {
  CameraView,
  ConditionCategory,
  ConditionSuitability,
  DifficultyTier,
  MuscleInvolvementRole,
  PoseCategory,
  PreferredLanguage,
  PrismaClient,
  ReviewStatus,
  RuleSeverity,
} from '@prisma/client';

export async function runSeed(prisma: PrismaClient): Promise<void> {
  const effectiveDate = new Date('2026-12-01T00:00:00.000Z');

  // 1. Starter Health Conditions (clearly marked demo seed)
  const conditionSeeds = [
    {
      slug: 'lower-back-pain',
      nameEn: 'Lower-Back Stiffness / Discomfort',
      nameTa: 'கீழ் முதுகு வலி / இறுக்கம்',
      category: ConditionCategory.musculoskeletal,
      requiresClinicianClearance: false,
      descriptionEn:
        'Non-diagnostic wellness profile for gentle spinal mobility without deep compression.',
      descriptionTa: 'கீழ் முதுகுக்கு மென்மையான இயக்கம் தரும் நல விருப்பம்.',
    },
    {
      slug: 'knee-arthritis',
      nameEn: 'Knee Discomfort / Arthritis Sensitivity',
      nameTa: 'முழங்கால் வலி / உணர்திறன்',
      category: ConditionCategory.musculoskeletal,
      requiresClinicianClearance: false,
      descriptionEn:
        'Avoids deep kneeling pressure and prioritizes chair or supported standing alignment.',
      descriptionTa: 'முழங்காலுக்கு அழுத்தம் தராத மென்மையான மாற்று நிலைகள்.',
    },
    {
      slug: 'pregnancy',
      nameEn: 'Pregnancy (Clinician Clearance Required)',
      nameTa: 'கர்ப்பகாலம் (மருத்துவர் அனுமதி அவசியம்)',
      category: ConditionCategory.pregnancy_post_surgery,
      requiresClinicianClearance: true,
      descriptionEn:
        'Requires explicit clinician clearance before personalised session planning is enabled.',
      descriptionTa: 'தனிப்பயன் அமர்வுக்கு முன் மருத்துவரின் அனுமதி கட்டாயம்.',
    },
    {
      slug: 'post-surgery-recovery',
      nameEn: 'Post-Surgery Recovery (Clinician Clearance Required)',
      nameTa: 'அறுவை சிகிச்சைக்குப் பிந்தைய மீட்பு',
      category: ConditionCategory.pregnancy_post_surgery,
      requiresClinicianClearance: true,
      descriptionEn:
        'Requires explicit surgeon or physiotherapist clearance before personalised planning.',
      descriptionTa: 'அறுவை சிகிச்சை மருத்துவர் அல்லது பிசியோதெரபிஸ்ட் அனுமதி அவசியம்.',
    },
    {
      slug: 'stress-relief',
      nameEn: 'Stress & Breath Relaxation',
      nameTa: 'மன அழுத்தக் குறைப்பு மற்றும் சுவாசப் பயிற்சி',
      category: ConditionCategory.stress_recovery,
      requiresClinicianClearance: false,
      descriptionEn: 'General relaxation, calm pacing, and restorative breathing awareness.',
      descriptionTa: 'அமைதியான சுவாசம் மற்றும் தளர்வுப் பயிற்சிகள்.',
    },
  ];

  const conditionsBySlug = new Map<string, string>();
  for (const cond of conditionSeeds) {
    const record = await prisma.healthCondition.upsert({
      where: { slug: cond.slug },
      update: {
        ...cond,
        isActive: true,
        isDemoSeed: true,
      },
      create: {
        ...cond,
        isActive: true,
        isDemoSeed: true,
      },
    });
    conditionsBySlug.set(cond.slug, record.id);
  }

  // 2. Starter Poses (provenanceStatus = demo_only; conservative generic cues)
  const poseSeeds = [
    {
      slug: 'tadasana-mountain',
      sanskritName: 'Tadasana',
      commonNameEn: 'Mountain Pose (Supported Alignment)',
      commonNameTa: 'தாடாசனம் (மலை நிலை)',
      category: PoseCategory.standing,
      difficulty: DifficultyTier.gentle,
      defaultDurationSeconds: 60,
      requiredCameraView: CameraView.front,
      requiredLandmarks: [
        'left_shoulder',
        'right_shoulder',
        'left_hip',
        'right_hip',
        'left_ankle',
        'right_ankle',
      ],
      instructionsEn:
        'Stand tall with feet hip-width apart, soften knees slightly, and lengthen through the crown of the head.',
      instructionsTa:
        'கால்களை இடுப்பு அகலத்தில் வைத்து நேராக நின்று, முழங்கால்களை தளர்வாக வைத்து மெதுவாக சுவாசிக்கவும்.',
      breathingCueEn: 'Inhale gently for 4 counts, exhale slowly for 4 counts.',
      breathingCueTa: '4 எண்ணிக்கையில் மெதுவாக மூச்சை உள்ளிழுத்து, 4 எண்ணிக்கையில் விடவும்.',
      muscles: [
        {
          muscleRegionId: 'quadriceps',
          muscleNameEn: 'Quadriceps',
          muscleNameTa: 'முன் தொடை தசை',
          involvementRole: MuscleInvolvementRole.primary,
        },
        {
          muscleRegionId: 'core_transverse',
          muscleNameEn: 'Deep Core',
          muscleNameTa: 'மைய வயிற்றுத் தசை',
          involvementRole: MuscleInvolvementRole.secondary,
        },
      ],
      defaultConstraint: {
        jointName: 'torso_upright_alignment',
        landmarkTriplet: ['left_shoulder', 'left_hip', 'left_ankle'],
        minAngleDeg: 162,
        maxAngleDeg: 180,
        amberToleranceDeg: 10,
        minVisibility: 0.55,
        cueEn: 'Keep torso stacked comfortably over hips without locking knees.',
        cueTa: 'உடலை இடுப்புக்கு நேராகவும் முழங்கால்களை தளர்வாகவும் வைத்திருக்கவும்.',
      },
      variant: {
        slug: 'chair-supported-mountain',
        titleEn: 'Seated Tall Mountain (Chair Variant)',
        titleTa: 'நாற்காலி ஆதரவு மலை நிலை',
        easierLevel: 1,
        substitutionRationale: 'Reduces standing balance load and knee joint compression.',
        instructionsEn:
          'Sit upright toward the front of a sturdy chair with feet flat on the floor.',
        instructionsTa: 'உறுதியான நாற்காலியில் நேராக அமர்ந்து பாதங்களை தரையில் சமமாக வைக்கவும்.',
      },
    },
    {
      slug: 'marjaryasana-cat-cow',
      sanskritName: 'Marjaryasana-Bitilasana',
      commonNameEn: 'Gentle Cat-Cow Mobility',
      commonNameTa: 'பூனை-பசு மென்மையான முதுகு இயக்கம்',
      category: PoseCategory.warmup,
      difficulty: DifficultyTier.gentle,
      defaultDurationSeconds: 75,
      requiredCameraView: CameraView.side,
      requiredLandmarks: ['left_shoulder', 'left_hip', 'left_knee', 'right_shoulder', 'right_hip'],
      instructionsEn:
        'Move slowly within a comfortable spinal range, coordinating gentle flexion and neutral extension with breath.',
      instructionsTa: 'வசதியான அளவில் முதுகை மெதுவாக வளைத்தும் நேராக்கியும் சுவாசத்துடன் இணைந்து செய்யவும்.',
      breathingCueEn: 'Inhale into gentle lift; exhale softly to round the upper back.',
      breathingCueTa: 'மூச்சை உள்ளிழுக்கும்போது மெதுவாக நிமிர்ந்து, விடும்போது முதுகை தளர்த்தவும்.',
      muscles: [
        {
          muscleRegionId: 'erector_spinae',
          muscleNameEn: 'Spinal Extensors',
          muscleNameTa: 'முதுகுத் தசைகள்',
          involvementRole: MuscleInvolvementRole.primary,
        },
        {
          muscleRegionId: 'rectus_abdominis',
          muscleNameEn: 'Abdominal Wall',
          muscleNameTa: 'வயிற்றுத் தசை',
          involvementRole: MuscleInvolvementRole.secondary,
        },
      ],
      defaultConstraint: {
        jointName: 'hip_trunk_angle',
        landmarkTriplet: ['left_shoulder', 'left_hip', 'left_knee'],
        minAngleDeg: 75,
        maxAngleDeg: 115,
        amberToleranceDeg: 12,
        minVisibility: 0.55,
        cueEn: 'Move slowly within a pain-free range; keep shoulders relaxed.',
        cueTa: 'வலியில்லாத அளவில் மெதுவாக நகர்த்தவும்; தோள்களை தளர்த்தவும்.',
      },
      variant: {
        slug: 'seated-cat-cow',
        titleEn: 'Seated Cat-Cow (Knee-Friendly)',
        titleTa: 'அமர்ந்த நிலை பூனை-பசு இயக்கம்',
        easierLevel: 1,
        substitutionRationale: 'Eliminates direct pressure on knees and wrists.',
        instructionsEn:
          'Sit upright on a chair with hands resting on thighs; gently round and lengthen spine.',
        instructionsTa: 'நாற்காலியில் அமர்ந்து கைகளை தொடையில் வைத்து முதுகை மெதுவாக அசைக்கவும்.',
      },
    },
    {
      slug: 'balasana-childs-pose',
      sanskritName: 'Balasana',
      commonNameEn: 'Supported Resting Pose',
      commonNameTa: 'பாலாசனம் (ஓய்வு நிலை)',
      category: PoseCategory.cooldown,
      difficulty: DifficultyTier.restorative,
      defaultDurationSeconds: 90,
      requiredCameraView: CameraView.side,
      requiredLandmarks: ['left_shoulder', 'left_hip', 'left_knee', 'left_ankle'],
      instructionsEn:
        'Rest hips back toward heels only as far as comfortable, using a folded blanket or cushion for support.',
      instructionsTa: 'வசதியான அளவில் மட்டுமே இடுப்பை பின்னால் கொண்டு சென்று தலையணை ஆதரவுடன் ஓய்வெடுக்கவும்.',
      breathingCueEn: 'Slow, unforced nasal breathing into the back ribs.',
      breathingCueTa: 'முதுகுப் பகுதியில் மெதுவான இயல்பான சுவாசத்தை உணரவும்.',
      muscles: [
        {
          muscleRegionId: 'latissimus_dorsi',
          muscleNameEn: 'Upper Back & Lats',
          muscleNameTa: 'மேல் முதுகு தசை',
          involvementRole: MuscleInvolvementRole.primary,
        },
        {
          muscleRegionId: 'gluteus_maximus',
          muscleNameEn: 'Glutes',
          muscleNameTa: 'இடுப்பு தசை',
          involvementRole: MuscleInvolvementRole.secondary,
        },
      ],
      defaultConstraint: {
        jointName: 'knee_flexion_comfort',
        landmarkTriplet: ['left_hip', 'left_knee', 'left_ankle'],
        minAngleDeg: 35,
        maxAngleDeg: 110,
        amberToleranceDeg: 15,
        minVisibility: 0.5,
        cueEn: 'Add cushion support under hips or stop if knee discomfort arises.',
        cueTa: 'முழங்கால் அசௌகரியம் இருந்தால் தலையணை ஆதரவு வைக்கவும் அல்லது நிறுத்தவும்.',
      },
      variant: {
        slug: 'supported-childs-pose-bolster',
        titleEn: 'Forward Desk Rest (Chair Supported)',
        titleTa: 'நாற்காலி ஆதரவு ஓய்வு நிலை',
        easierLevel: 1,
        substitutionRationale: 'Avoids deep knee flexion while preserving gentle back release.',
        instructionsEn:
          'Sit in a chair and rest forearms comfortably on a table or cushion in front of you.',
        instructionsTa: 'நாற்காலியில் அமர்ந்து முன்கைகளை மேசை அல்லது தலையணையில் சாய்த்து ஓய்வெடுக்கவும்.',
      },
    },
    {
      slug: 'setu-bandha-bridge-gentle',
      sanskritName: 'Setu Bandha Sarvangasana',
      commonNameEn: 'Low Supported Bridge',
      commonNameTa: 'சேது பந்தாசனம் (எளிய பால நிலை)',
      category: PoseCategory.supine,
      difficulty: DifficultyTier.moderate,
      defaultDurationSeconds: 60,
      requiredCameraView: CameraView.side,
      requiredLandmarks: ['left_shoulder', 'left_hip', 'left_knee', 'left_ankle'],
      instructionsEn:
        'Lie supine with knees bent and feet flat; lift hips only a few inches if comfortable, avoiding neck strain.',
      instructionsTa:
        'மல்லாந்து படுத்து முழங்கால்களை மடக்கி, கழுத்தில் அழுத்தமின்றி இடுப்பை சிறிதளவு மட்டும் உயர்த்தவும்.',
      breathingCueEn: 'Exhale gently while lowering the spine one segment at a time.',
      breathingCueTa: 'மூச்சை மெதுவாக விட்டவாறு முதுகை தரையில் இறக்கவும்.',
      muscles: [
        {
          muscleRegionId: 'gluteus_maximus',
          muscleNameEn: 'Gluteus Maximus',
          muscleNameTa: 'இடுப்பு தசை',
          involvementRole: MuscleInvolvementRole.primary,
        },
        {
          muscleRegionId: 'hamstrings',
          muscleNameEn: 'Hamstrings',
          muscleNameTa: 'பின் தொடை தசை',
          involvementRole: MuscleInvolvementRole.secondary,
        },
      ],
      defaultConstraint: {
        jointName: 'supine_hip_extension',
        landmarkTriplet: ['left_shoulder', 'left_hip', 'left_knee'],
        minAngleDeg: 145,
        maxAngleDeg: 180,
        amberToleranceDeg: 10,
        minVisibility: 0.55,
        cueEn: 'Keep lift gentle and comfortable; avoid arching the lower back.',
        cueTa: 'இடுப்பை மிக அதிகமாக உயர்த்தாமல் வசதியான அளவில் நிறுத்தவும்.',
      },
      variant: {
        slug: 'supine-pelvic-tilt',
        titleEn: 'Supine Gentle Pelvic Tilt',
        titleTa: 'எளிய இடுப்பு சமநிலை அசைவு',
        easierLevel: 1,
        substitutionRationale: 'Keeps pelvis grounded for sensitive lower backs.',
        instructionsEn: 'Keep hips resting on the mat and perform tiny, breath-led pelvic tilts.',
        instructionsTa: 'இடுப்பை பாயில் வைத்தபடியே சுவாசத்துடன் மிக மென்மையாக அசைக்கவும்.',
      },
    },
  ];

  const posesBySlug = new Map<string, string>();
  for (const poseSeed of poseSeeds) {
    const pose = await prisma.pose.upsert({
      where: { slug: poseSeed.slug },
      update: {
        sanskritName: poseSeed.sanskritName,
        commonNameEn: poseSeed.commonNameEn,
        commonNameTa: poseSeed.commonNameTa,
        category: poseSeed.category,
        difficulty: poseSeed.difficulty,
        defaultDurationSeconds: poseSeed.defaultDurationSeconds,
        requiredCameraView: poseSeed.requiredCameraView,
        requiredLandmarks: poseSeed.requiredLandmarks,
        instructionsEn: poseSeed.instructionsEn,
        instructionsTa: poseSeed.instructionsTa,
        breathingCueEn: poseSeed.breathingCueEn,
        breathingCueTa: poseSeed.breathingCueTa,
        provenanceSource: 'DEMO_STARTER_CATALOG_V1',
        provenanceStatus: ReviewStatus.demo_only,
        isDemoSeed: true,
        isEnabled: true,
      },
      create: {
        slug: poseSeed.slug,
        sanskritName: poseSeed.sanskritName,
        commonNameEn: poseSeed.commonNameEn,
        commonNameTa: poseSeed.commonNameTa,
        category: poseSeed.category,
        difficulty: poseSeed.difficulty,
        defaultDurationSeconds: poseSeed.defaultDurationSeconds,
        requiredCameraView: poseSeed.requiredCameraView,
        requiredLandmarks: poseSeed.requiredLandmarks,
        instructionsEn: poseSeed.instructionsEn,
        instructionsTa: poseSeed.instructionsTa,
        breathingCueEn: poseSeed.breathingCueEn,
        breathingCueTa: poseSeed.breathingCueTa,
        provenanceSource: 'DEMO_STARTER_CATALOG_V1',
        provenanceStatus: ReviewStatus.demo_only,
        isDemoSeed: true,
        isEnabled: true,
      },
    });
    posesBySlug.set(poseSeed.slug, pose.id);

    for (const muscle of poseSeed.muscles) {
      await prisma.poseMuscle.upsert({
        where: {
          poseId_muscleRegionId: {
            poseId: pose.id,
            muscleRegionId: muscle.muscleRegionId,
          },
        },
        update: {
          muscleNameEn: muscle.muscleNameEn,
          muscleNameTa: muscle.muscleNameTa,
          involvementRole: muscle.involvementRole,
        },
        create: {
          poseId: pose.id,
          ...muscle,
        },
      });
    }

    await prisma.defaultPoseConstraint.upsert({
      where: {
        poseId_jointName: {
          poseId: pose.id,
          jointName: poseSeed.defaultConstraint.jointName,
        },
      },
      update: {
        ...poseSeed.defaultConstraint,
        provenanceSource: 'DEMO_GENERIC_POSTURE_CUE_V1',
        reviewStatus: ReviewStatus.demo_only,
      },
      create: {
        poseId: pose.id,
        ...poseSeed.defaultConstraint,
        provenanceSource: 'DEMO_GENERIC_POSTURE_CUE_V1',
        reviewStatus: ReviewStatus.demo_only,
      },
    });

    await prisma.poseVariant.upsert({
      where: {
        parentPoseId_slug: {
          parentPoseId: pose.id,
          slug: poseSeed.variant.slug,
        },
      },
      update: {
        ...poseSeed.variant,
        isDemoSeed: true,
        isEnabled: true,
      },
      create: {
        parentPoseId: pose.id,
        ...poseSeed.variant,
        isDemoSeed: true,
        isEnabled: true,
      },
    });
  }

  // 3. Safety Rules (unreviewed rules MUST remain disabled in production / marked demo_only)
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
        'Synthetic non-clinical demonstration rule advising seated/chair variant when knee discomfort is selected. Not clinically validated.',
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
        'Synthetic non-clinical demonstration rule advising seated/chair variant when knee discomfort is selected. Not clinically validated.',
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

  // 4. Contraindications & Condition Constraints linked to Demo Rules
  const kneeId = conditionsBySlug.get('knee-arthritis');
  const pregnancyId = conditionsBySlug.get('pregnancy');
  const postSurgeryId = conditionsBySlug.get('post-surgery-recovery');
  const childsPoseId = posesBySlug.get('balasana-childs-pose');
  const catCowId = posesBySlug.get('marjaryasana-cat-cow');
  const bridgeId = posesBySlug.get('setu-bandha-bridge-gentle');

  if (kneeId && childsPoseId) {
    await prisma.contraindication.upsert({
      where: { poseId_conditionId: { poseId: childsPoseId, conditionId: kneeId } },
      update: {
        safetyRuleId: demoRule.id,
        suitability: ConditionSuitability.caution_modify,
        avoidTag: 'deep_knee_flexion',
        rationale: 'Demo rule: use chair-supported rest variant instead of deep kneeling.',
      },
      create: {
        poseId: childsPoseId,
        conditionId: kneeId,
        safetyRuleId: demoRule.id,
        suitability: ConditionSuitability.caution_modify,
        avoidTag: 'deep_knee_flexion',
        rationale: 'Demo rule: use chair-supported rest variant instead of deep kneeling.',
      },
    });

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

  if (kneeId && catCowId) {
    await prisma.contraindication.upsert({
      where: { poseId_conditionId: { poseId: catCowId, conditionId: kneeId } },
      update: {
        safetyRuleId: demoRule.id,
        suitability: ConditionSuitability.caution_modify,
        avoidTag: 'kneeling_load',
        rationale: 'Demo rule: prefer seated Cat-Cow variant to offload kneeling knees.',
      },
      create: {
        poseId: catCowId,
        conditionId: kneeId,
        safetyRuleId: demoRule.id,
        suitability: ConditionSuitability.caution_modify,
        avoidTag: 'kneeling_load',
        rationale: 'Demo rule: prefer seated Cat-Cow variant to offload kneeling knees.',
      },
    });
  }

  if (pregnancyId && bridgeId) {
    await prisma.contraindication.upsert({
      where: { poseId_conditionId: { poseId: bridgeId, conditionId: pregnancyId } },
      update: {
        safetyRuleId: clearanceRule.id,
        suitability: ConditionSuitability.needs_clinician_review,
        avoidTag: 'supine_pregnancy_review',
        rationale: 'Requires explicit clinician guidance before supine exercises during pregnancy.',
      },
      create: {
        poseId: bridgeId,
        conditionId: pregnancyId,
        safetyRuleId: clearanceRule.id,
        suitability: ConditionSuitability.needs_clinician_review,
        avoidTag: 'supine_pregnancy_review',
        rationale: 'Requires explicit clinician guidance before supine exercises during pregnancy.',
      },
    });
  }

  if (postSurgeryId && bridgeId) {
    await prisma.contraindication.upsert({
      where: { poseId_conditionId: { poseId: bridgeId, conditionId: postSurgeryId } },
      update: {
        safetyRuleId: clearanceRule.id,
        suitability: ConditionSuitability.needs_clinician_review,
        avoidTag: 'post_surgery_clearance',
        rationale: 'Requires explicit surgeon or physiotherapist clearance after surgery.',
      },
      create: {
        poseId: bridgeId,
        conditionId: postSurgeryId,
        safetyRuleId: clearanceRule.id,
        suitability: ConditionSuitability.needs_clinician_review,
        avoidTag: 'post_surgery_clearance',
        rationale: 'Requires explicit surgeon or physiotherapist clearance after surgery.',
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
