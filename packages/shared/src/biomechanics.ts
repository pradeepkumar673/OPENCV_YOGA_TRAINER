import type { PoseConstraintDto, PoseDto, PoseVariantDto } from './poses.js';

export interface PoseLandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
  presence?: number;
}

/**
 * Explicit BlazePose 33-landmark index map.
 * Mirror-preview note: Horizontal canvas mirroring flips screen pixels (`1 - x`) only for user display.
 * MediaPipe always assigns anatomical left (`11`, `23`, `25`, `27`) and anatomical right (`12`, `24`, `26`, `28`)
 * relative to the person in the frame, keeping angle measurements mirror-invariant.
 */
export const MEDIAPIPE_POSE_LANDMARKS = {
  nose: 0,
  left_eye_inner: 1,
  left_eye: 2,
  left_eye_outer: 3,
  right_eye_inner: 4,
  right_eye: 5,
  right_eye_outer: 6,
  left_ear: 7,
  right_ear: 8,
  mouth_left: 9,
  mouth_right: 10,
  left_shoulder: 11,
  right_shoulder: 12,
  left_elbow: 13,
  right_elbow: 14,
  left_wrist: 15,
  right_wrist: 16,
  left_pinky: 17,
  right_pinky: 18,
  left_index: 19,
  right_index: 20,
  left_thumb: 21,
  right_thumb: 22,
  left_hip: 23,
  right_hip: 24,
  left_knee: 25,
  right_knee: 26,
  left_ankle: 27,
  right_ankle: 28,
  left_heel: 29,
  right_heel: 30,
  left_foot_index: 31,
  right_foot_index: 32,
} as const;

export type LandmarkName = keyof typeof MEDIAPIPE_POSE_LANDMARKS;

export const PROPORTION_AND_ANGLE_DISCLAIMER =
  'Camera perspective, distance, and individual body proportions affect estimated angles. These cues describe visual geometry alignment only and are not medical accuracy or injury-risk measurements.';

const MIN_VECTOR_MAGNITUDE = 1e-4;

export function isValidLandmarkPoint(lm: PoseLandmarkPoint | undefined): lm is PoseLandmarkPoint {
  if (!lm) return false;
  const zOk = lm.z === undefined || Number.isFinite(lm.z);
  return (
    Number.isFinite(lm.x) &&
    Number.isFinite(lm.y) &&
    zOk &&
    lm.x >= -0.25 &&
    lm.x <= 1.25 &&
    lm.y >= -0.25 &&
    lm.y <= 1.25
  );
}

export function getLandmarkVisibility(lm: PoseLandmarkPoint | undefined): number {
  if (!isValidLandmarkPoint(lm)) return 0;
  const vis =
    typeof lm.visibility === 'number' && Number.isFinite(lm.visibility) ? lm.visibility : 0.85;
  const pres = typeof lm.presence === 'number' && Number.isFinite(lm.presence) ? lm.presence : vis;
  return Math.max(0, Math.min(1, Math.min(vis, pres)));
}

export function resolveLandmarkByName(
  landmarks: readonly PoseLandmarkPoint[],
  name: string
): { landmark: PoseLandmarkPoint; index: number } | null {
  const index = (MEDIAPIPE_POSE_LANDMARKS as Record<string, number>)[name];
  if (typeof index !== 'number') return null;
  const lm = landmarks[index];
  if (!lm) return null;
  return { landmark: lm, index };
}

export type AngleMeasurementResult =
  | { available: true; angleDeg: number; minPointVisibility: number }
  | { available: false; reason: 'missing_landmark' | 'low_visibility' | 'degenerate_vector' };

