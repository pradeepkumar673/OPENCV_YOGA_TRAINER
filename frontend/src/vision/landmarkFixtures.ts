import {
  MEDIAPIPE_LANDMARK_COUNT,
  POSE_LANDMARK_INDEX,
  type LandmarkFrame,
  type PoseLandmark,
} from './types';

function createBaseStandingLandmarks(
  breathingShift = 0,
  lowVisibilityMode = false
): PoseLandmark[] {
  const vis = lowVisibilityMode ? 0.3 : 0.95;
  const pts: PoseLandmark[] = Array.from({ length: MEDIAPIPE_LANDMARK_COUNT }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: vis,
    presence: vis,
  }));

  const set = (idx: number, x: number, y: number, z = 0, v = vis) => {
    pts[idx] = { x, y, z, visibility: v, presence: v };
  };

  // Head & facial markers
  set(POSE_LANDMARK_INDEX.nose, 0.5, 0.14 + breathingShift, -0.05);
  set(POSE_LANDMARK_INDEX.leftEyeInner, 0.51, 0.13 + breathingShift, -0.04);
  set(POSE_LANDMARK_INDEX.leftEye, 0.52, 0.13 + breathingShift, -0.04);
  set(POSE_LANDMARK_INDEX.leftEyeOuter, 0.53, 0.13 + breathingShift, -0.03);
  set(POSE_LANDMARK_INDEX.rightEyeInner, 0.49, 0.13 + breathingShift, -0.04);
  set(POSE_LANDMARK_INDEX.rightEye, 0.48, 0.13 + breathingShift, -0.04);
  set(POSE_LANDMARK_INDEX.rightEyeOuter, 0.47, 0.13 + breathingShift, -0.03);
  set(POSE_LANDMARK_INDEX.leftEar, 0.54, 0.14 + breathingShift, 0.01);
  set(POSE_LANDMARK_INDEX.rightEar, 0.46, 0.14 + breathingShift, 0.01);
  set(POSE_LANDMARK_INDEX.mouthLeft, 0.51, 0.16 + breathingShift, -0.04);
  set(POSE_LANDMARK_INDEX.mouthRight, 0.49, 0.16 + breathingShift, -0.04);

  // Shoulders & arms
  set(POSE_LANDMARK_INDEX.leftShoulder, 0.58, 0.24 + breathingShift, 0);
  set(POSE_LANDMARK_INDEX.rightShoulder, 0.42, 0.24 + breathingShift, 0);
  set(POSE_LANDMARK_INDEX.leftElbow, 0.61, 0.37 + breathingShift, 0);
  set(POSE_LANDMARK_INDEX.rightElbow, 0.39, 0.37 + breathingShift, 0);
  set(POSE_LANDMARK_INDEX.leftWrist, 0.62, 0.49 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.rightWrist, 0.38, 0.49 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.leftPinky, 0.63, 0.52 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.rightPinky, 0.37, 0.52 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.leftIndex, 0.62, 0.52 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.rightIndex, 0.38, 0.52 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.leftThumb, 0.61, 0.51 + breathingShift, -0.02);
  set(POSE_LANDMARK_INDEX.rightThumb, 0.39, 0.51 + breathingShift, -0.02);

  // Torso, hips, knees, ankles & feet
  set(POSE_LANDMARK_INDEX.leftHip, 0.55, 0.5, 0);
  set(POSE_LANDMARK_INDEX.rightHip, 0.45, 0.5, 0);
  set(POSE_LANDMARK_INDEX.leftKnee, 0.55, 0.68, 0);
  set(POSE_LANDMARK_INDEX.rightKnee, 0.45, 0.68, 0);
  set(POSE_LANDMARK_INDEX.leftAnkle, 0.55, 0.86, 0.02);
  set(POSE_LANDMARK_INDEX.rightAnkle, 0.45, 0.86, 0.02);
  set(POSE_LANDMARK_INDEX.leftHeel, 0.55, 0.89, 0.03);
  set(POSE_LANDMARK_INDEX.rightHeel, 0.45, 0.89, 0.03);
  set(POSE_LANDMARK_INDEX.leftFootIndex, 0.56, 0.9, -0.03);
  set(POSE_LANDMARK_INDEX.rightFootIndex, 0.44, 0.9, -0.03);

  return pts;
}

