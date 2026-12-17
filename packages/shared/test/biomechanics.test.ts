import { describe, expect, it } from 'vitest';
import {
  CalibrationTracker,
  computeJointAngleDeg,
  computeNormalizedDistance,
  computeSignedAngleDeg,
  computeTorsoInclinationDeg,
  evaluatePoseFrameConstraints,
  HoldEligibilityEngine,
  MEDIAPIPE_POSE_LANDMARKS,
  resolveEffectiveConstraint,
  RollingAngleSmoother,
  SafetyInterruptionStateMachine,
  STARTER_POSE_CATALOG,
  type PoseLandmarkPoint,
} from '../src/index.js';

function make33Standing(
  overrides: Record<number, Partial<PoseLandmarkPoint>> = {}
): PoseLandmarkPoint[] {
  const arr: PoseLandmarkPoint[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.95,
    presence: 0.95,
  }));

  arr[MEDIAPIPE_POSE_LANDMARKS.nose] = { x: 0.5, y: 0.14, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_ear] = { x: 0.54, y: 0.14, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_ear] = { x: 0.46, y: 0.14, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_shoulder] = { x: 0.55, y: 0.25, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_shoulder] = { x: 0.45, y: 0.25, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_elbow] = { x: 0.58, y: 0.38, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_elbow] = { x: 0.42, y: 0.38, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_wrist] = { x: 0.59, y: 0.5, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_wrist] = { x: 0.41, y: 0.5, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_hip] = { x: 0.55, y: 0.52, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_hip] = { x: 0.45, y: 0.52, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_knee] = { x: 0.55, y: 0.72, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_knee] = { x: 0.45, y: 0.72, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_ankle] = { x: 0.55, y: 0.9, z: 0, visibility: 0.95 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_ankle] = { x: 0.45, y: 0.9, z: 0, visibility: 0.95 };

  for (const [idxStr, patch] of Object.entries(overrides)) {
    const idx = Number(idxStr);
    arr[idx] = { ...arr[idx]!, ...patch };
  }
  return arr;
}