export function computeJointAngleDeg(
  a: PoseLandmarkPoint | undefined,
  b: PoseLandmarkPoint | undefined,
  c: PoseLandmarkPoint | undefined,
  options: { minVisibility?: number; use3D?: boolean } = {}
): AngleMeasurementResult {
  const minVisibility = options.minVisibility ?? 0.55;
  if (!isValidLandmarkPoint(a) || !isValidLandmarkPoint(b) || !isValidLandmarkPoint(c)) {
    return { available: false, reason: 'missing_landmark' };
  }

  const minPointVisibility = Math.min(
    getLandmarkVisibility(a),
    getLandmarkVisibility(b),
    getLandmarkVisibility(c)
  );
  if (minPointVisibility < minVisibility) {
    return { available: false, reason: 'low_visibility' };
  }

  const use3D = Boolean(
    options.use3D && a.z !== undefined && b.z !== undefined && c.z !== undefined
  );
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const baz = use3D ? (a.z ?? 0) - (b.z ?? 0) : 0;

  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const bcz = use3D ? (c.z ?? 0) - (b.z ?? 0) : 0;

  const magBA = Math.hypot(bax, bay, baz);
  const magBC = Math.hypot(bcx, bcy, bcz);

  if (magBA < MIN_VECTOR_MAGNITUDE || magBC < MIN_VECTOR_MAGNITUDE) {
    return { available: false, reason: 'degenerate_vector' };
  }

  const dot = bax * bcx + bay * bcy + baz * bcz;
  const cosine = Math.max(-1, Math.min(1, dot / (magBA * magBC)));
  const angleDeg = (Math.acos(cosine) * 180) / Math.PI;

  if (!Number.isFinite(angleDeg)) {
    return { available: false, reason: 'degenerate_vector' };
  }

  return { available: true, angleDeg, minPointVisibility };
}

export function computeSignedAngleDeg(
  a: PoseLandmarkPoint | undefined,
  b: PoseLandmarkPoint | undefined,
  c: PoseLandmarkPoint | undefined,
  minVisibility = 0.55
): AngleMeasurementResult {
  const base = computeJointAngleDeg(a, b, c, { minVisibility });
  if (!base.available || !a || !b || !c) return base;

  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;

  const cross = bax * bcy - bay * bcx;
  const dot = bax * bcx + bay * bcy;
  const angleDeg = (Math.atan2(cross, dot) * 180) / Math.PI;

  return { available: true, angleDeg, minPointVisibility: base.minPointVisibility };
}

export function computeTorsoInclinationDeg(
  shoulder: PoseLandmarkPoint | undefined,
  hip: PoseLandmarkPoint | undefined,
  minVisibility = 0.55
): AngleMeasurementResult {
  if (!isValidLandmarkPoint(shoulder) || !isValidLandmarkPoint(hip)) {
    return { available: false, reason: 'missing_landmark' };
  }
  const minPointVisibility = Math.min(getLandmarkVisibility(shoulder), getLandmarkVisibility(hip));
  if (minPointVisibility < minVisibility) {
    return { available: false, reason: 'low_visibility' };
  }

  // Upward vector from hip toward shoulder; compared against ideal vertical (0, -1)
  const vx = shoulder.x - hip.x;
  const vy = shoulder.y - hip.y;
  const mag = Math.hypot(vx, vy);
  if (mag < MIN_VECTOR_MAGNITUDE) {
    return { available: false, reason: 'degenerate_vector' };
  }

  const cosine = Math.max(-1, Math.min(1, -vy / mag));
  const angleDeg = (Math.acos(cosine) * 180) / Math.PI;
  return { available: true, angleDeg, minPointVisibility };
}

export function computeNormalizedDistance(
  a: PoseLandmarkPoint | undefined,
  b: PoseLandmarkPoint | undefined,
  referenceA?: PoseLandmarkPoint,
  referenceB?: PoseLandmarkPoint,
  minVisibility = 0.55
): { available: true; value: number } | { available: false; reason: string } {
  if (!isValidLandmarkPoint(a) || !isValidLandmarkPoint(b)) {
    return { available: false, reason: 'missing_landmark' };
  }
  if (Math.min(getLandmarkVisibility(a), getLandmarkVisibility(b)) < minVisibility) {
    return { available: false, reason: 'low_visibility' };
  }

  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  if (referenceA && referenceB) {
    if (!isValidLandmarkPoint(referenceA) || !isValidLandmarkPoint(referenceB)) {
      return { available: false, reason: 'missing_reference_landmark' };
    }
    const refDist = Math.hypot(referenceA.x - referenceB.x, referenceA.y - referenceB.y);
    if (refDist < MIN_VECTOR_MAGNITUDE) {
      return { available: false, reason: 'degenerate_reference' };
    }
    return { available: true, value: dist / refDist };
  }

  return { available: true, value: dist };
}

