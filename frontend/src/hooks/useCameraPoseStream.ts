import { useCallback, useEffect, useRef, useState } from 'react';
import { evaluateFramingReadiness } from '../vision/framingReadiness';
import {
  SYNTHETIC_LANDMARK_SEQUENCES,
  type SyntheticLandmarkSequence,
} from '../vision/landmarkFixtures';
import {
  createLocalPoseLandmarker,
  type LocalPoseLandmarkerHandle,
} from '../vision/poseLandmarker';
import { drawPoseSkeleton } from '../vision/skeletonRenderer';
import type {
  CameraDeviceInfo,
  CameraStatus,
  FacingMode,
  FramingReadiness,
  PoseEngineSource,
  PoseLandmark,
  VisionEngineStatus,
} from '../vision/types';

export interface UseCameraPoseStreamOptions {
  landmarkerFactory?: () => Promise<LocalPoseLandmarkerHandle>;
}

function classifyMediaError(err: unknown): { status: CameraStatus; message: string } {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      status: 'permission_denied',
      message:
        'Camera permission was denied. Enable camera access in your browser site settings and click Retry, or use the offline 33-landmark replay harness below.',
    };
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'OverconstrainedError'
  ) {
    return {
      status: 'no_camera',
      message:
        'No compatible camera device was detected. Connect a webcam or switch to the offline 33-landmark fixture harness.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      status: 'device_busy',
      message:
        'Your camera appears busy in another application. Close other video apps and click Retry.',
    };
  }
  return {
    status: 'error',
    message: err instanceof Error ? err.message : 'Unable to initialise local browser camera.',
  };
}

function supportsGetUserMedia(): boolean {
  return (
    typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
  );
}

