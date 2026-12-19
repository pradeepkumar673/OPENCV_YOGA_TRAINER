import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDefaultGuidedSlots,
  CalibrationTracker,
  CorrectionQueueController,
  evaluatePoseFrameConstraints,
  GuidedSessionController,
  HoldEligibilityEngine,
  PoseDepthProxyTracker,
  RollingAngleSmoother,
  SafetyInterruptionStateMachine,
  slotsFromPlannedItems,
  STARTER_POSE_CATALOG,
  type CalibrationSnapshot,
  type ConditionAngleOverlay,
  type CorrectionRuleEntry,
  type FormTrafficLight,
  type GeneratedPlan,
  type GuidedSessionSnapshot,
  type HoldProgressSnapshot,
  type JointRuleEvaluation,
  type PoseDepthProxySnapshot,
  type PoseDto,
  type PoseVariantDto,
  type SafetyInterruptionSnapshot,
  type TrackingQuality,
} from '@yoga/shared';
import {
  cancelAllSpeech,
  playRemoteTamilVoiceFallback,
  speakCueText,
  type SpeechDispatchResult,
} from '../audio/speechService';
import { useAuthStore } from '../store/useAuthStore';
import { useVoiceStore } from '../store/useVoiceStore';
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
  initialPlan?: GeneratedPlan | null;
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
  const lastFrameTsRef = useRef(0);

  const voiceMuted = useVoiceStore((s) => s.muted);
  const voiceVolume = useVoiceStore((s) => s.volume);
  const voiceLanguage = useVoiceStore((s) => s.voiceLanguage);
  const selectedVoiceURI = useVoiceStore((s) => s.selectedVoiceURI);
  const autoSpeakCues = useVoiceStore((s) => s.autoSpeakCues);

  const voicePrefsRef = useRef({
    muted: voiceMuted,
    volume: voiceVolume,
    language: voiceLanguage,
    selectedVoiceURI,
    autoSpeakCues,
  });

  useEffect(() => {
    voicePrefsRef.current = {
      muted: voiceMuted,
      volume: voiceVolume,
      language: voiceLanguage,
      selectedVoiceURI,
      autoSpeakCues,
    };
    if (voiceMuted) {
      cancelAllSpeech();
    }
  }, [autoSpeakCues, selectedVoiceURI, voiceLanguage, voiceMuted, voiceVolume]);

  const initialSlots = options.initialPlan?.items?.length
    ? slotsFromPlannedItems(options.initialPlan.items, STARTER_POSE_CATALOG)
    : buildDefaultGuidedSlots();

  const sessionControllerRef = useRef(
    new GuidedSessionController({
      title: options.initialPlan?.title ?? 'Guided Sanctuary Routine',
      slots: initialSlots,
    })
  );
  const correctionQueueRef = useRef(new CorrectionQueueController({ minUtteranceGapMs: 2400 }));

  const firstSlot = initialSlots[0]!;
  const [activePose, setActivePose] = useState<PoseDto>(firstSlot.pose);
  const [activeVariant, setActiveVariant] = useState<PoseVariantDto | null>(
    firstSlot.selectedVariant
  );
  const activePoseRef = useRef<PoseDto>(firstSlot.pose);
  const activeVariantRef = useRef<PoseVariantDto | null>(firstSlot.selectedVariant);
  const overlaysRef = useRef<readonly ConditionAngleOverlay[]>([]);

  const smootherRef = useRef(
    new RollingAngleSmoother({ windowSize: 6, resetAfterMissingFrames: 3 })
  );
  const calibrationRef = useRef(new CalibrationTracker(6));
  const holdEngineRef = useRef(new HoldEligibilityEngine({ stabilityDelayMs: 500 }));
  const safetyMachineRef = useRef(new SafetyInterruptionStateMachine({ redThresholdMs: 3500 }));
  const depthProxyRef = useRef(new PoseDepthProxyTracker(0.25));

  const [sessionSnapshot, setSessionSnapshot] = useState<GuidedSessionSnapshot>(() =>
    new GuidedSessionController({
      title: options.initialPlan?.title ?? 'Guided Sanctuary Routine',
      slots: initialSlots,
    }).getSnapshot()
  );
  const [activeCaption, setActiveCaption] = useState<CorrectionRuleEntry | null>(null);
  const [lastSpeechStatus, setLastSpeechStatus] = useState<SpeechDispatchResult | null>(null);

  const [jointEvaluations, setJointEvaluations] = useState<JointRuleEvaluation[]>([]);
  const [overallFormStatus, setOverallFormStatus] = useState<FormTrafficLight>('unavailable');
  const [trackingQuality, setTrackingQuality] = useState<TrackingQuality>('tracking_lost');
  const [calibration, setCalibration] = useState<CalibrationSnapshot>(() =>
    new CalibrationTracker(6).update([])
  );
  const [holdProgress, setHoldProgress] = useState<HoldProgressSnapshot>(() =>
    new HoldEligibilityEngine({ stabilityDelayMs: 500 }).step(0, 'unavailable', false)
  );
  const [safetyInterruption, setSafetyInterruption] = useState<SafetyInterruptionSnapshot>(() =>
    new SafetyInterruptionStateMachine({ redThresholdMs: 3500 }).getSnapshot()
  );
  const [depthProxy, setDepthProxy] = useState<PoseDepthProxySnapshot>(() =>
    new PoseDepthProxyTracker(0.25).update([])
  );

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
      fitMode: 'cover' | 'contain',
      evaluations: readonly JointRuleEvaluation[] = []
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      drawPoseSkeleton(
        ctx,
        landmarks,
        {
          videoWidth: videoW,
          videoHeight: videoH,
          canvasCssWidth: canvasCssSizeRef.current.width,
          canvasCssHeight: canvasCssSizeRef.current.height,
          devicePixelRatio: dprRef.current,
          mirrored: mirroredRef.current,
          fitMode,
        },
        undefined,
        evaluations
      );
    },
    []
  );

  const dispatchVoiceRule = useCallback((ruleId: string, nowMs: number) => {
    const dispatch = correctionQueueRef.current.enqueue(ruleId, nowMs);
    if (dispatch.shouldCancelPrevious) {
      cancelAllSpeech();
    }
    if (dispatch.activeCaption) {
      setActiveCaption(dispatch.activeCaption);
    }
    if (dispatch.dispatched) {
      const prefs = voicePrefsRef.current;
      const result = speakCueText({
        textEn: dispatch.dispatched.entry.textEn,
        textTa: dispatch.dispatched.entry.textTa,
        targetLanguage: prefs.language,
        muted: prefs.muted || !prefs.autoSpeakCues,
        volume: prefs.volume,
        preferredVoiceURI: prefs.selectedVoiceURI,
        cancelPrevious: true,
        onEnd: () => {
          const next = correctionQueueRef.current.markSpeechEnded(performance.now());
          if (next.dispatched) {
            const p = voicePrefsRef.current;
            const followUp = speakCueText({
              textEn: next.dispatched.entry.textEn,
              textTa: next.dispatched.entry.textTa,
              targetLanguage: p.language,
              muted: p.muted || !p.autoSpeakCues,
              volume: p.volume,
              preferredVoiceURI: p.selectedVoiceURI,
              cancelPrevious: false,
            });
            setLastSpeechStatus(followUp);
          }
        },
      });
      // If Tamil OS voice is missing on this browser, synthesize real Tamil audio via /api/tts;
      // only fall back to English audio if the TTS endpoint is unavailable.
      if (
        prefs.language === 'ta' &&
        result.status === 'voice_unavailable_fallback_text' &&
        !prefs.muted &&
        prefs.autoSpeakCues
      ) {
        setLastSpeechStatus({
          ...result,
          spoken: true,
          status: 'speaking',
          voiceName: 'SanaMotion Neural Tamil (ta-IN)',
          voiceLang: 'ta-IN',
          notice: 'Playing Tamil neural voice via SanaMotion Audio.',
        });
        void playRemoteTamilVoiceFallback({
          text: dispatch.dispatched.entry.textTa,
          volume: prefs.volume,
          onEnd: () => {
            const next = correctionQueueRef.current.markSpeechEnded(performance.now());
            if (next.dispatched) {
              const p = voicePrefsRef.current;
              void playRemoteTamilVoiceFallback({
                text: next.dispatched.entry.textTa,
                volume: p.volume,
              });
            }
          },
        }).then((ok) => {
          if (!ok) {
            const enFallback = speakCueText({
              textEn: dispatch.dispatched!.entry.textEn,
              textTa: dispatch.dispatched!.entry.textTa,
              targetLanguage: 'en',
              muted: false,
              volume: prefs.volume,
              cancelPrevious: true,
            });
            setLastSpeechStatus(enFallback);
          }
        });
        return;
      }
      setLastSpeechStatus(result);
    }
  }, []);

  const syncAfterPoseTransition = useCallback((snapshot: GuidedSessionSnapshot) => {
    const { pose, selectedVariant } = snapshot.currentSlot;
    activePoseRef.current = pose;
    activeVariantRef.current = selectedVariant;
    setActivePose(pose);
    setActiveVariant(selectedVariant);
    smootherRef.current.reset();
    holdEngineRef.current.reset();
    depthProxyRef.current.reset();
    safetyMachineRef.current.resetForNewPose();
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
    setActiveCaption(null);
    setHoldProgress(holdEngineRef.current.step(0, 'unavailable', false));
    setDepthProxy(depthProxyRef.current.update([]));
    setSafetyInterruption(safetyMachineRef.current.getSnapshot());
    setSessionSnapshot(snapshot);
  }, []);

  const processFrame = useCallback(
    (
      landmarks: readonly PoseLandmark[],
      deltaMs: number,
      videoW: number,
      videoH: number,
      syncUiNow: boolean
    ) => {
      const evalResult = evaluatePoseFrameConstraints(
        activePoseRef.current,
        landmarks,
        smootherRef.current,
        {
          activeVariant: activeVariantRef.current,
          conditionOverlays: overlaysRef.current,
        }
      );

      const calSnapshot = calibrationRef.current.update(landmarks);
      const prevSafetyState = safetyMachineRef.current.getSnapshot().state;
      const safetySnapshot = safetyMachineRef.current.observeFrame(
        deltaMs,
        evalResult.overallFormStatus,
        activePoseRef.current
      );
      const holdSnapshot = holdEngineRef.current.step(
        deltaMs,
        evalResult.overallFormStatus,
        safetySnapshot.state !== 'active'
      );
      const depthSnapshot = depthProxyRef.current.update(evalResult.evaluations);

      if (prevSafetyState === 'active' && safetySnapshot.state === 'interrupted') {
        sessionControllerRef.current.pause();
        dispatchVoiceRule('safety_interruption', performance.now());
      }

      const canAccumulateHold = holdSnapshot.timerActive && safetySnapshot.state === 'active';
      const tickRes = sessionControllerRef.current.tick(deltaMs, canAccumulateHold);

      if (tickRes.poseChanged) {
        syncAfterPoseTransition(tickRes.snapshot);
      }

      renderLandmarksFrame(landmarks, videoW, videoH, 'contain', evalResult.evaluations);

      if (syncUiNow) {
        setReadiness(evaluateFramingReadiness(landmarks));
        setJointEvaluations(evalResult.evaluations);
        setOverallFormStatus(evalResult.overallFormStatus);
        setTrackingQuality(evalResult.trackingQuality);
        setCalibration(calSnapshot);
        setHoldProgress(holdSnapshot);
        setDepthProxy(depthSnapshot);
        setSafetyInterruption(safetySnapshot);
        setSessionSnapshot(tickRes.snapshot);

        // Emit at most one prioritised bilingual voice cue on active session running frames
        if (tickRes.snapshot.status === 'running' && safetySnapshot.state === 'active') {
          if (evalResult.trackingQuality === 'tracking_lost') {
            dispatchVoiceRule('tracking_low_visibility', performance.now());
          } else {
            const attentionRule =
              evalResult.evaluations.find((e) => e.status === 'red') ??
              evalResult.evaluations.find((e) => e.status === 'amber');
            if (attentionRule) {
              dispatchVoiceRule(attentionRule.jointName, performance.now());
            }
          }
        }
      }
    },
    [dispatchVoiceRule, renderLandmarksFrame, syncAfterPoseTransition]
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
        lastFrameTsRef.current = windowStart;

        const tick = (now: number) => {
          if (loopTokenRef.current !== myToken) return;

          const activeVideo = videoRef.current;
          if (activeVideo && activeVideo.readyState >= 2) {
            const landmarks = handle ? handle.detectVideoFrame(activeVideo, now) : [];
            const deltaMs = Math.max(16, now - (lastFrameTsRef.current || now));
            lastFrameTsRef.current = now;
            const shouldSync = now - lastUiSyncRef.current >= 160;
            if (shouldSync) lastUiSyncRef.current = now;

            processFrame(
              landmarks,
              deltaMs,
              activeVideo.videoWidth || 1280,
              activeVideo.videoHeight || 720,
              shouldSync
            );

            framesInWindow += 1;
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
      processFrame,
      refreshDevices,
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
          processFrame(frame.landmarks, 120, 1280, 720, true);
          setFpsEstimate(8);
        }
        rafIdRef.current = requestAnimationFrame(stepFixture);
      };

      // Render first frame synchronously so UI updates immediately
      const first = sequence.frames[0]!;
      processFrame(first.landmarks, 120, 1280, 720, true);
      rafIdRef.current = requestAnimationFrame(stepFixture);
    },
    [activeFixtureId, processFrame, stopTracksAndLoop, syncCanvasBackingDimensions]
  );

  const selectActivePoseSlug = useCallback((slug: string) => {
    const found = STARTER_POSE_CATALOG.find((p) => p.slug === slug);
    if (!found) return;
    activePoseRef.current = found;
    activeVariantRef.current = null;
    setActivePose(found);
    setActiveVariant(null);
    smootherRef.current.reset();
    holdEngineRef.current.reset();
    depthProxyRef.current.reset();
    safetyMachineRef.current.resetForNewPose();
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
    setActiveCaption(null);
    setHoldProgress(holdEngineRef.current.step(0, 'unavailable', false));
    setDepthProxy(depthProxyRef.current.update([]));
    setSafetyInterruption(safetyMachineRef.current.getSnapshot());
  }, []);

  const startGuidedSession = useCallback(() => {
    const next = sessionControllerRef.current.start();
    syncAfterPoseTransition(next);
    if (cameraStatus === 'idle' && sourceMode !== 'fixture_replay') {
      void startCamera();
    }
  }, [cameraStatus, sourceMode, startCamera, syncAfterPoseTransition]);

  const pauseGuidedSession = useCallback(() => {
    const next = sessionControllerRef.current.pause();
    cancelAllSpeech();
    setSessionSnapshot(next);
  }, []);

  const resumeGuidedSession = useCallback(() => {
    if (safetyMachineRef.current.getSnapshot().state !== 'active') return;
    const next = sessionControllerRef.current.resume();
    setSessionSnapshot(next);
  }, []);

  const skipGuidedPose = useCallback(() => {
    const res = sessionControllerRef.current.skipPose();
    syncAfterPoseTransition(res.snapshot);
  }, [syncAfterPoseTransition]);

  const nextGuidedPose = useCallback(() => {
    const res = sessionControllerRef.current.nextPose();
    syncAfterPoseTransition(res.snapshot);
  }, [syncAfterPoseTransition]);

  const prevGuidedPose = useCallback(() => {
    const res = sessionControllerRef.current.previousPose();
    syncAfterPoseTransition(res.snapshot);
  }, [syncAfterPoseTransition]);

  const stopGuidedSession = useCallback(() => {
    const next = sessionControllerRef.current.stop();
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
    setActiveCaption(null);
    stopTracksAndLoop();
    setSessionSnapshot(next);
    setCameraStatus(supportsGetUserMedia() ? 'idle' : 'unsupported');
  }, [stopTracksAndLoop]);

  const switchSessionVariant = useCallback(
    (variantSlug: string | null): { switched: boolean; reason?: string } => {
      const res = sessionControllerRef.current.switchVariant(variantSlug);
      if (!res.switched) return { switched: false, reason: res.reason };

      activeVariantRef.current = res.snapshot.currentSlot.selectedVariant;
      setActiveVariant(res.snapshot.currentSlot.selectedVariant);
      smootherRef.current.reset();
      holdEngineRef.current.reset();
      setHoldProgress(holdEngineRef.current.step(0, 'unavailable', false));
      setSessionSnapshot(res.snapshot);
      correctionQueueRef.current.clearAll();
      cancelAllSpeech();
      dispatchVoiceRule('variant_switched', performance.now());
      return { switched: true };
    },
    [dispatchVoiceRule]
  );

  const triggerManualSafetyStop = useCallback(() => {
    const snap = safetyMachineRef.current.triggerInterruption(
      'user_pain_or_dizziness',
      activePoseRef.current
    );
    const paused = sessionControllerRef.current.pause();
    setSessionSnapshot(paused);
    setSafetyInterruption(snap);
    dispatchVoiceRule('safety_interruption', performance.now());
  }, [dispatchVoiceRule]);

  const switchToOfferedVariant = useCallback(() => {
    const snap = safetyMachineRef.current.getSnapshot();
    if (snap.offeredVariant) {
      sessionControllerRef.current.switchVariant(snap.offeredVariant.slug);
      activeVariantRef.current = snap.offeredVariant;
      setActiveVariant(snap.offeredVariant);
    }
    const resumed = safetyMachineRef.current.resumeExplicitly();
    smootherRef.current.reset();
    holdEngineRef.current.reset();
    setHoldProgress(holdEngineRef.current.step(0, 'unavailable', false));
    setSafetyInterruption(resumed);
    setSessionSnapshot(sessionControllerRef.current.getSnapshot());
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
    dispatchVoiceRule('variant_switched', performance.now());
  }, [dispatchVoiceRule]);

  const resumeAfterSafetyStop = useCallback(() => {
    const resumed = safetyMachineRef.current.resumeExplicitly();
    smootherRef.current.reset();
    setSafetyInterruption(resumed);
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
  }, []);

  const endSessionFromSafetyStop = useCallback(() => {
    const stopped = safetyMachineRef.current.endSessionFromStop();
    const ended = sessionControllerRef.current.stop();
    stopTracksAndLoop();
    correctionQueueRef.current.clearAll();
    cancelAllSpeech();
    setActiveCaption(null);
    setSafetyInterruption(stopped);
    setSessionSnapshot(ended);
    setCameraStatus(supportsGetUserMedia() ? 'idle' : 'unsupported');
  }, [stopTracksAndLoop]);

  const resetCalibration = useCallback(() => {
    calibrationRef.current.reset();
    setCalibration(calibrationRef.current.update([]));
  }, []);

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

  // Handle browser tab backgrounding cleanly: pause active session & cancel speech
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const snap = sessionControllerRef.current.pause();
        setSessionSnapshot(snap);
        cancelAllSpeech();
      }
    };
    const handlePageHide = () => {
      cancelAllSpeech();
      stopTracksAndLoop();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [stopTracksAndLoop]);

  // Countdown rest interval only while resting between poses
  useEffect(() => {
    if (sessionSnapshot.status !== 'resting') return undefined;
    const timer = window.setInterval(() => {
      const res = sessionControllerRef.current.tick(250, false);
      if (res.poseChanged) {
        syncAfterPoseTransition(res.snapshot);
      } else {
        setSessionSnapshot(res.snapshot);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [sessionSnapshot.status, syncAfterPoseTransition]);

  // Stop camera tracks and clear speech immediately if the user signs out
  useEffect(() => {
    return useAuthStore.subscribe((state, prev) => {
      if (prev.accessToken && !state.accessToken) {
        stopCamera();
        cancelAllSpeech();
      }
    });
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      stopTracksAndLoop();
      cancelAllSpeech();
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
    activePose,
    activeVariant,
    sessionSnapshot,
    activeCaption,
    lastSpeechStatus,
    jointEvaluations,
    overallFormStatus,
    trackingQuality,
    calibration,
    holdProgress,
    depthProxy,
    safetyInterruption,
    selectActivePoseSlug,
    startGuidedSession,
    pauseGuidedSession,
    resumeGuidedSession,
    skipGuidedPose,
    nextGuidedPose,
    prevGuidedPose,
    stopGuidedSession,
    switchSessionVariant,
    triggerManualSafetyStop,
    switchToOfferedVariant,
    resumeAfterSafetyStop,
    endSessionFromSafetyStop,
    resetCalibration,
  };
}