export type FormTrafficLight = 'green' | 'amber' | 'red' | 'unavailable';
export type TrackingQuality = 'good' | 'low_visibility' | 'tracking_lost';

export interface ConditionAngleOverlay {
  conditionSlug: string;
  jointName: string;
  overrideMinAngleDeg?: number;
  overrideMaxAngleDeg?: number;
  reviewStatus: 'draft' | 'demo_only' | 'reviewed';
  enabledInProduction: boolean;
}

export interface JointRuleEvaluation {
  jointName: string;
  landmarkTriplet: string[];
  landmarkIndices: [number, number, number] | null;
  rawAngleDeg: number | null;
  smoothedAngleDeg: number | null;
  targetMinDeg: number;
  targetMaxDeg: number;
  amberToleranceDeg: number;
  status: FormTrafficLight;
  trackingStatus: TrackingQuality;
  issueType: 'aligned' | 'outside_pose_target' | 'missing_or_low_visibility';
  bodyRegionLabel: string;
  reason: string;
  cueEn: string;
  cueTa: string;
  isClinicalValidated: boolean;
  reviewStatus: 'draft' | 'demo_only' | 'reviewed';
}

export class RollingAngleSmoother {
  private readonly windowSize: number;
  private readonly resetAfterMissingFrames: number;
  private readonly buffers = new Map<string, number[]>();
  private readonly missingCounts = new Map<string, number>();

  constructor(options: { windowSize?: number; resetAfterMissingFrames?: number } = {}) {
    this.windowSize = Math.max(5, Math.min(10, Math.round(options.windowSize ?? 6)));
    this.resetAfterMissingFrames = Math.max(1, Math.round(options.resetAfterMissingFrames ?? 3));
  }

  update(
    jointKey: string,
    measurement: AngleMeasurementResult
  ): {
    smoothedAngleDeg: number | null;
    rawAngleDeg: number | null;
    sampleCount: number;
    trackingStatus: TrackingQuality;
  } {
    if (!measurement.available) {
      const missing = (this.missingCounts.get(jointKey) ?? 0) + 1;
      this.missingCounts.set(jointKey, missing);

      if (missing >= this.resetAfterMissingFrames) {
        this.buffers.delete(jointKey);
        return {
          smoothedAngleDeg: null,
          rawAngleDeg: null,
          sampleCount: 0,
          trackingStatus: 'tracking_lost',
        };
      }

      const existing = this.buffers.get(jointKey) ?? [];
      return {
        smoothedAngleDeg: null,
        rawAngleDeg: null,
        sampleCount: existing.length,
        trackingStatus: 'low_visibility',
      };
    }

    this.missingCounts.set(jointKey, 0);
    const prev = this.buffers.get(jointKey) ?? [];
    const next = [...prev, measurement.angleDeg].slice(-this.windowSize);
    this.buffers.set(jointKey, next);

    const avg = next.reduce((sum, val) => sum + val, 0) / next.length;
    return {
      smoothedAngleDeg: Math.round(avg * 10) / 10,
      rawAngleDeg: Math.round(measurement.angleDeg * 10) / 10,
      sampleCount: next.length,
      trackingStatus: 'good',
    };
  }

  reset(): void {
    this.buffers.clear();
    this.missingCounts.clear();
  }
}

