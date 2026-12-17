import { describe, expect, it } from 'vitest';
import {
  ANATOMY_EMG_LIMITATION_NOTICE,
  DEPTH_PROXY_LABEL,
  evaluatePoseFrameConstraints,
  MEDIAPIPE_POSE_LANDMARKS,
  MUSCLE_CATALOG,
  PoseDepthProxyTracker,
  resolveAndValidatePoseMuscles,
  RollingAngleSmoother,
  STARTER_POSE_CATALOG,
  validateCatalogMuscleMappings,
  type PoseDto,
  type PoseLandmarkPoint,
} from '../src/index.js';

describe('@yoga/shared Step 09 muscle catalog, diagnostics & pose depth proxy', () => {
  it('resolves all starter catalog muscles cleanly with EN/TA labels and view metadata', () => {
    const summary = validateCatalogMuscleMappings(STARTER_POSE_CATALOG);
    expect(summary.allValid).toBe(true);
    expect(summary.reports).toHaveLength(STARTER_POSE_CATALOG.length);

    for (const report of summary.reports) {
      expect(report.unknownMuscleIds).toEqual([]);
      expect(report.resolved.length).toBeGreaterThan(0);
      for (const entry of report.resolved) {
        expect(entry.metadata.nameEn.length).toBeGreaterThan(1);
        expect(/[\u0B80-\u0BFF]/.test(entry.metadata.nameTa)).toBe(true);
        expect(entry.metadata.views.length).toBeGreaterThan(0);
      }
    }

    expect(ANATOMY_EMG_LIMITATION_NOTICE.toLowerCase()).toContain('emg');
    expect(Object.keys(MUSCLE_CATALOG).length).toBeGreaterThanOrEqual(15);
  });

  it('flags unknown muscle IDs safely in a diagnostic report without crashing', () => {
    const basePose = STARTER_POSE_CATALOG[0]!;
    const badPose: PoseDto = {
      ...basePose,
      muscles: [
        ...basePose.muscles,
        {
          muscleRegionId: 'nonexistent_muscle_xyz',
          muscleNameEn: 'Unknown Muscle',
          muscleNameTa: 'தெரியாத தசை',
          involvementRole: 'secondary',
        },
      ],
    };

    const diag = resolveAndValidatePoseMuscles(badPose);
    expect(diag.valid).toBe(false);
    expect(diag.unknownMuscleIds).toEqual(['nonexistent_muscle_xyz']);
    expect(diag.warnings[0]).toContain('nonexistent_muscle_xyz');
    expect(diag.resolved.length).toBe(basePose.muscles.length);
  });

  it('updates smoothed pose-depth proxy only on valid frames and never updates on invalid landmarks', () => {
    const mountain = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const smoother = new RollingAngleSmoother({ windowSize: 5 });
    const proxy = new PoseDepthProxyTracker(0.4);

    // Invalid / empty landmarks -> available: false, smoothedDepth stays null
    const invalidEval = evaluatePoseFrameConstraints(mountain, [], smoother);
    const initialSnap = proxy.update(invalidEval.evaluations);
    expect(initialSnap.available).toBe(false);
    expect(initialSnap.smoothedDepth).toBeNull();
    expect(initialSnap.rawDepth).toBeNull();
    expect(initialSnap.label).toBe(DEPTH_PROXY_LABEL);

    // Feed valid standing frame -> available: true, smoothedDepth calculated in [0.15, 1]
    const standing: PoseLandmarkPoint[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: 0.95,
    }));
    standing[MEDIAPIPE_POSE_LANDMARKS.left_shoulder] = { x: 0.55, y: 0.25, z: 0, visibility: 0.95 };
    standing[MEDIAPIPE_POSE_LANDMARKS.left_hip] = { x: 0.55, y: 0.52, z: 0, visibility: 0.95 };
    standing[MEDIAPIPE_POSE_LANDMARKS.left_ankle] = { x: 0.55, y: 0.9, z: 0, visibility: 0.95 };

    const validEval = evaluatePoseFrameConstraints(mountain, standing, smoother);
    const validSnap = proxy.update(validEval.evaluations);
    expect(validSnap.available).toBe(true);
    expect(validSnap.smoothedDepth).toBeGreaterThanOrEqual(0.5);
    expect(validSnap.smoothedDepth).toBeLessThanOrEqual(1);

    // Subsequent invalid / missing tracking -> does NOT change smoothedDepth!
    const beforeInvalid = validSnap.smoothedDepth;
    smoother.reset();
    const lostEval = evaluatePoseFrameConstraints(mountain, [], smoother);
    const afterInvalid = proxy.update(lostEval.evaluations);
    expect(afterInvalid.available).toBe(false);
    expect(afterInvalid.rawDepth).toBeNull();
    expect(afterInvalid.smoothedDepth).toBe(beforeInvalid);
  });
});
