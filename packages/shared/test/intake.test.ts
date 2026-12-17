import { describe, expect, it } from 'vitest';
import {
  evaluateSafetyGate,
  IntakeSubmissionSchema,
  OnboardingInputSchema,
  RED_FLAG_DEFINITIONS,
} from '../src/index.js';

function allNegativeRedFlags() {
  return RED_FLAG_DEFINITIONS.map((def) => ({ flagCode: def.code, positive: false }));
}

describe('@yoga/shared intake & deterministic safety gate', () => {
  it('validates onboarding input bounds', () => {
    const valid = OnboardingInputSchema.parse({
      displayName: 'Ananya',
      ageRange: '30-44',
      preferredLanguage: 'ta',
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: true,
      dataProcessingConsentGranted: true,
    });
    expect(valid.preferredLanguage).toBe('ta');

    expect(
      OnboardingInputSchema.safeParse({
        displayName: 'A',
        ageRange: '30-44',
        preferredLanguage: 'en',
        units: 'metric',
        reducedMotion: false,
        highContrast: false,
        cameraConsentGranted: false,
        dataProcessingConsentGranted: true,
      }).success
    ).toBe(false);
  });

  it('requires non-medical clearance acknowledgment and all red-flag answers on submit', () => {
    const missingAck = IntakeSubmissionSchema.safeParse({
      primaryGoal: 'mobility_comfort',
      selectedConditions: ['lower-back-pain'],
      currentPainRating: 3,
      movementLimitations: [],
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeRedFlags(),
      nonMedicalClearanceAcknowledged: false,
    });
    expect(missingAck.success).toBe(false);
  });

  it('blocks planning when any red flag is positive and flags urgent emergency appropriately', () => {
    const redFlags = allNegativeRedFlags().map((f) =>
      f.flagCode === 'chest_pain_or_breathlessness' ? { ...f, positive: true } : f
    );

    const res = evaluateSafetyGate({
      selectedConditions: ['stress-relief'],
      currentPainRating: 2,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags,
    });

    expect(res.eligibleForPlanning).toBe(false);
    expect(res.gateStatus).toBe('blocked_red_flag');
    expect(res.urgentEmergency).toBe(true);
    expect(res.positiveRedFlags).toContain('chest_pain_or_breathlessness');
  });

  it('blocks pregnancy or post-surgery without clinician clearance', () => {
    const blocked = evaluateSafetyGate({
      selectedConditions: ['pregnancy'],
      currentPainRating: 2,
      isPregnant: true,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeRedFlags(),
    });

    expect(blocked.eligibleForPlanning).toBe(false);
    expect(blocked.gateStatus).toBe('blocked_clinician_clearance');

    const cleared = evaluateSafetyGate({
      selectedConditions: ['pregnancy'],
      currentPainRating: 2,
      isPregnant: true,
      isPostSurgery: false,
      clinicianClearanceConfirmed: true,
      redFlags: allNegativeRedFlags(),
    });

    expect(cleared.eligibleForPlanning).toBe(true);
    expect(cleared.gateStatus).toBe('eligible_with_precautions');
  });

  it('blocks severe pain ratings (8-10/10) conservatively', () => {
    const res = evaluateSafetyGate({
      selectedConditions: ['lower-back-pain'],
      currentPainRating: 8,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeRedFlags(),
    });

    expect(res.eligibleForPlanning).toBe(false);
    expect(res.gateStatus).toBe('blocked_high_pain');
  });
});
