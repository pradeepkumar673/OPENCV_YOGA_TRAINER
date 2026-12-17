import { z } from 'zod';

export const CONSENT_VERSIONS = {
  camera: '1.0.0',
  dataProcessing: '1.0.0',
  clinicianClearanceAck: '1.0.0',
} as const;

export const AgeRangeSchema = z.enum([
  '18-29',
  '30-44',
  '45-59',
  '60-74',
  '75+',
  'prefer_not_to_say',
]);

export const PrimaryGoalSchema = z.enum([
  'mobility_comfort',
  'stress_calm',
  'gentle_strength',
  'posture_awareness',
]);

export const MovementLimitationSchema = z.enum([
  'avoid_kneeling',
  'avoid_floor_transitions',
  'limited_overhead_reach',
  'balance_support_needed',
  'seated_preferred',
]);

export const ConditionSlugSchema = z.enum([
  'lower-back-pain',
  'knee-arthritis',
  'pregnancy',
  'post-surgery-recovery',
  'stress-relief',
]);

export const RedFlagCodeSchema = z.enum([
  'chest_pain_or_breathlessness',
  'sudden_neuro_deficit',
  'severe_dizziness_fainting',
  'acute_radiating_pain',
  'recent_trauma_or_fever',
]);

export interface RedFlagDefinition {
  code: z.infer<typeof RedFlagCodeSchema>;
  labelEn: string;
  labelTa: string;
  detailEn: string;
  detailTa: string;
  urgentEmergency: boolean;
  reviewStatus: 'demo_only';
}

export const RED_FLAG_DEFINITIONS: readonly RedFlagDefinition[] = [
  {
    code: 'chest_pain_or_breathlessness',
    labelEn: 'Chest pain, pressure, or sudden unexplained breathlessness',
    labelTa: 'மார்பு வலி, அழுத்தம் அல்லது திடீர் மூச்சுத்திணறல்',
    detailEn:
      'Any unexplained chest discomfort or unusual shortness of breath at rest or light activity.',
    detailTa: 'ஓய்வில் அல்லது சிறிய இயக்கத்தில் ஏற்படும் மார்பு அசௌகரியம்.',
    urgentEmergency: true,
    reviewStatus: 'demo_only',
  },
  {
    code: 'sudden_neuro_deficit',
    labelEn: 'Sudden numbness, tingling, or new weakness in legs, feet, or arms',
    labelTa: 'கை, கால்களில் திடீர் மரத்துப்போதல் அல்லது புதிய பலவீனம்',
    detailEn: 'New loss of sensation, pins-and-needles, or difficulty bearing weight.',
    detailTa: 'திடீர் உணர்வின்மை அல்லது எடை தாங்க முடியாத நிலை.',
    urgentEmergency: true,
    reviewStatus: 'demo_only',
  },
  {
    code: 'severe_dizziness_fainting',
    labelEn: 'Recent fainting, severe dizziness, or loss of balance',
    labelTa: 'சமீபத்திய மயக்கம், கடுமையான தலைச்சுற்றல் அல்லது சமநிலை இழப்பு',
    detailEn: 'Spinning sensation, near-fainting, or unsteadiness when standing.',
    detailTa: 'நிற்கும்போது ஏற்படும் தலைச்சுற்றல் அல்லது தள்ளாட்டம்.',
    urgentEmergency: true,
    reviewStatus: 'demo_only',
  },
  {
    code: 'acute_radiating_pain',
    labelEn: 'Sharp, severe, or worsening pain radiating down an arm or leg',
    labelTa: 'கை அல்லது காலில் பரவும் கூர்மையான அல்லது அதிகரிக்கும் வலி',
    detailEn: 'Pain that shoots or intensifies rapidly with small movements.',
    detailTa: 'சிறிய அசைவிலும் வேகமாக அதிகரிக்கும் வலி.',
    urgentEmergency: false,
    reviewStatus: 'demo_only',
  },
  {
    code: 'recent_trauma_or_fever',
    labelEn: 'Recent fall, unhealed fracture, or unexplained fever',
    labelTa: 'சமீபத்திய வீழ்ச்சி, எலும்பு முறிவு அல்லது காரணமற்ற காய்ச்சல்',
    detailEn: 'Recent physical trauma or systemic illness not yet cleared for movement.',
    detailTa: 'இன்னும் மருத்துவ அனுமதி பெறாத காயம் அல்லது காய்ச்சல்.',
    urgentEmergency: false,
    reviewStatus: 'demo_only',
  },
] as const;

