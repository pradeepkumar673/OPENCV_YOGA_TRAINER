import { describe, expect, it } from 'vitest';
import {
  evaluatePoseFrameConstraints,
  MEDIAPIPE_POSE_LANDMARKS,
  RollingAngleSmoother,
  STARTER_POSE_CATALOG,
  type PoseLandmarkPoint,
} from '../src/index.js';

function baseStandingLandmarks(): PoseLandmarkPoint[] {
  const arr: PoseLandmarkPoint[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.96,
    presence: 0.96,
  }));

  arr[MEDIAPIPE_POSE_LANDMARKS.nose] = { x: 0.5, y: 0.14, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_shoulder] = { x: 0.56, y: 0.25, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_shoulder] = { x: 0.44, y: 0.25, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_elbow] = { x: 0.58, y: 0.38, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_elbow] = { x: 0.42, y: 0.38, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_wrist] = { x: 0.59, y: 0.5, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_wrist] = { x: 0.41, y: 0.5, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_hip] = { x: 0.55, y: 0.52, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_hip] = { x: 0.45, y: 0.52, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_knee] = { x: 0.55, y: 0.72, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_knee] = { x: 0.45, y: 0.72, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.left_ankle] = { x: 0.55, y: 0.9, z: 0, visibility: 0.96 };
  arr[MEDIAPIPE_POSE_LANDMARKS.right_ankle] = { x: 0.45, y: 0.9, z: 0, visibility: 0.96 };
  return arr;
}

describe('Step 14 Deterministic Biomechanics & Fixture Regression Suite', () => {
  it('classifies neutral standing fixture identically across repeated multi-frame smoother runs', () => {
    const tadasana = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const neutral = baseStandingLandmarks();
    const smootherA = new RollingAngleSmoother();
    const smootherB = new RollingAngleSmoother();

    let evalA = evaluatePoseFrameConstraints(tadasana, neutral, smootherA);
    let evalB = evaluatePoseFrameConstraints(tadasana, neutral, smootherB);
    for (let i = 0; i < 4; i++) {
      evalA = evaluatePoseFrameConstraints(tadasana, neutral, smootherA);
      evalB = evaluatePoseFrameConstraints(tadasana, neutral, smootherB);
    }

    expect(evalA.overallFormStatus).toBe('green');
    expect(evalA.evaluations.map((e) => e.smoothedAngleDeg)).toEqual(
      evalB.evaluations.map((e) => e.smoothedAngleDeg)
    );
  });

  it('never issues false red posture alerts when landmarks drop below visibility threshold', () => {
    const tadasana = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const occluded = baseStandingLandmarks().map((lm) => ({ ...lm, visibility: 0.1 }));
    const res = evaluatePoseFrameConstraints(tadasana, occluded, new RollingAngleSmoother());
    expect(res.overallFormStatus).toBe('unavailable');
    expect(res.evaluations.every((e) => e.status === 'unavailable')).toBe(true);
  });

  it('validates all starter catalog poses execute cleanly against valid 33-landmark geometry', () => {
    const neutral = baseStandingLandmarks();
    const smoother = new RollingAngleSmoother();
    for (const pose of STARTER_POSE_CATALOG) {
      const res = evaluatePoseFrameConstraints(pose, neutral, smoother);
      expect(['green', 'amber', 'red', 'unavailable']).toContain(res.overallFormStatus);
      expect(res.evaluations.length).toBeGreaterThan(0);
    }
  });
});