export function resolveEffectiveConstraint(
  constraint: PoseConstraintDto,
  activeVariant: PoseVariantDto | null,
  conditionOverlays: readonly ConditionAngleOverlay[] = []
): {
  minAngleDeg: number;
  maxAngleDeg: number;
  isClinicalValidated: boolean;
  reviewStatus: 'draft' | 'demo_only' | 'reviewed';
} {
  let minAngleDeg = constraint.minAngleDeg;
  let maxAngleDeg = constraint.maxAngleDeg;
  let reviewStatus = constraint.reviewStatus;
  let isClinicalValidated = constraint.reviewStatus === 'reviewed';

  if (
    activeVariant?.targetAngleOverrides &&
    activeVariant.targetAngleOverrides.jointName === constraint.jointName
  ) {
    minAngleDeg = activeVariant.targetAngleOverrides.minAngleDeg;
    maxAngleDeg = activeVariant.targetAngleOverrides.maxAngleDeg;
  }

  // Condition overlays apply ONLY when explicitly reviewed & enabledInProduction
  for (const overlay of conditionOverlays) {
    if (
      overlay.jointName === constraint.jointName &&
      overlay.reviewStatus === 'reviewed' &&
      overlay.enabledInProduction
    ) {
      if (typeof overlay.overrideMinAngleDeg === 'number') {
        minAngleDeg = overlay.overrideMinAngleDeg;
      }
      if (typeof overlay.overrideMaxAngleDeg === 'number') {
        maxAngleDeg = overlay.overrideMaxAngleDeg;
      }
      reviewStatus = 'reviewed';
      isClinicalValidated = true;
    }
  }

  return { minAngleDeg, maxAngleDeg, isClinicalValidated, reviewStatus };
}

function bodyRegionFromJointName(jointName: string): string {
  if (jointName.includes('shoulder')) return 'Shoulders & Upper Spine';
  if (jointName.includes('knee')) return 'Knees';
  if (jointName.includes('hip') || jointName.includes('pelvis')) return 'Hips & Pelvis';
  if (jointName.includes('torso')) return 'Torso & Core';
  return jointName.replace(/_/g, ' ');
}

export function evaluatePoseFrameConstraints(
  pose: PoseDto,
  landmarks: readonly PoseLandmarkPoint[],
  smoother: RollingAngleSmoother,
  options: {
    activeVariant?: PoseVariantDto | null;
    conditionOverlays?: readonly ConditionAngleOverlay[];
  } = {}
): {
  evaluations: JointRuleEvaluation[];
  overallFormStatus: FormTrafficLight;
  trackingQuality: TrackingQuality;
} {
  const evaluations: JointRuleEvaluation[] = [];

  for (const constraint of pose.defaultConstraints) {
    const p1 = resolveLandmarkByName(landmarks, constraint.landmarkTriplet[0] ?? '');
    const p2 = resolveLandmarkByName(landmarks, constraint.landmarkTriplet[1] ?? '');
    const p3 = resolveLandmarkByName(landmarks, constraint.landmarkTriplet[2] ?? '');

    const indices: [number, number, number] | null =
      p1 && p2 && p3 ? [p1.index, p2.index, p3.index] : null;

    const measurement = computeJointAngleDeg(p1?.landmark, p2?.landmark, p3?.landmark, {
      minVisibility: constraint.minVisibility,
    });

    const smoothed = smoother.update(`${pose.slug}:${constraint.jointName}`, measurement);
    const effective = resolveEffectiveConstraint(
      constraint,
      options.activeVariant ?? null,
      options.conditionOverlays ?? []
    );

    const bodyRegionLabel = bodyRegionFromJointName(constraint.jointName);
    let status: FormTrafficLight = 'unavailable';
    let issueType: JointRuleEvaluation['issueType'] = 'missing_or_low_visibility';
    let reason =
      smoothed.trackingStatus === 'tracking_lost'
        ? `${bodyRegionLabel} landmarks lost — adjust lighting or camera framing.`
        : `${bodyRegionLabel} visibility too low to read cleanly.`;

    if (smoothed.smoothedAngleDeg !== null && smoothed.trackingStatus === 'good') {
      const ang = smoothed.smoothedAngleDeg;
      if (ang >= effective.minAngleDeg && ang <= effective.maxAngleDeg) {
        status = 'green';
        issueType = 'aligned';
        reason = `${bodyRegionLabel} within target range (${ang}° in ${effective.minAngleDeg}°–${effective.maxAngleDeg}°).`;
      } else if (
        ang >= effective.minAngleDeg - constraint.amberToleranceDeg &&
        ang <= effective.maxAngleDeg + constraint.amberToleranceDeg
      ) {
        status = 'amber';
        issueType = 'outside_pose_target';
        reason = `Outside pose target (mild): ${bodyRegionLabel} at ${ang}° (target ${effective.minAngleDeg}°–${effective.maxAngleDeg}°).`;
      } else {
        status = 'red';
        issueType = 'outside_pose_target';
        reason = `Outside pose target: ${bodyRegionLabel} at ${ang}° (target ${effective.minAngleDeg}°–${effective.maxAngleDeg}°). Ease back calmly.`;
      }
    }

    evaluations.push({
      jointName: constraint.jointName,
      landmarkTriplet: constraint.landmarkTriplet,
      landmarkIndices: indices,
      rawAngleDeg: smoothed.rawAngleDeg,
      smoothedAngleDeg: smoothed.smoothedAngleDeg,
      targetMinDeg: effective.minAngleDeg,
      targetMaxDeg: effective.maxAngleDeg,
      amberToleranceDeg: constraint.amberToleranceDeg,
      status,
      trackingStatus: smoothed.trackingStatus,
      issueType,
      bodyRegionLabel,
      reason,
      cueEn: constraint.cueEn,
      cueTa: constraint.cueTa,
      isClinicalValidated: effective.isClinicalValidated,
      reviewStatus: effective.reviewStatus,
    });
  }

  let trackingQuality: TrackingQuality = 'good';
  if (evaluations.some((e) => e.trackingStatus === 'tracking_lost')) {
    trackingQuality = 'tracking_lost';
  } else if (evaluations.some((e) => e.trackingStatus === 'low_visibility')) {
    trackingQuality = 'low_visibility';
  }

  let overallFormStatus: FormTrafficLight = 'unavailable';
  if (evaluations.some((e) => e.status === 'red')) {
    overallFormStatus = 'red';
  } else if (evaluations.some((e) => e.status === 'amber')) {
    overallFormStatus = 'amber';
  } else if (evaluations.length > 0 && evaluations.every((e) => e.status === 'green')) {
    overallFormStatus = 'green';
  }

  return { evaluations, overallFormStatus, trackingQuality };
}