export function useCameraPoseStream(options: UseCameraPoseStreamOptions = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<LocalPoseLandmarkerHandle | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const loopTokenRef = useRef(0);
  const dprRef = useRef<number>(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const canvasCssSizeRef = useRef<{ width: number; height: number }>({ width: 640, height: 360 });
  const mirroredRef = useRef(true);
  const lastUiSyncRef = useRef(0);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>(() =>
    supportsGetUserMedia() ? 'idle' : 'unsupported'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [visionStatus, setVisionStatus] = useState<VisionEngineStatus>('idle');
  const [visionWarning, setVisionWarning] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<PoseEngineSource>('live_camera');
  const [activeFixtureId, setActiveFixtureId] =
    useState<SyntheticLandmarkSequence['id']>('mountain-ready');
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [facingMode, setFacingMode] = useState<FacingMode>('user');
  const [mirrored, setMirrored] = useState(true);
  const [fpsEstimate, setFpsEstimate] = useState(0);
  const [activeLoopCount, setActiveLoopCount] = useState(0);
  const [readiness, setReadiness] = useState<FramingReadiness>(() =>
    evaluateFramingReadiness(null)
  );

  const landmarkerFactory = options.landmarkerFactory ?? createLocalPoseLandmarker;

  const stopTracksAndLoop = useCallback(() => {
    loopTokenRef.current += 1;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setActiveLoopCount(0);

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const syncCanvasBackingDimensions = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width || 640));
    const cssH = Math.max(1, Math.round(rect.height || 360));
    const dpr = Math.max(1, window.devicePixelRatio || 1);

    dprRef.current = dpr;
    canvasCssSizeRef.current = { width: cssW, height: cssH };

    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }, []);

  useEffect(() => {
    mirroredRef.current = mirrored;
  }, [mirrored]);

  useEffect(() => {
    syncCanvasBackingDimensions();

    const container = containerRef.current;
    const observer =
      typeof ResizeObserver !== 'undefined' && container
        ? new ResizeObserver(() => syncCanvasBackingDimensions())
        : null;

    if (observer && container) {
      observer.observe(container);
    }
    window.addEventListener('resize', syncCanvasBackingDimensions);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncCanvasBackingDimensions);
    };
  }, [syncCanvasBackingDimensions]);

  const refreshDevices = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = all
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
      setDevices(videoInputs);
    } catch {
      // Enumerating devices is best-effort after permission
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopTracksAndLoop();
    setCameraStatus(supportsGetUserMedia() ? 'idle' : 'unsupported');
    setCameraError(null);
    setFpsEstimate(0);
    setReadiness(evaluateFramingReadiness(null));
  }, [stopTracksAndLoop]);

  const renderLandmarksFrame = useCallback(
    (
      landmarks: readonly PoseLandmark[],
      videoW: number,
      videoH: number,
      fitMode: 'cover' | 'contain'
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      drawPoseSkeleton(ctx, landmarks, {
        videoWidth: videoW,
        videoHeight: videoH,
        canvasCssWidth: canvasCssSizeRef.current.width,
        canvasCssHeight: canvasCssSizeRef.current.height,
        devicePixelRatio: dprRef.current,
        mirrored: mirroredRef.current,
        fitMode,
      });
    },
    []
  );

  const ensureLandmarker = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    setVisionStatus('loading');
    setVisionWarning(null);
    try {
      const handle = await landmarkerFactory();
      landmarkerRef.current = handle;
      setVisionStatus('ready');
      return handle;
    } catch (err) {
      setVisionStatus('error');
      setVisionWarning(
        err instanceof Error
          ? `MediaPipe Pose Landmarker could not load (${err.message}). Local video preview stays active, or you can test with the fixture replay harness.`
          : 'MediaPipe Pose Landmarker could not initialise.'
      );
      return null;
    }
  }, [landmarkerFactory]);

  const startCamera = useCallback(
    async (overrides?: { deviceId?: string; facingMode?: FacingMode }) => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('unsupported');
        setCameraError('This browser does not support local camera access (getUserMedia).');
        return;
      }

      stopTracksAndLoop();
      const myToken = loopTokenRef.current;
      setSourceMode('live_camera');
      setCameraStatus('requesting');
      setCameraError(null);

      const nextFacing = overrides?.facingMode ?? facingMode;
      const nextDevice = overrides?.deviceId ?? selectedDeviceId;

      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        ...(nextDevice ? { deviceId: { exact: nextDevice } } : { facingMode: nextFacing }),
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (loopTokenRef.current !== myToken) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        for (const track of stream.getVideoTracks()) {
          track.addEventListener('ended', () => {
            if (loopTokenRef.current === myToken) {
              stopTracksAndLoop();
              setCameraStatus('error');
              setCameraError('Camera stream ended or permission was revoked.');
            }
          });
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }

        setCameraStatus('active');
        void refreshDevices();

        const handle = await ensureLandmarker();
        if (loopTokenRef.current !== myToken) return;

        syncCanvasBackingDimensions();
        setActiveLoopCount(1);

        let framesInWindow = 0;
        let windowStart = performance.now();

        const tick = (now: number) => {
          if (loopTokenRef.current !== myToken) return;

          const activeVideo = videoRef.current;
          if (activeVideo && activeVideo.readyState >= 2) {
            const landmarks = handle ? handle.detectVideoFrame(activeVideo, now) : [];
            renderLandmarksFrame(
              landmarks,
              activeVideo.videoWidth || 1280,
              activeVideo.videoHeight || 720,
              'contain'
            );

            framesInWindow += 1;
            if (now - lastUiSyncRef.current >= 180) {
              lastUiSyncRef.current = now;
              setReadiness(evaluateFramingReadiness(landmarks));
            }
            if (now - windowStart >= 1000) {
              setFpsEstimate(Math.round((framesInWindow * 1000) / Math.max(1, now - windowStart)));
              framesInWindow = 0;
              windowStart = now;
            }
          }

          rafIdRef.current = requestAnimationFrame(tick);
        };

        rafIdRef.current = requestAnimationFrame(tick);
      } catch (err) {
        if (loopTokenRef.current !== myToken) return;
        const classified = classifyMediaError(err);
        setCameraStatus(classified.status);
        setCameraError(classified.message);
      }
    },
    [
      ensureLandmarker,
      facingMode,
      refreshDevices,
      renderLandmarksFrame,
      selectedDeviceId,
      stopTracksAndLoop,
      syncCanvasBackingDimensions,
    ]
  );

  const startFixtureReplay = useCallback(
    (sequenceId: SyntheticLandmarkSequence['id'] = activeFixtureId) => {
      stopTracksAndLoop();
      const myToken = loopTokenRef.current;
      const sequence =
        SYNTHETIC_LANDMARK_SEQUENCES.find((s) => s.id === sequenceId) ??
        SYNTHETIC_LANDMARK_SEQUENCES[0]!;

      setSourceMode('fixture_replay');
      setActiveFixtureId(sequence.id);
      setCameraStatus('idle');
      setCameraError(null);
      setVisionStatus('ready');
      setVisionWarning(null);
      syncCanvasBackingDimensions();
      setActiveLoopCount(1);

      let frameCursor = 0;
      let lastFrameAdvance = 0;

      const stepFixture = (now: number) => {
        if (loopTokenRef.current !== myToken) return;
        if (now - lastFrameAdvance >= 120) {
          lastFrameAdvance = now;
          const frame = sequence.frames[frameCursor % sequence.frames.length]!;
          frameCursor += 1;
          renderLandmarksFrame(frame.landmarks, 1280, 720, 'contain');
          setReadiness(evaluateFramingReadiness(frame.landmarks));
          setFpsEstimate(8);
        }
        rafIdRef.current = requestAnimationFrame(stepFixture);
      };

      // Render first frame synchronously so UI updates immediately
      const first = sequence.frames[0]!;
      renderLandmarksFrame(first.landmarks, 1280, 720, 'contain');
      setReadiness(evaluateFramingReadiness(first.landmarks));
      rafIdRef.current = requestAnimationFrame(stepFixture);
    },
    [activeFixtureId, renderLandmarksFrame, stopTracksAndLoop, syncCanvasBackingDimensions]
  );

  const stopFixtureReplay = useCallback(() => {
    stopTracksAndLoop();
    setSourceMode('live_camera');
    setFpsEstimate(0);
    setReadiness(evaluateFramingReadiness(null));
  }, [stopTracksAndLoop]);

  const toggleFacingMode = useCallback(() => {
    const next: FacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setMirrored(next === 'user');
    setSelectedDeviceId('');
    if (cameraStatus === 'active') {
      void startCamera({ facingMode: next, deviceId: '' });
    }
  }, [cameraStatus, facingMode, startCamera]);

  const selectCameraDevice = useCallback(
    (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (cameraStatus === 'active') {
        void startCamera({ deviceId });
      }
    },
    [cameraStatus, startCamera]
  );

  useEffect(() => {
    return () => {
      stopTracksAndLoop();
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [stopTracksAndLoop]);

  return {
    videoRef,
    canvasRef,
    containerRef,
    cameraStatus,
    cameraError,
    visionStatus,
    visionWarning,
    sourceMode,
    activeFixtureId,
    devices,
    selectedDeviceId,
    facingMode,
    mirrored,
    setMirrored,
    fpsEstimate,
    activeLoopCount,
    readiness,
    startCamera,
    stopCamera,
    toggleFacingMode,
    selectCameraDevice,
    startFixtureReplay,
    stopFixtureReplay,
  };
}