export interface SyntheticLandmarkSequence {
  id: 'mountain-ready' | 'arm-raise-flow' | 'low-visibility-recovery' | 'out-of-range-tilt';
  label: string;
  description: string;
  frames: LandmarkFrame[];
}

export const SYNTHETIC_LANDMARK_SEQUENCES: readonly SyntheticLandmarkSequence[] = [
  {
    id: 'mountain-ready',
    label: 'Synthetic Sequence: Tadasana Full-Body Ready',
    description: '33-landmark neutral standing alignment with steady breath motion.',
    frames: Array.from({ length: 12 }, (_, idx) => ({
      frameIndex: idx,
      timestampMs: idx * 100,
      landmarks: createBaseStandingLandmarks(Math.sin(idx * 0.5) * 0.008, false),
      note: 'Full body visible in neutral stance',
    })),
  },
  {
    id: 'arm-raise-flow',
    label: 'Synthetic Sequence: Urdhva Hastasana Gentle Lift',
    description: 'Animated 33-landmark arm elevation cycle for visual overlay verification.',
    frames: Array.from({ length: 16 }, (_, idx) => {
      const lift = Math.sin((idx / 15) * Math.PI) * 0.34;
      const pts = createBaseStandingLandmarks(0, false);
      pts[POSE_LANDMARK_INDEX.leftElbow] = {
        ...pts[POSE_LANDMARK_INDEX.leftElbow]!,
        x: 0.62,
        y: 0.37 - lift * 0.7,
      };
      pts[POSE_LANDMARK_INDEX.rightElbow] = {
        ...pts[POSE_LANDMARK_INDEX.rightElbow]!,
        x: 0.38,
        y: 0.37 - lift * 0.7,
      };
      pts[POSE_LANDMARK_INDEX.leftWrist] = {
        ...pts[POSE_LANDMARK_INDEX.leftWrist]!,
        x: 0.58,
        y: 0.49 - lift,
      };
      pts[POSE_LANDMARK_INDEX.rightWrist] = {
        ...pts[POSE_LANDMARK_INDEX.rightWrist]!,
        x: 0.42,
        y: 0.49 - lift,
      };
      return {
        frameIndex: idx,
        timestampMs: idx * 100,
        landmarks: pts,
        note: 'Controlled overhead reach cycle',
      };
    }),
  },
  {
    id: 'low-visibility-recovery',
    label: 'Synthetic Sequence: Low Visibility → Ready Transition',
    description: 'Tests fallback from occluded/low-visibility landmarks to ready state.',
    frames: Array.from({ length: 8 }, (_, idx) => ({
      frameIndex: idx,
      timestampMs: idx * 150,
      landmarks: createBaseStandingLandmarks(0, idx < 4),
      note: idx < 4 ? 'Low visibility frames (expect caution readiness)' : 'Lighting restored',
    })),
  },
  {
    id: 'out-of-range-tilt',
    label: 'Synthetic Sequence: Deep Forward Lean (Out-of-Target Cue)',
    description: 'Tests red outside-pose-target rule detection and hold timer pause.',
    frames: Array.from({ length: 40 }, (_, idx) => {
      const pts = createBaseStandingLandmarks(0, false);
      // Lean left shoulder sharply forward relative to hip & ankle (acute <120 deg torso alignment)
      pts[POSE_LANDMARK_INDEX.leftShoulder] = {
        ...pts[POSE_LANDMARK_INDEX.leftShoulder]!,
        x: 0.78,
        y: 0.44,
      };
      pts[POSE_LANDMARK_INDEX.rightShoulder] = {
        ...pts[POSE_LANDMARK_INDEX.rightShoulder]!,
        x: 0.68,
        y: 0.44,
      };
      return {
        frameIndex: idx,
        timestampMs: idx * 120,
        landmarks: pts,
        note: 'Deep forward lean outside gentle standing target range',
      };
    }),
  },
];