export type CalibrationStatus = 'uncalibrated' | 'calibrating' | 'calibrated';

export interface CalibrationSnapshot {
  status: CalibrationStatus;
  progressPct: number;
  torsoInclinationDeg: number | null;
  messageEn: string;
  disclaimer: string;
}

export class CalibrationTracker {
  private readonly requiredStableFrames: number;
  private stableFrames = 0;
  private calibrated = false;

  constructor(requiredStableFrames = 6) {
    this.requiredStableFrames = Math.max(3, requiredStableFrames);
  }

  update(landmarks: readonly PoseLandmarkPoint[]): CalibrationSnapshot {
    const ls = resolveLandmarkByName(landmarks, 'left_shoulder')?.landmark;
    const rs = resolveLandmarkByName(landmarks, 'right_shoulder')?.landmark;
    const lh = resolveLandmarkByName(landmarks, 'left_hip')?.landmark;
    const rh = resolveLandmarkByName(landmarks, 'right_hip')?.landmark;

    const leftTorso = computeTorsoInclinationDeg(ls, lh, 0.55);
    const rightTorso = computeTorsoInclinationDeg(rs, rh, 0.55);

    if (!leftTorso.available || !rightTorso.available) {
      if (!this.calibrated) {
        this.stableFrames = Math.max(0, this.stableFrames - 1);
      }
      return {
        status: this.calibrated
          ? 'calibrated'
          : this.stableFrames > 0
            ? 'calibrating'
            : 'uncalibrated',
        progressPct: this.calibrated
          ? 100
          : Math.round((this.stableFrames / this.requiredStableFrames) * 100),
        torsoInclinationDeg: null,
        messageEn: 'Step into full view with shoulders and hips visible for neutral calibration.',
        disclaimer: PROPORTION_AND_ANGLE_DISCLAIMER,
      };
    }

    const avgTilt = Math.round(((leftTorso.angleDeg + rightTorso.angleDeg) / 2) * 10) / 10;
    if (this.calibrated) {
      return {
        status: 'calibrated',
        progressPct: 100,
        torsoInclinationDeg: avgTilt,
        messageEn: `Neutral baseline ready (${avgTilt}° upright tilt).`,
        disclaimer: PROPORTION_AND_ANGLE_DISCLAIMER,
      };
    }

    if (avgTilt <= 28) {
      this.stableFrames += 1;
      if (this.stableFrames >= this.requiredStableFrames) {
        this.calibrated = true;
        return {
          status: 'calibrated',
          progressPct: 100,
          torsoInclinationDeg: avgTilt,
          messageEn: `Neutral baseline ready (${avgTilt}° upright tilt).`,
          disclaimer: PROPORTION_AND_ANGLE_DISCLAIMER,
        };
      }
      return {
        status: 'calibrating',
        progressPct: Math.round((this.stableFrames / this.requiredStableFrames) * 100),
        torsoInclinationDeg: avgTilt,
        messageEn: `Hold neutral upright posture (${this.stableFrames}/${this.requiredStableFrames})…`,
        disclaimer: PROPORTION_AND_ANGLE_DISCLAIMER,
      };
    }

    this.stableFrames = 0;
    return {
      status: 'uncalibrated',
      progressPct: 0,
      torsoInclinationDeg: avgTilt,
      messageEn: 'Come to a gentle upright neutral stance to calibrate.',
      disclaimer: PROPORTION_AND_ANGLE_DISCLAIMER,
    };
  }

