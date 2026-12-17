import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { MEDIAPIPE_ASSETS, type PoseLandmark } from './types';

export interface LocalPoseLandmarkerHandle {
  detectVideoFrame: (video: HTMLVideoElement, timestampMs: number) => PoseLandmark[];
  close: () => void;
}

export async function createLocalPoseLandmarker(options?: {
  wasmBasePath?: string;
  modelUrl?: string;
}): Promise<LocalPoseLandmarkerHandle> {
  const wasmPath = options?.wasmBasePath ?? MEDIAPIPE_ASSETS.localWasmBasePath;
  const modelUrl = options?.modelUrl ?? MEDIAPIPE_ASSETS.defaultModelUrl;

  let vision;
  try {
    vision = await FilesetResolver.forVisionTasks(wasmPath);
  } catch {
    vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_ASSETS.cdnWasmBasePath);
  }

  let landmarker: PoseLandmarker;
  try {
    landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelUrl,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  } catch {
    landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelUrl,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }

  let lastTimestamp = -1;

  return {
    detectVideoFrame(video: HTMLVideoElement, timestampMs: number): PoseLandmark[] {
      if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
        return [];
      }
      // MediaPipe VIDEO mode requires strictly increasing integer/float timestamps
      const monotonicTs = timestampMs > lastTimestamp ? timestampMs : lastTimestamp + 1;
      lastTimestamp = monotonicTs;

      const result = landmarker.detectForVideo(video, monotonicTs);
      const firstPose = result.landmarks?.[0];
      if (!firstPose || firstPose.length === 0) {
        return [];
      }

      return firstPose.map((lm) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
        presence: lm.presence,
      }));
    },
    close() {
      landmarker.close();
    },
  };
}