export const INTAKE_CONDITION_OPTIONS = [
  {
    slug: 'lower-back-pain' as const,
    labelEn: 'Lower-back stiffness or discomfort',
    labelTa: 'கீழ் முதுகு வலி / இறுக்கம்',
    requiresClinicianClearance: false,
  },
  {
    slug: 'knee-arthritis' as const,
    labelEn: 'Knee discomfort or stiffness',
    labelTa: 'முழங்கால் வலி / உணர்திறன்',
    requiresClinicianClearance: false,
  },
  {
    slug: 'pregnancy' as const,
    labelEn: 'Pregnancy (requires clinician clearance)',
    labelTa: 'கர்ப்பகாலம் (மருத்துவர் அனுமதி அவசியம்)',
    requiresClinicianClearance: true,
  },
  {
    slug: 'post-surgery-recovery' as const,
    labelEn: 'Post-surgery recovery (requires clinician clearance)',
    labelTa: 'அறுவை சிகிச்சைக்குப் பிந்தைய மீட்பு (மருத்துவர் அனுமதி அவசியம்)',
    requiresClinicianClearance: true,
  },
  {
    slug: 'stress-relief' as const,
    labelEn: 'Stress, tension & breath relaxation',
    labelTa: 'மன அழுத்தக் குறைப்பு மற்றும் சுவாசம்',
    requiresClinicianClearance: false,
  },
] as const;

export const OnboardingInputSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(100),
  ageRange: AgeRangeSchema,
  preferredLanguage: z.enum(['en', 'ta']),
  units: z.enum(['metric', 'imperial']),
  reducedMotion: z.boolean(),
  highContrast: z.boolean(),
  cameraConsentGranted: z.boolean(),
  dataProcessingConsentGranted: z.boolean(),
});

export const ConsentUpdateInputSchema = z.object({
  consentType: z.enum(['camera', 'data_processing', 'clinician_clearance_ack']),
  granted: z.boolean(),
  consentVersion: z.string().trim().min(1).max(32).optional(),
});

export const RedFlagAnswerSchema = z.object({
  flagCode: RedFlagCodeSchema,
  positive: z.boolean(),
});

export const IntakeDraftSchema = z.object({
  primaryGoal: PrimaryGoalSchema.default('mobility_comfort'),
  selectedConditions: z.array(ConditionSlugSchema).default([]),
  currentPainRating: z.number().int().min(0).max(10).default(0),
  movementLimitations: z.array(MovementLimitationSchema).default([]),
  isPregnant: z.boolean().default(false),
  isPostSurgery: z.boolean().default(false),
  clinicianClearanceConfirmed: z.boolean().default(false),
  limitationNote: z.string().trim().max(240).optional(),
  redFlags: z.array(RedFlagAnswerSchema).default([]),
  nonMedicalClearanceAcknowledged: z.boolean().default(false),
});

export const IntakeFormSchema = z.object({
  primaryGoal: PrimaryGoalSchema,
  selectedConditions: z.array(ConditionSlugSchema),
  currentPainRating: z.number().int().min(0).max(10),
  movementLimitations: z.array(MovementLimitationSchema),
  isPregnant: z.boolean(),
  isPostSurgery: z.boolean(),
  clinicianClearanceConfirmed: z.boolean(),
  limitationNote: z.string().trim().max(240).optional(),
  redFlags: z
    .array(RedFlagAnswerSchema)
    .length(RED_FLAG_DEFINITIONS.length, 'Please answer every red-flag screening question.'),
  nonMedicalClearanceAcknowledged: z.boolean().refine((val) => val === true, {
    message: 'Please acknowledge that this questionnaire is not medical clearance.',
  }),
});

export const IntakeSubmissionSchema = IntakeDraftSchema.extend({
  nonMedicalClearanceAcknowledged: z.literal(true, {
    errorMap: () => ({
      message: 'Please acknowledge that this questionnaire is not medical clearance.',
    }),
  }),
  redFlags: z
    .array(RedFlagAnswerSchema)
    .length(RED_FLAG_DEFINITIONS.length, 'Please answer every red-flag screening question.'),
});

export const SafetyGateStatusSchema = z.enum([
  'eligible_with_precautions',
  'blocked_red_flag',
  'blocked_clinician_clearance',
  'blocked_high_pain',
]);

export const SafetyGateEvaluationSchema = z.object({
  eligibleForPlanning: z.boolean(),
  gateStatus: SafetyGateStatusSchema,
  urgentEmergency: z.boolean(),
  requiresClinicianClearance: z.boolean(),
  positiveRedFlags: z.array(RedFlagCodeSchema),
  reasons: z.array(z.string()),
  escalationMessageEn: z.string(),
  escalationMessageTa: z.string(),
  disclaimer: z.string(),
});

export type OnboardingInput = z.infer<typeof OnboardingInputSchema>;
export type ConsentUpdateInput = z.infer<typeof ConsentUpdateInputSchema>;
export type IntakeDraftInput = z.infer<typeof IntakeDraftSchema>;
export type IntakeSubmissionInput = z.infer<typeof IntakeFormSchema>;
export type SafetyGateStatus = z.infer<typeof SafetyGateStatusSchema>;
export type SafetyGateEvaluation = z.infer<typeof SafetyGateEvaluationSchema>;

