export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
  presence?: number;
}

export interface LandmarkConnection {
  start: number;
  end: number;
}

export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'permission_denied'
  | 'no_camera'
  | 'device_busy'
  | 'unsupported'
  | 'error';

export type FacingMode = 'user' | 'environment';

export type VisionEngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export type PoseEngineSource = 'live_camera' | 'fixture_replay';

export type FramingStatus = 'no_person' | 'partial_body' | 'low_visibility' | 'ready';

export interface FramingReadiness {
  status: FramingStatus;
  totalLandmarks: number;
  validLandmarksCount: number;
  visibleLandmarksCount: number;
  averageVisibility: number;
  fullBodyVisible: boolean;
  headlineEn: string;
  headlineTa: string;
  guidanceEn: string;
  guidanceTa: string;
  missingRegions: string[];
}

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export interface LandmarkFrame {
  frameIndex: number;
  timestampMs: number;
  landmarks: PoseLandmark[];
  note?: string;
}

export const MEDIAPIPE_ASSETS = {
  packageName: '@mediapipe/tasks-vision',
  packageVersion: '1.4.0',
  modelName: 'Pose Landmarker Lite (float16/1)',
  license: 'Apache-2.0',
  localWasmBasePath: '/mediapipe/wasm',
  cdnWasmBasePath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm',
  localModelUrl: '/mediapipe/pose_landmarker_lite.task',
  defaultModelUrl:
    'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
} as const;

export const MEDIAPIPE_LANDMARK_COUNT = 33;

export const POSE_LANDMARK_INDEX = {
  nose: 0,
  leftEyeInner: 1,
  leftEye: 2,
  leftEyeOuter: 3,
  rightEyeInner: 4,
  rightEye: 5,
  rightEyeOuter: 6,
  leftEar: 7,
  rightEar: 8,
  mouthLeft: 9,
  mouthRight: 10,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftPinky: 17,
  rightPinky: 18,
  leftIndex: 19,
  rightIndex: 20,
  leftThumb: 21,
  rightThumb: 22,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftHeel: 29,
  rightHeel: 30,
  leftFootIndex: 31,
  rightFootIndex: 32,
} as const;

// Standard 33-point BlazePose skeleton topology matching MediaPipe PoseLandmarker.POSE_CONNECTIONS
export const POSE_SKELETON_CONNECTIONS: readonly LandmarkConnection[] = [
  { start: 0, end: 1 },
  { start: 1, end: 2 },
  { start: 2, end: 3 },
  { start: 3, end: 7 },
  { start: 0, end: 4 },
  { start: 4, end: 5 },
  { start: 5, end: 6 },
  { start: 6, end: 8 },
  { start: 9, end: 10 },
  { start: 11, end: 12 },
  { start: 11, end: 13 },
  { start: 13, end: 15 },
  { start: 15, end: 17 },
  { start: 15, end: 19 },
  { start: 15, end: 21 },
  { start: 17, end: 19 },
  { start: 12, end: 14 },
  { start: 14, end: 16 },
  { start: 16, end: 18 },
  { start: 16, end: 20 },
  { start: 16, end: 22 },
  { start: 18, end: 20 },
  { start: 11, end: 23 },
  { start: 12, end: 24 },
  { start: 23, end: 24 },
  { start: 23, end: 25 },
  { start: 25, end: 27 },
  { start: 27, end: 29 },
  { start: 27, end: 31 },
  { start: 29, end: 31 },
  { start: 24, end: 26 },
  { start: 26, end: 28 },
  { start: 28, end: 30 },
  { start: 28, end: 32 },
  { start: 30, end: 32 },
];