  reset(): void {
    this.stableFrames = 0;
    this.calibrated = false;
  }
}

export interface HoldProgressSnapshot {
  holdEligible: boolean;
  timerActive: boolean;
  accumulatedHoldMs: number;
  totalElapsedMs: number;
  observedValidMs: number;
  coveragePct: number;
  descriptiveConsistencyScore: number | null;
  methodologyLabel: string;
}

export class HoldEligibilityEngine {
  private readonly stabilityDelayMs: number;
  private continuousValidMs = 0;
  private accumulatedHoldMs = 0;
  private totalElapsedMs = 0;
  private observedValidMs = 0;
  private weightedQualitySum = 0;

  constructor(options: { stabilityDelayMs?: number } = {}) {
    this.stabilityDelayMs = Math.max(0, options.stabilityDelayMs ?? 500);
  }

  step(deltaMs: number, formStatus: FormTrafficLight, interrupted: boolean): HoldProgressSnapshot {
    const dt = Math.max(0, Math.min(1000, deltaMs));
    this.totalElapsedMs += dt;

    if (interrupted || formStatus === 'unavailable') {
      this.continuousValidMs = 0;
      return this.snapshot(false);
    }

    // Only valid observed frames (non-unavailable) contribute to consistency score & coverage
    this.observedValidMs += dt;
    const weight = formStatus === 'green' ? 100 : formStatus === 'amber' ? 65 : 20;
    this.weightedQualitySum += weight * dt;

    if (formStatus === 'green' || formStatus === 'amber') {
      this.continuousValidMs += dt;
      const timerActive = this.continuousValidMs >= this.stabilityDelayMs;
      if (timerActive) {
        this.accumulatedHoldMs += dt;
      }
      return this.snapshot(timerActive);
    }

    // Red status pauses hold eligibility
    this.continuousValidMs = 0;
    return this.snapshot(false);
  }

  private snapshot(timerActive: boolean): HoldProgressSnapshot {
    const coveragePct =
      this.totalElapsedMs > 0
        ? Math.min(100, Math.round((this.observedValidMs / this.totalElapsedMs) * 100))
        : 0;
    const descriptiveConsistencyScore =
      this.observedValidMs > 0 ? Math.round(this.weightedQualitySum / this.observedValidMs) : null;

    return {
      holdEligible: this.continuousValidMs >= this.stabilityDelayMs,
      timerActive,
      accumulatedHoldMs: Math.round(this.accumulatedHoldMs),
      totalElapsedMs: Math.round(this.totalElapsedMs),
      observedValidMs: Math.round(this.observedValidMs),
      coveragePct,
      descriptiveConsistencyScore,
      methodologyLabel:
        'Descriptive posture alignment consistency over visible intervals only (missing/low-visibility frames excluded from score).',
    };
  }

  reset(): void {
    this.continuousValidMs = 0;
    this.accumulatedHoldMs = 0;
    this.totalElapsedMs = 0;
    this.observedValidMs = 0;
    this.weightedQualitySum = 0;
  }
}

export type SafetySessionState = 'active' | 'interrupted' | 'stopped';