describe('@yoga/shared Step 07 biomechanics engine & safety interruption state machine', () => {
  it('computes exact joint angles, torso tilt, signed angles, and normalized distance ratios', () => {
    expect(MEDIAPIPE_POSE_LANDMARKS.left_shoulder).toBe(11);
    expect(MEDIAPIPE_POSE_LANDMARKS.right_shoulder).toBe(12);
    expect(MEDIAPIPE_POSE_LANDMARKS.left_hip).toBe(23);
    expect(MEDIAPIPE_POSE_LANDMARKS.right_ankle).toBe(28);

    // Exact 90 deg right angle at B=(0.5, 0.5)
    const rightAngle = computeJointAngleDeg(
      { x: 0.5, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.8, y: 0.5, visibility: 0.9 }
    );
    expect(rightAngle.available).toBe(true);
    if (rightAngle.available) {
      expect(rightAngle.angleDeg).toBeCloseTo(90, 2);
    }

    // Exact 180 deg straight line
    const straight = computeJointAngleDeg(
      { x: 0.5, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.5, y: 0.8, visibility: 0.9 }
    );
    expect(straight.available).toBe(true);
    if (straight.available) {
      expect(straight.angleDeg).toBeCloseTo(180, 2);
    }

    // Upright vertical torso inclination ~ 0 deg
    const tilt = computeTorsoInclinationDeg(
      { x: 0.5, y: 0.25, visibility: 0.9 },
      { x: 0.5, y: 0.55, visibility: 0.9 }
    );
    expect(tilt.available).toBe(true);
    if (tilt.available) {
      expect(tilt.angleDeg).toBeCloseTo(0, 2);
    }

    // Signed angle & normalized distance ratio
    const signed = computeSignedAngleDeg(
      { x: 0.5, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.8, y: 0.5, visibility: 0.9 }
    );
    expect(signed.available).toBe(true);

    const ratio = computeNormalizedDistance(
      { x: 0.4, y: 0.2, visibility: 0.9 },
      { x: 0.6, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.6, visibility: 0.9 }
    );
    expect(ratio.available).toBe(true);
    if (ratio.available) {
      expect(ratio.value).toBeCloseTo(0.5, 5);
    }
  });

  it('returns unavailable cleanly on degenerate, NaN, missing, or low-visibility landmarks', () => {
    const degenerate = computeJointAngleDeg(
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.7, y: 0.5, visibility: 0.9 }
    );
    expect(degenerate).toEqual({ available: false, reason: 'degenerate_vector' });

    const nanLandmark = computeJointAngleDeg(
      { x: Number.NaN, y: 0.2, visibility: 0.9 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.5, y: 0.8, visibility: 0.9 }
    );
    expect(nanLandmark).toEqual({ available: false, reason: 'missing_landmark' });

    const lowVis = computeJointAngleDeg(
      { x: 0.5, y: 0.2, visibility: 0.3 },
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.5, y: 0.8, visibility: 0.9 },
      { minVisibility: 0.55 }
    );
    expect(lowVis).toEqual({ available: false, reason: 'low_visibility' });
  });

  it('smooths valid frames, suppresses flicker, and clears stale history after tracking loss', () => {
    const smoother = new RollingAngleSmoother({ windowSize: 5, resetAfterMissingFrames: 3 });

    const angles = [170, 174, 168, 172, 176];
    let lastAvg: number | null = null;
    for (const ang of angles) {
      const res = smoother.update('tadasana:torso', {
        available: true,
        angleDeg: ang,
        minPointVisibility: 0.95,
      });
      lastAvg = res.smoothedAngleDeg;
      expect(res.trackingStatus).toBe('good');
    }
    expect(lastAvg).toBeCloseTo(172, 1);

    // 2 low-visibility frames: history retained temporarily but output stays unavailable
    expect(
      smoother.update('tadasana:torso', { available: false, reason: 'low_visibility' })
    ).toEqual({
      smoothedAngleDeg: null,
      rawAngleDeg: null,
      sampleCount: 5,
      trackingStatus: 'low_visibility',
    });
    smoother.update('tadasana:torso', { available: false, reason: 'low_visibility' });

    // 3rd missing frame resets stale history cleanly!
    const lost = smoother.update('tadasana:torso', { available: false, reason: 'low_visibility' });
    expect(lost).toEqual({
      smoothedAngleDeg: null,
      rawAngleDeg: null,
      sampleCount: 0,
      trackingStatus: 'tracking_lost',
    });

    // Fresh recovery starts from 1 sample (never polluted by old 172 deg buffer)
    const recovered = smoother.update('tadasana:torso', {
      available: true,
      angleDeg: 140,
      minPointVisibility: 0.9,
    });
    expect(recovered.sampleCount).toBe(1);
    expect(recovered.smoothedAngleDeg).toBe(140);
  });

  it('evaluates green/amber/red rules, suppresses unreviewed condition overlays, and requires 500ms hold stability', () => {
    const mountain = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const constraint = mountain.defaultConstraints[0]!;

    // Unreviewed condition overlay MUST NOT apply!
    const withUnreviewed = resolveEffectiveConstraint(constraint, null, [
      {
        conditionSlug: 'lower-back-pain',
        jointName: constraint.jointName,
        overrideMinAngleDeg: 120,
        overrideMaxAngleDeg: 140,
        reviewStatus: 'demo_only',
        enabledInProduction: true,
      },
    ]);
    expect(withUnreviewed.minAngleDeg).toBe(constraint.minAngleDeg);
    expect(withUnreviewed.isClinicalValidated).toBe(false);

    // Reviewed + enabled condition overlay DOES apply
    const withReviewed = resolveEffectiveConstraint(constraint, null, [
      {
        conditionSlug: 'lower-back-pain',
        jointName: constraint.jointName,
        overrideMinAngleDeg: 155,
        overrideMaxAngleDeg: 180,
        reviewStatus: 'reviewed',
        enabledInProduction: true,
      },
    ]);
    expect(withReviewed.minAngleDeg).toBe(155);
    expect(withReviewed.isClinicalValidated).toBe(true);

    const smoother = new RollingAngleSmoother({ windowSize: 5 });
    const calibration = new CalibrationTracker(3);
    const hold = new HoldEligibilityEngine({ stabilityDelayMs: 500 });

    const goodPose = make33Standing();
    for (let i = 0; i < 3; i++) {
      const evalRes = evaluatePoseFrameConstraints(mountain, goodPose, smoother);
      expect(evalRes.overallFormStatus).toBe('green');
      const cal = calibration.update(goodPose);
      if (i === 2) expect(cal.status).toBe('calibrated');
    }

    // 250ms valid -> hold not yet eligible (< 500ms)
    const step1 = hold.step(250, 'green', false);
    expect(step1.holdEligible).toBe(false);
    expect(step1.accumulatedHoldMs).toBe(0);

    // +300ms valid -> reaches 550ms >= 500ms stability -> hold timer starts accumulating
    const step2 = hold.step(300, 'green', false);
    expect(step2.holdEligible).toBe(true);
    expect(step2.accumulatedHoldMs).toBe(300);

    // Missing/unavailable frame pauses hold and reduces coverage, NEVER inflating score!
    const step3 = hold.step(550, 'unavailable', false);
    expect(step3.timerActive).toBe(false);
    expect(step3.accumulatedHoldMs).toBe(300);
    expect(step3.coveragePct).toBe(50);
    expect(step3.descriptiveConsistencyScore).toBe(100);
  });

  it('triggers safety interruption with variant offer and never auto-resumes until explicit user action', () => {
    const mountain = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const machine = new SafetyInterruptionStateMachine({ redThresholdMs: 2000 });

    // Sustained red frames trigger interruption
    expect(machine.observeFrame(1200, 'red', mountain).state).toBe('active');
    const interrupted = machine.observeFrame(900, 'red', mountain);
    expect(interrupted.state).toBe('interrupted');
    expect(interrupted.requiresExplicitUserAction).toBe(true);
    expect(interrupted.offeredVariant?.slug).toBe('chair-supported-mountain');

    // Subsequent green frames MUST NOT auto-resume!
    const stillPaused = machine.observeFrame(5000, 'green', mountain);
    expect(stillPaused.state).toBe('interrupted');

    // Only explicit user action resumes
    const resumed = machine.resumeExplicitly();
    expect(resumed.state).toBe('active');
    expect(resumed.requiresExplicitUserAction).toBe(false);
  });
});