/**
 * Deterministic safety gate evaluator.
 * Must NEVER be overridden by frontend-only state or LLM output.
 */
export function evaluateSafetyGate(
  intake: Pick<
    IntakeDraftInput,
    | 'selectedConditions'
    | 'currentPainRating'
    | 'isPregnant'
    | 'isPostSurgery'
    | 'clinicianClearanceConfirmed'
    | 'redFlags'
  >
): SafetyGateEvaluation {
  const positiveRedFlags = intake.redFlags
    .filter((answer) => answer.positive)
    .map((answer) => answer.flagCode);

  const urgentEmergency = positiveRedFlags.some(
    (code) => RED_FLAG_DEFINITIONS.find((def) => def.code === code)?.urgentEmergency === true
  );

  const requiresClinicianClearance =
    intake.isPregnant ||
    intake.isPostSurgery ||
    intake.selectedConditions.includes('pregnancy') ||
    intake.selectedConditions.includes('post-surgery-recovery');

  const disclaimer =
    'Completing this intake is not medical clearance. This is an educational wellness prototype; stop immediately for sharp pain, dizziness, numbness, or breathlessness.';

  if (positiveRedFlags.length > 0) {
    return {
      eligibleForPlanning: false,
      gateStatus: 'blocked_red_flag',
      urgentEmergency,
      requiresClinicianClearance,
      positiveRedFlags,
      reasons: [
        'One or more red-flag screening items were answered positively.',
        ...(urgentEmergency
          ? [
              'Urgent symptom indicator selected: seek prompt medical attention or contact local emergency services if symptoms are acute or severe.',
            ]
          : []),
      ],
      escalationMessageEn: urgentEmergency
        ? 'Automated session planning is paused for your safety. Because you reported an urgent symptom indicator, please seek prompt medical care or contact local emergency services if symptoms are acute or worsening.'
        : 'Automated session planning is paused for your safety. Please consult a qualified physician or physiotherapist before starting movement practice.',
      escalationMessageTa: urgentEmergency
        ? 'உங்கள் பாதுகாப்பிற்காக அமர்வு திட்டமிடல் நிறுத்தப்பட்டுள்ளது. அவசர அறிகுறி உள்ளதால் உடனடியாக மருத்துவ உதவியை நாடவும்.'
        : 'உங்கள் பாதுகாப்பிற்காக அமர்வு திட்டமிடல் நிறுத்தப்பட்டுள்ளது. பயிற்சி தொடங்கும் முன் தகுதியான மருத்துவர் அல்லது பிசியோதெரபிஸ்டை அணுகவும்.',
      disclaimer,
    };
  }

  if (requiresClinicianClearance && !intake.clinicianClearanceConfirmed) {
    return {
      eligibleForPlanning: false,
      gateStatus: 'blocked_clinician_clearance',
      urgentEmergency: false,
      requiresClinicianClearance: true,
      positiveRedFlags: [],
      reasons: [
        'Pregnancy or post-surgery recovery requires explicit clinician clearance confirmation before personalised session planning.',
      ],
      escalationMessageEn:
        'Automated personalised planning is paused until a qualified clinician or physiotherapist has cleared you for gentle movement.',
      escalationMessageTa:
        'கர்ப்பகாலம் அல்லது அறுவை சிகிச்சைக்குப் பிந்தைய நிலையில் மருத்துவரின் அனுமதி உறுதிசெய்யப்படும் வரை தனிப்பயன் திட்டம் நிறுத்தி வைக்கப்பட்டுள்ளது.',
      disclaimer,
    };
  }

  if (intake.currentPainRating >= 8) {
    return {
      eligibleForPlanning: false,
      gateStatus: 'blocked_high_pain',
      urgentEmergency: false,
      requiresClinicianClearance,
      positiveRedFlags: [],
      reasons: [
        'Current pain rating is 8–10/10 (severe). Automated session generation is paused to avoid aggravating acute pain.',
      ],
      escalationMessageEn:
        'Because your current pain rating is severe (8–10/10), please rest and consult a qualified healthcare professional rather than starting a guided exercise session.',
      escalationMessageTa:
        'தற்போதைய வலி அளவு அதிகமாக (8–10/10) உள்ளதால் ஓய்வெடுத்து மருத்துவ ஆலோசனை பெறவும்.',
      disclaimer,
    };
  }

  return {
    eligibleForPlanning: true,
    gateStatus: 'eligible_with_precautions',
    urgentEmergency: false,
    requiresClinicianClearance,
    positiveRedFlags: [],
    reasons: [],
    escalationMessageEn:
      'Eligible for conservative, condition-aware wellness planning. Always move within a pain-free range.',
    escalationMessageTa:
      'மென்மையான நலப் பயிற்சி திட்டத்திற்கு தகுதியானது. வலியில்லாத அளவில் மட்டுமே பயிற்சி செய்யவும்.',
    disclaimer,
  };
}