export interface SafetyInterruptionSnapshot {
  state: SafetySessionState;
  reasonCode: 'none' | 'user_pain_or_dizziness' | 'sustained_out_of_range' | 'stop_condition';
  stopInstructionEn: string | null;
  stopInstructionTa: string | null;
  offeredVariant: PoseVariantDto | null;
  requiresExplicitUserAction: boolean;
}

export class SafetyInterruptionStateMachine {
  private state: SafetySessionState = 'active';
  private reasonCode: SafetyInterruptionSnapshot['reasonCode'] = 'none';
  private stopInstructionEn: string | null = null;
  private stopInstructionTa: string | null = null;
  private offeredVariant: PoseVariantDto | null = null;
  private redDurationMs = 0;
  private readonly redThresholdMs: number;

  constructor(options: { redThresholdMs?: number } = {}) {
    this.redThresholdMs = Math.max(1000, options.redThresholdMs ?? 3500);
  }

  observeFrame(
    deltaMs: number,
    formStatus: FormTrafficLight,
    activePose: PoseDto | null
  ): SafetyInterruptionSnapshot {
    // Once interrupted or stopped, never auto-resume on camera frame updates
    if (this.state !== 'active') {
      return this.getSnapshot();
    }

    if (formStatus === 'red') {
      this.redDurationMs += Math.max(0, deltaMs);
      if (this.redDurationMs >= this.redThresholdMs) {
        return this.triggerInterruption('sustained_out_of_range', activePose);
      }
    } else {
      this.redDurationMs = 0;
    }

    return this.getSnapshot();
  }

  triggerInterruption(
    reasonCode: Exclude<SafetyInterruptionSnapshot['reasonCode'], 'none'>,
    activePose: PoseDto | null
  ): SafetyInterruptionSnapshot {
    if (this.state === 'stopped') return this.getSnapshot();

    this.state = 'interrupted';
    this.reasonCode = reasonCode;
    this.redDurationMs = 0;
    this.stopInstructionEn =
      reasonCode === 'user_pain_or_dizziness'
        ? 'Session paused safely. Rest calmly and stop altogether if sharp pain, tingling, dizziness, or breathlessness continues.'
        : 'Form remained outside safe alignment range. Pause cleanly, reset your posture, or switch to an easier demo variant below.';
    this.stopInstructionTa =
      reasonCode === 'user_pain_or_dizziness'
        ? 'பயிற்சி பாதுகாப்பாக நிறுத்தப்பட்டது. கூர்மையான வலி, மரத்துப்போதல் அல்லது தலைச்சுற்றல் தொடர்ந்தால் பயிற்சியை முற்றிலும் நிறுத்தவும்.'
        : 'தோரணை இலக்கு வரம்பிற்கு வெளியே உள்ளது. சிறிது ஓய்வெடுத்து எளிய மாற்று நிலையைத் தேர்வு செய்யவும்.';
    this.offeredVariant = activePose?.variants?.[0] ?? null;
    return this.getSnapshot();
  }

  resumeExplicitly(): SafetyInterruptionSnapshot {
    if (this.state === 'interrupted') {
      this.state = 'active';
      this.reasonCode = 'none';
      this.stopInstructionEn = null;
      this.stopInstructionTa = null;
      this.offeredVariant = null;
      this.redDurationMs = 0;
    }
    return this.getSnapshot();
  }

  endSessionFromStop(): SafetyInterruptionSnapshot {
    this.state = 'stopped';
    return this.getSnapshot();
  }

  resetForNewPose(): void {
    if (this.state !== 'stopped') {
      this.state = 'active';
      this.reasonCode = 'none';
      this.stopInstructionEn = null;
      this.stopInstructionTa = null;
      this.offeredVariant = null;
      this.redDurationMs = 0;
    }
  }

  getSnapshot(): SafetyInterruptionSnapshot {
    return {
      state: this.state,
      reasonCode: this.reasonCode,
      stopInstructionEn: this.stopInstructionEn,
      stopInstructionTa: this.stopInstructionTa,
      offeredVariant: this.offeredVariant,
      requiresExplicitUserAction: this.state === 'interrupted',
    };
  }
}
