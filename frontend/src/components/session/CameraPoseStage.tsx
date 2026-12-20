import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FlipHorizontal2,
  ListChecks,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Square,
  SwitchCamera,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PROGRESSION_RULE_VERSION,
  STARTER_POSE_CATALOG,
  type AdaptiveProgressionDecision,
  type StreakCalculationResult,
  type TransitionSessionInput,
} from '@yoga/shared';
import { completeSessionApi, startSessionApi, transitionSessionApi } from '../../api/sessions';
import {
  useCameraPoseStream,
  type UseCameraPoseStreamOptions,
} from '../../hooks/useCameraPoseStream';
import { useAuthStore } from '../../store/useAuthStore';
import { useVoiceStore } from '../../store/useVoiceStore';
import {
  SYNTHETIC_LANDMARK_SEQUENCES,
  type SyntheticLandmarkSequence,
} from '../../vision/landmarkFixtures';
import { MEDIAPIPE_ASSETS } from '../../vision/types';
import { Alert, Badge, Button, Dialog, Select, useToast } from '../ui';
import { MuscleAnatomyPanel } from './MuscleAnatomyPanel';
import { PoseReferenceIllustration } from '../ui/PoseReferenceIllustration';

const READINESS_BADGE_MAP: Record<
  string,
  { variant: 'moss' | 'gold' | 'vermilion' | 'stone'; label: string }
> = {
  ready: { variant: 'moss', label: 'Framing Ready' },
  partial_body: { variant: 'gold', label: 'Partial Body Framed' },
  low_visibility: { variant: 'vermilion', label: 'Low Visibility' },
  no_person: { variant: 'stone', label: 'Waiting for Pose' },
};

const FORM_BADGE_MAP: Record<
  string,
  { variant: 'moss' | 'gold' | 'vermilion' | 'stone'; label: string }
> = {
  green: { variant: 'moss', label: 'Aligned (Green)' },
  amber: { variant: 'gold', label: 'Mild Drift (Amber)' },
  red: { variant: 'vermilion', label: 'Outside Target (Red)' },
  unavailable: { variant: 'stone', label: 'Tracking Unavailable' },
};

const FRAMING_TIPS = [
  'Full body visible: Keep head, shoulders, hips, knees, and ankles in frame.',
  'Sufficient light: Face soft even lighting; avoid bright windows behind you.',
  'Suitable distance: Place your device 2–3 metres away at chest/hip height.',
  'Stable device: Prop your laptop or phone securely so the camera stays still.',
  'Plain background: Avoid busy patterns or other moving people in view.',
  'Fitted clothing: Contrast against the background helps landmark stability.',
];

interface UnsyncedSessionDraft {
  targetSessionId: string | null;
  status: 'completed' | 'stopped_safety' | 'abandoned';
  payload: TransitionSessionInput;
  prePainRating: number;
  savedAt: string;
}

const UNSYNCED_DRAFT_KEY = 'yoga_unsynced_session_draft';

function readUnsyncedDraft(): UnsyncedSessionDraft | null {
  try {
    const raw = window.sessionStorage.getItem(UNSYNCED_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UnsyncedSessionDraft;
  } catch {
    return null;
  }
}

function buildStepByStepInstructions(
  instructionsEn: string,
  instructionsTa: string,
  breathingCueEn: string,
  breathingCueTa: string
): Array<{ stepNumber: number; textEn: string; textTa: string }> {
  const splitParts = (text: string) =>
    text
      .split(/(?<=[.!?।])\s+|;\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const enParts = splitParts(instructionsEn);
  const taParts = splitParts(instructionsTa);
  const steps = enParts.map((textEn, idx) => ({
    stepNumber: idx + 1,
    textEn,
    textTa: taParts[idx] ?? (idx === 0 ? instructionsTa : ''),
  }));

  if (breathingCueEn.trim()) {
    steps.push({
      stepNumber: steps.length + 1,
      textEn: `Breathe: ${breathingCueEn.trim()}`,
      textTa: breathingCueTa.trim() ? `மூச்சு: ${breathingCueTa.trim()}` : '',
    });
  }

  return steps;
}

export function CameraPoseStage(options: UseCameraPoseStreamOptions) {
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showStepsOverlay, setShowStepsOverlay] = useState(true);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'all' | 'camera' | 'anatomy'>('all');
  const [persistedSessionId, setPersistedSessionId] = useState<string | null>(null);
  const [prePainRating, setPrePainRating] = useState(2);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInTargetStatus, setCheckInTargetStatus] = useState<
    'completed' | 'stopped_safety' | 'abandoned'
  >('completed');
  const [postPainRating, setPostPainRating] = useState(2);
  const [postPainNotes, setPostPainNotes] = useState('');
  const [postWorseningSymptoms, setPostWorseningSymptoms] = useState(false);
  const [savingCheckIn, setSavingCheckIn] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [unsyncedDraft, setUnsyncedDraft] = useState<UnsyncedSessionDraft | null>(() =>
    readUnsyncedDraft()
  );
  const [retryingDraftSync, setRetryingDraftSync] = useState(false);
  const [savedSummary, setSavedSummary] = useState<{
    savedPainLog: boolean;
    status: string;
    streak: StreakCalculationResult | null;
    decision: AdaptiveProgressionDecision | null;
  } | null>(null);

  const voiceMuted = useVoiceStore((s) => s.muted);
  const voiceVolume = useVoiceStore((s) => s.volume);
  const voiceLanguage = useVoiceStore((s) => s.voiceLanguage);
  const setVoiceMuted = useVoiceStore((s) => s.setMuted);
  const setVoiceVolume = useVoiceStore((s) => s.setVolume);
  const setVoiceLanguage = useVoiceStore((s) => s.setVoiceLanguage);

  const {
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
  } = useCameraPoseStream(options);

  const readinessMeta = READINESS_BADGE_MAP[readiness.status] ?? {
    variant: 'stone' as const,
    label: readiness.status,
  };

  const formMeta = FORM_BADGE_MAP[overallFormStatus] ?? FORM_BADGE_MAP.unavailable!;

  const isRunningFixture = sourceMode === 'fixture_replay' && activeLoopCount > 0;
  const isLiveActive = sourceMode === 'live_camera' && cameraStatus === 'active';

  const currentSlot = sessionSnapshot.currentSlot;
  const isSessionPlaying =
    sessionSnapshot.status === 'running' || sessionSnapshot.status === 'resting';

  function buildPoseOutcomes(): TransitionSessionInput['poseOutcomes'] {
    const coverageRatio = Math.max(0, Math.min(1, holdProgress.coveragePct / 100));
    const consistency = holdProgress.descriptiveConsistencyScore ?? 0;
    return sessionSnapshot.slots.map((slot) => ({
      poseSlug: slot.pose.slug,
      variantSlug: slot.selectedVariant?.slug ?? null,
      sequenceOrder: slot.sequenceOrder,
      phase: slot.phase,
      plannedSeconds: Math.max(10, Math.min(600, slot.plannedHoldSeconds)),
      wallClockSeconds: Math.max(0, Math.round(slot.wallClockMs / 1000)),
      validHoldSeconds: Math.max(0, Math.round(slot.validHoldMs / 1000)),
      status: slot.completed
        ? 'completed'
        : slot.skipped
          ? 'skipped'
          : checkInTargetStatus === 'stopped_safety'
            ? 'stopped_safety'
            : 'pending',
      greenPercent: Math.max(0, Math.min(100, consistency)),
      amberPercent: Math.max(0, Math.min(100, 100 - consistency)),
      redPercent: 0,
      avgAngleDeg: null,
      estimatedDepthRatio: depthProxy.smoothedDepth,
      lowVisibilityRatio: Number((1 - coverageRatio).toFixed(2)),
    }));
  }

  function handleStartOrResume() {
    if (sessionSnapshot.status === 'paused') {
      resumeGuidedSession();
      return;
    }

    setSavedSummary(null);
    setCheckInError(null);
    startGuidedSession();

    if (!accessToken) {
      return;
    }

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    void startSessionApi(
      {
        timezone,
        ruleVersion: PROGRESSION_RULE_VERSION,
        prePainRating,
        poses: sessionSnapshot.slots.map((slot) => ({
          poseSlug: slot.pose.slug,
          variantSlug: slot.selectedVariant?.slug ?? null,
          sequenceOrder: slot.sequenceOrder,
          phase: slot.phase,
          plannedSeconds: Math.max(10, Math.min(600, slot.plannedHoldSeconds)),
        })),
      },
      accessToken,
      markSessionExpired
    )
      .then((created) => {
        setPersistedSessionId(created.id);
      })
      .catch((err) => {
        const message =
          err instanceof Error ? err.message : 'Unable to persist session start on server.';
        showToast('Session running locally — server sync notice: ' + message, 'warning');
      });
  }

  function openPostSessionCheckIn(targetStatus: 'completed' | 'stopped_safety' | 'abandoned') {
    setCheckInTargetStatus(targetStatus);
    setPostPainRating(prePainRating);
    setPostPainNotes('');
    setPostWorseningSymptoms(targetStatus === 'stopped_safety');
    setCheckInError(null);
    setCheckInOpen(true);
  }

  async function handleSavePostSessionCheckIn(confirmPainSave: boolean) {
    setSavingCheckIn(true);
    setCheckInError(null);

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const payload: TransitionSessionInput = {
      status: checkInTargetStatus,
      timezone,
      ruleVersion: PROGRESSION_RULE_VERSION,
      totalWallClockSeconds: Math.max(0, Math.round(sessionSnapshot.totalWallClockMs / 1000)),
      totalValidHoldSeconds: Math.max(0, Math.round(sessionSnapshot.totalValidHoldMs / 1000)),
      trackingCoveragePct: holdProgress.coveragePct,
      overallFormScore: holdProgress.descriptiveConsistencyScore,
      notes: postPainNotes.trim() || undefined,
      poseOutcomes: buildPoseOutcomes(),
      safetyEvents:
        checkInTargetStatus === 'stopped_safety'
          ? [
              {
                poseSlug: activePose.slug,
                eventType: 'user_stopped_pain',
                severity: 'hard_stop',
                details:
                  safetyInterruption.stopInstructionEn ||
                  'User stopped session via pain/dizziness safety control.',
              },
            ]
          : [],
      postPainCheckConfirmed: confirmPainSave,
      ...(confirmPainSave
        ? {
            postPainRating,
            postPainNotes: postPainNotes.trim() || undefined,
            postWorseningSymptoms,
          }
        : { postWorseningSymptoms }),
    };

    if (!accessToken) {
      setSavingCheckIn(false);
      setCheckInOpen(false);
      setSavedSummary({
        savedPainLog: false,
        status: checkInTargetStatus,
        streak: null,
        decision: null,
      });
      showToast(
        confirmPainSave
          ? 'Sign in to store your post-session check-in in history. Local session ended safely.'
          : 'Session ended locally without saving a pain entry.',
        'info'
      );
      return;
    }

    try {
      let targetSessionId = persistedSessionId;
      if (!targetSessionId) {
        const started = await startSessionApi(
          {
            timezone,
            ruleVersion: PROGRESSION_RULE_VERSION,
            prePainRating,
          },
          accessToken,
          markSessionExpired
        );
        targetSessionId = started.id;
        setPersistedSessionId(started.id);
      }

      const result =
        checkInTargetStatus === 'completed'
          ? await completeSessionApi(targetSessionId, payload, accessToken, markSessionExpired)
          : await transitionSessionApi(targetSessionId, payload, accessToken, markSessionExpired);

      setSavedSummary({
        savedPainLog: Boolean(result.postPainLog),
        status: result.session.status,
        streak: result.streak,
        decision: result.progressionDecision,
      });
      setPersistedSessionId(null);
      window.sessionStorage.removeItem(UNSYNCED_DRAFT_KEY);
      setUnsyncedDraft(null);
      setCheckInOpen(false);
      showToast(
        result.postPainLog
          ? 'Session and confirmed pain check-in saved.'
          : 'Session summary saved (pain log skipped).',
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save session check-in.';
      const draft: UnsyncedSessionDraft = {
        targetSessionId: persistedSessionId,
        status: checkInTargetStatus,
        payload,
        prePainRating,
        savedAt: new Date().toISOString(),
      };
      try {
        window.sessionStorage.setItem(UNSYNCED_DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // Ignore storage quota issues cleanly
      }
      setUnsyncedDraft(draft);
      setCheckInError(
        `${msg} Your completed session details are preserved locally — click Retry Server Sync when online.`
      );
    } finally {
      setSavingCheckIn(false);
    }
  }

  async function handleRetryUnsyncedDraft() {
    if (!unsyncedDraft || !accessToken) return;
    setRetryingDraftSync(true);
    try {
      let sid = unsyncedDraft.targetSessionId;
      if (!sid) {
        const started = await startSessionApi(
          {
            timezone: unsyncedDraft.payload.timezone,
            ruleVersion: PROGRESSION_RULE_VERSION,
            prePainRating: unsyncedDraft.prePainRating,
          },
          accessToken,
          markSessionExpired
        );
        sid = started.id;
      }
      const result =
        unsyncedDraft.status === 'completed'
          ? await completeSessionApi(sid, unsyncedDraft.payload, accessToken, markSessionExpired)
          : await transitionSessionApi(sid, unsyncedDraft.payload, accessToken, markSessionExpired);

      window.sessionStorage.removeItem(UNSYNCED_DRAFT_KEY);
      setUnsyncedDraft(null);
      setSavedSummary({
        savedPainLog: Boolean(result.postPainLog),
        status: result.session.status,
        streak: result.streak,
        decision: result.progressionDecision,
      });
      showToast('Unsynced local session recovered and saved to server.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Server still unreachable — local copy kept safely.',
        'warning'
      );
    } finally {
      setRetryingDraftSync(false);
    }
  }

  const completedPosesCount = sessionSnapshot.slots.filter((s) => s.completed).length;
  const showPreSessionBriefing =
    sessionSnapshot.status === 'ready' && !isLiveActive && !isRunningFixture;

  const stepByStepList = buildStepByStepInstructions(
    activeVariant ? activeVariant.instructionsEn : activePose.instructionsEn,
    activeVariant ? activeVariant.instructionsTa : activePose.instructionsTa,
    activePose.breathingCueEn,
    activePose.breathingCueTa
  );
  const activeStepIndex =
    stepByStepList.length > 0
      ? Math.min(
          stepByStepList.length - 1,
          Math.floor((holdProgress.coveragePct / 100) * stepByStepList.length)
        )
      : 0;
  const wrongJoints = jointEvaluations.filter((ev) => ev.status === 'red' || ev.status === 'amber');

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }

  return (
    <div className="space-y-6">
      <Alert variant="info" title="On-Device Privacy Guarantee">
        All webcam frames and 33 MediaPipe body landmarks stay 100% inside your browser memory. Raw
        video, snapshots, and raw landmark streams are never uploaded or logged.
      </Alert>

      {unsyncedDraft && (
        <Alert variant="warning" title="Locally Saved Session (Unsynced with Server)">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              Your session ({unsyncedDraft.status}, saved{' '}
              {new Date(unsyncedDraft.savedAt).toLocaleTimeString()}) could not reach the API yet
              and is preserved safely in browser memory.
            </span>
            <div className="flex gap-2">
              {accessToken && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={retryingDraftSync}
                  onClick={() => void handleRetryUnsyncedDraft()}
                >
                  {retryingDraftSync ? 'Syncing…' : 'Retry Server Sync'}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  window.sessionStorage.removeItem(UNSYNCED_DRAFT_KEY);
                  setUnsyncedDraft(null);
                }}
              >
                Discard Draft
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Guided Session Player Header */}
      <section
        aria-label="Guided Session Player"
        className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[5px_6px_0_rgba(170,137,80,0.45)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge surface="light" variant="moss">
                Pose {sessionSnapshot.currentIndex + 1} of {sessionSnapshot.totalPoses}
              </Badge>
              <Badge surface="light" variant="gold">
                {currentSlot.phase}
              </Badge>
              <Badge
                surface="light"
                variant={
                  sessionSnapshot.status === 'completed'
                    ? 'moss'
                    : sessionSnapshot.status === 'stopped'
                      ? 'vermilion'
                      : sessionSnapshot.status === 'paused'
                        ? 'gold'
                        : 'blossom'
                }
              >
                Session: {sessionSnapshot.status}
              </Badge>
            </div>
            <h2 className="font-display mt-2 text-2xl font-bold text-[#14231B]">
              {activePose.commonNameEn}{' '}
              <span className="text-base font-normal text-[#A94C36]">
                ({activePose.sanskritName})
              </span>
            </h2>
            <p className="font-tamil text-xs font-medium text-[#5A5244]">
              {activePose.commonNameTa}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-right">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A5244]">
                Completed Reps
              </span>
              <span className="font-numeric text-2xl font-bold text-[#14231B]">
                {completedPosesCount} / {sessionSnapshot.totalPoses}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A5244]">
                Remaining Hold
              </span>
              <span className="font-numeric text-2xl font-bold text-[#14231B]">
                {sessionSnapshot.status === 'resting'
                  ? `Rest ${Math.ceil(sessionSnapshot.restRemainingMs / 1000)}s`
                  : `${sessionSnapshot.poseRemainingSeconds}s`}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#5A5244]">
                Valid Hold / Wall Clock
              </span>
              <span className="font-numeric text-sm font-bold text-[#294C36]">
                {(currentSlot.validHoldMs / 1000).toFixed(1)}s /{' '}
                {(currentSlot.wallClockMs / 1000).toFixed(1)}s
              </span>
            </div>
          </div>
        </div>

        {/* Overall session progress bar */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#5A5244]">
            <span>{sessionSnapshot.sessionTitle}</span>
            <span>{sessionSnapshot.progressPct}% overall hold progress</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5D7B9]">
            <div
              className="h-full bg-[#294C36] transition-all duration-200"
              style={{ width: `${sessionSnapshot.progressPct}%` }}
            />
          </div>
        </div>

        {/* Pre-Session Briefing with Reference Image & Instructions (before starting) */}
        <div
          className={`mt-4 grid items-center gap-4 rounded-lg border border-[#AA8950]/35 bg-[#F2E9D5] p-3.5 text-xs ${
            showPreSessionBriefing ? 'md:grid-cols-12' : 'sm:grid-cols-2'
          }`}
        >
          {showPreSessionBriefing && (
            <div className="md:col-span-4">
              <PoseReferenceIllustration
                poseSlug={activePose.slug}
                imageUrl={activePose.referenceImageUrl}
                title={activePose.commonNameEn}
              />
            </div>
          )}
          <div className={showPreSessionBriefing ? 'space-y-2 md:col-span-8' : ''}>
            <p className="font-bold text-[#14231B]">Step-by-Step Posture Guide</p>
            <ol className="mt-1.5 space-y-1.5">
              {stepByStepList.map((step) => (
                <li
                  key={step.stepNumber}
                  className="flex items-start gap-2 rounded-md border border-[#AA8950]/25 bg-[#FAF7EF]/80 px-2.5 py-1.5"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#183629] font-mono text-[10px] font-bold text-[#FAF7EF]">
                    {step.stepNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-[#211F1B]">{step.textEn}</p>
                    {step.textTa && (
                      <p className="font-tamil text-[11px] text-[#5A5244]">{step.textTa}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Player Controls & Safe Variant Switcher */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#AA8950]/25 pt-4">
          <div className="flex flex-wrap gap-2">
            {isSessionPlaying ? (
              <Button variant="outline" surface="light" size="sm" onClick={pauseGuidedSession}>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause Session
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={
                  sessionSnapshot.status === 'completed' ||
                  sessionSnapshot.status === 'stopped' ||
                  safetyInterruption.state !== 'active'
                }
                onClick={handleStartOrResume}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {sessionSnapshot.status === 'paused' ? 'Resume Session' : 'Start Guided Session'}
              </Button>
            )}

            <Button
              variant="outline"
              surface="light"
              size="sm"
              disabled={sessionSnapshot.currentIndex === 0}
              onClick={prevGuidedPose}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Prev
            </Button>

            <Button
              variant="outline"
              surface="light"
              size="sm"
              disabled={sessionSnapshot.currentIndex >= sessionSnapshot.totalPoses - 1}
              onClick={nextGuidedPose}
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="outline"
              surface="light"
              size="sm"
              disabled={
                sessionSnapshot.status === 'completed' || sessionSnapshot.status === 'stopped'
              }
              onClick={skipGuidedPose}
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
              Skip Pose
            </Button>

            <Button
              variant="destructive"
              size="sm"
              disabled={sessionSnapshot.status === 'stopped'}
              onClick={() => setConfirmEndOpen(true)}
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              End Session
            </Button>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            {sessionSnapshot.status === 'ready' && (
              <div className="min-w-[165px]">
                <Select
                  surface="light"
                  label="Pre-Session Pain (0–10)"
                  value={String(prePainRating)}
                  onChange={(val) => setPrePainRating(Number(val))}
                  options={[
                    { value: '0', label: '0 — No pain' },
                    { value: '1', label: '1 — Minimal' },
                    { value: '2', label: '2 — Mild stiffness' },
                    { value: '3', label: '3 — Mild discomfort' },
                    { value: '4', label: '4 — Moderate' },
                    { value: '5', label: '5 — Moderate' },
                    { value: '6', label: '6 — Uncomfortable' },
                    { value: '7', label: '7 — High' },
                    { value: '8', label: '8 — Severe' },
                  ]}
                />
              </div>
            )}
            <div className="min-w-[230px]">
              <Select
                surface="light"
                label="Easier Variant for Active Pose"
                value={activeVariant?.slug ?? ''}
                onChange={(val) => {
                  const res = switchSessionVariant(val === '' ? null : val);
                  if (!res.switched && res.reason) {
                    showToast(res.reason, 'error');
                  }
                }}
                options={[
                  { value: '', label: `Base: ${activePose.commonNameEn}` },
                  ...activePose.variants.map((v) => ({
                    value: v.slug,
                    label: `Variant: ${v.titleEn}`,
                  })),
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Accessible Live Bilingual Voice Captions & Quick Controls */}
      <section
        aria-label="Live Bilingual Voice Guidance and Captions"
        className="rounded-xl border-2 border-[#211F1B] bg-[#14231B] p-4 text-[#FAF6EC]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant={voiceMuted ? 'stone' : 'moss'}>
              {voiceMuted
                ? 'Voice Muted'
                : `Voice: ${voiceLanguage === 'ta' ? 'தமிழ் (ta-IN)' : 'English'}`}
            </Badge>
            {lastSpeechStatus?.spoken ? (
              <span className="text-[#cfe0c0]">
                Speaking ({lastSpeechStatus.voiceName} · {lastSpeechStatus.voiceLang})
              </span>
            ) : (
              <span className="text-[#e5c98f]">
                {lastSpeechStatus?.notice ??
                  'On-screen Tamil & English text captions always remain active alongside voice.'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVoiceLanguage(voiceLanguage === 'en' ? 'ta' : 'en')}
            >
              Language: {voiceLanguage === 'en' ? 'English' : 'தமிழ்'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              aria-pressed={voiceMuted}
              onClick={() => setVoiceMuted(!voiceMuted)}
            >
              {voiceMuted ? (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  Unmute
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Mute
                </>
              )}
            </Button>

            <label className="flex items-center gap-1.5 text-xs text-[#C9D2C4]">
              <span>Vol</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                aria-label="Voice guidance volume"
                value={voiceVolume}
                onChange={(e) => setVoiceVolume(Number(e.target.value))}
                className="w-20 accent-[#AA8950]"
              />
            </label>
          </div>
        </div>

        <div
          aria-live="polite"
          className="mt-3 rounded-lg border border-[#AA8950]/40 bg-[#0A130E] px-4 py-3 text-sm"
        >
          {activeCaption ? (
            <div>
              <p className="font-semibold text-[#FAF6EC]">{activeCaption.textEn}</p>
              <p className="font-tamil mt-1 text-xs text-[#E9A6B7]">{activeCaption.textTa}</p>
            </div>
          ) : (
            <p className="text-xs text-[#C9D2C4]">
              Caption feed ready — one prioritized alignment cue will appear here cleanly when
              needed without repetitive chatter.
            </p>
          )}
        </div>
      </section>

      {safetyInterruption.state === 'interrupted' && (
        <Alert variant="error" title="Safety Interruption — Practice Paused">
          <div className="space-y-3">
            <p className="font-semibold">{safetyInterruption.stopInstructionEn}</p>
            {safetyInterruption.stopInstructionTa && (
              <p className="font-tamil text-xs opacity-90">
                {safetyInterruption.stopInstructionTa}
              </p>
            )}
            <p className="text-xs opacity-90">
              Practice will <strong>not</strong> resume automatically. Choose one explicit option
              below when ready:
            </p>
            <div className="flex flex-wrap gap-2">
              {safetyInterruption.offeredVariant && (
                <Button variant="primary" size="sm" onClick={switchToOfferedVariant}>
                  Switch to Variant: {safetyInterruption.offeredVariant.titleEn} (Demo)
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={resumeAfterSafetyStop}>
                I Feel Safe — Resume Gently
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  endSessionFromSafetyStop();
                  openPostSessionCheckIn('stopped_safety');
                }}
              >
                End Session Safely
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {sessionSnapshot.status === 'completed' && !savedSummary && !checkInOpen && (
        <Alert variant="success" title="Guided Session Completed — Confirm Pain Check-In">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs">
              Review your post-session comfort rating (0–10) before saving this session&apos;s pain
              log and progression update.
            </p>
            <Button variant="primary" size="sm" onClick={() => openPostSessionCheckIn('completed')}>
              Confirm Post-Session Pain Check-In
            </Button>
          </div>
        </Alert>
      )}

      {savedSummary && (
        <Alert variant="info" title="Post-Session Check-In Summary">
          <div className="space-y-1 text-xs">
            <p>
              Recorded status: <strong>{savedSummary.status}</strong> &bull; Pain check-in:{' '}
              <strong>
                {savedSummary.savedPainLog ? 'Confirmed & Saved' : 'Not saved (skipped or guest)'}
              </strong>
              {savedSummary.streak && (
                <>
                  {' '}
                  &bull; Active streak:{' '}
                  <strong>{savedSummary.streak.currentStreakDays} day(s)</strong>
                </>
              )}
            </p>
            {savedSummary.decision && (
              <p className="text-[#5A5244]">{savedSummary.decision.reason}</p>
            )}
          </div>
        </Alert>
      )}

      {safetyInterruption.state === 'stopped' && (
        <Alert variant="warning" title="Session Stopped by User Safety Control">
          Session timer and camera were stopped cleanly. Rest comfortably and consult a qualified
          healthcare professional if symptoms persist.
        </Alert>
      )}

      {/* Mobile panel filter strip — safety & player above always remain visible */}
      <div
        className="flex flex-wrap items-center gap-2 lg:hidden"
        role="group"
        aria-label="Mobile view layout"
      >
        <Button
          variant={mobilePanel === 'all' ? 'primary' : 'outline'}
          surface="light"
          size="sm"
          onClick={() => setMobilePanel('all')}
        >
          Show All
        </Button>
        <Button
          variant={mobilePanel === 'camera' ? 'primary' : 'outline'}
          surface="light"
          size="sm"
          onClick={() => setMobilePanel('camera')}
        >
          Live Camera
        </Button>
        <Button
          variant={mobilePanel === 'anatomy' ? 'primary' : 'outline'}
          surface="light"
          size="sm"
          onClick={() => setMobilePanel('anatomy')}
        >
          Muscle Anatomy Map
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        {/* Left / Main Viewport */}
        <div
          className={`space-y-4 lg:col-span-7 xl:col-span-8 ${
            mobilePanel === 'anatomy' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#14231B] p-4 text-[#FAF6EC] shadow-[6px_7px_0_rgba(170,137,80,0.45)]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isLiveActive ? 'moss' : isRunningFixture ? 'blossom' : 'stone'}>
                  {isLiveActive
                    ? 'Camera Active (Local)'
                    : isRunningFixture
                      ? 'Synthetic 33-Landmark Replay'
                      : `Camera: ${cameraStatus}`}
                </Badge>
                <Badge variant={visionStatus === 'ready' ? 'gold' : 'stone'}>
                  MediaPipe {visionStatus}
                </Badge>
                <Badge variant={trackingQuality === 'good' ? 'gold' : 'stone'}>
                  Tracking: {trackingQuality.replace(/_/g, ' ')}
                </Badge>
                <Badge variant={formMeta.variant}>Form: {formMeta.label}</Badge>
                {fpsEstimate > 0 && <Badge variant="outline">{fpsEstimate} fps</Badge>}
              </div>

              <span className="font-numeric text-[11px] text-[#C9D2C4]">
                {readiness.validLandmarksCount}/33 landmarks ·{' '}
                {Math.round(readiness.averageVisibility * 100)}% avg vis
              </span>
            </div>

            {/* Active Pose & Variant Selector */}
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <Select
                label="Active Posture Rule Set"
                value={activePose.slug}
                onChange={selectActivePoseSlug}
                options={STARTER_POSE_CATALOG.map((p) => ({
                  value: p.slug,
                  label: `${p.commonNameEn} (${p.sanskritName})`,
                }))}
              />
              <div className="flex flex-col justify-end rounded-lg border border-[#AA8950]/35 bg-[#192D21] px-3 py-2 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#AA8950]">
                  Active Variant / Rule Source
                </span>
                <span className="mt-0.5 font-semibold text-[#FAF6EC]">
                  {activeVariant ? activeVariant.titleEn : 'Base Pose'} · Demo Rules (Non-Clinical)
                </span>
              </div>
            </div>

            {/* Full-Screen Camera + Skeleton & HUD Overlay Stage */}
            <div
              ref={stageRef}
              className={
                isFullscreen ? 'fixed inset-0 z-50 flex flex-col bg-[#0A130E]' : 'relative w-full'
              }
            >
              <div
                ref={containerRef}
                className={`relative w-full overflow-hidden border border-[#AA8950]/50 bg-[#0A130E] ${
                  isFullscreen
                    ? 'h-full flex-1 rounded-none border-0'
                    : 'min-h-[540px] rounded-lg lg:h-[calc(100vh-6rem)]'
                }`}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-contain transition-opacity ${
                    isLiveActive ? 'opacity-100' : 'opacity-0'
                  } ${mirrored ? '-scale-x-100' : ''}`}
                />
                <canvas
                  ref={canvasRef}
                  aria-label="Live 33-landmark pose skeleton overlay"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />

                {/* Top HUD Overlay: Active Pose (left) + Reps, Remaining Timer & Fullscreen (right) */}
                <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
                  <div className="pointer-events-auto max-w-md rounded-xl border border-[#B9A16A]/45 bg-[#10271D]/88 px-3.5 py-2 text-xs text-[#FAF7EF] backdrop-blur-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#183629] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#B9A16A]">
                        Pose {sessionSnapshot.currentIndex + 1}/{sessionSnapshot.totalPoses}
                      </span>
                      <span className="rounded bg-[#183629] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#DCE7D2] uppercase">
                        {currentSlot.phase}
                      </span>
                      <Badge variant={formMeta.variant}>{formMeta.label}</Badge>
                    </div>
                    <p className="font-editorial mt-1 text-base font-bold text-[#FAF7EF]">
                      {activePose.commonNameEn}
                    </p>
                    <p className="font-tamil text-[11px] text-[#B9A16A]">
                      {activePose.commonNameTa}
                    </p>
                  </div>

                  <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-3 rounded-xl border border-[#B9A16A]/45 bg-[#10271D]/88 px-3.5 py-2 text-xs text-[#FAF7EF] backdrop-blur-xs">
                      <div>
                        <span className="block text-[9px] font-bold tracking-wider text-[#B9A16A] uppercase">
                          Completed Reps
                        </span>
                        <span className="font-mono text-base font-bold tabular-nums">
                          {completedPosesCount}/{sessionSnapshot.totalPoses}
                        </span>
                      </div>
                      <div className="h-7 w-px bg-[#B9A16A]/30" />
                      <div>
                        <span className="block text-[9px] font-bold tracking-wider text-[#B9A16A] uppercase">
                          Remaining
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-base font-bold tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
                          {sessionSnapshot.status === 'resting'
                            ? `Rest ${Math.ceil(sessionSnapshot.restRemainingMs / 1000)}s`
                            : `${sessionSnapshot.poseRemainingSeconds}s`}
                        </span>
                      </div>
                      <div className="h-7 w-px bg-[#B9A16A]/30" />
                      <div>
                        <span className="block text-[9px] font-bold tracking-wider text-[#B9A16A] uppercase">
                          Valid Hold
                        </span>
                        <span className="font-mono text-sm font-semibold text-[#DCE7D2] tabular-nums">
                          {(currentSlot.validHoldMs / 1000).toFixed(1)}s
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowStepsOverlay((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#B9A16A]/45 bg-[#10271D]/88 px-2.5 py-2 text-[11px] font-semibold text-[#FAF7EF] backdrop-blur-xs transition hover:border-[#B9A16A]"
                      title="Toggle Step-by-Step Guide"
                    >
                      <ListChecks className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
                      <span className="hidden sm:inline">
                        {showStepsOverlay ? 'Hide Steps' : 'Show Steps'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#B9A16A]/45 bg-[#10271D]/88 px-2.5 py-2 text-[11px] font-semibold text-[#FAF7EF] backdrop-blur-xs transition hover:border-[#B9A16A]"
                      aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">
                        {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Live Wrong-Form Alert / Alignment Feedback Overlay */}
                {(isSessionPlaying || isLiveActive || isRunningFixture) && (
                  <div className="pointer-events-none absolute inset-x-3 top-24 z-20 flex justify-center">
                    {overallFormStatus === 'red' || trackingQuality === 'tracking_lost' ? (
                      <div
                        role="status"
                        aria-live="assertive"
                        className="pointer-events-auto max-w-xl rounded-xl border-2 border-[#C96D61] bg-[#2D1210]/94 px-4 py-2.5 text-[#FAF7EF] shadow-xl backdrop-blur-xs"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#F4B3AA] uppercase">
                          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {trackingQuality === 'tracking_lost'
                              ? 'Wrong Framing — Full Body Not Visible'
                              : 'Wrong Form Detected — Correct Posture'}
                          </span>
                        </div>
                        {wrongJoints.length > 0 ? (
                          <ul className="mt-1.5 space-y-1 text-xs">
                            {wrongJoints.slice(0, 2).map((ev) => (
                              <li key={ev.jointName} className="leading-snug">
                                <span className="font-semibold text-[#FAF7EF]">
                                  {ev.bodyRegionLabel}
                                  {ev.smoothedAngleDeg !== null ? ` (${ev.smoothedAngleDeg}°)` : ''}
                                  :
                                </span>{' '}
                                <span className="text-[#F8DCD8]">{ev.cueEn}</span>
                                {ev.cueTa && (
                                  <span className="font-tamil block text-[11px] text-[#F4B3AA]">
                                    {ev.cueTa}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-xs text-[#F8DCD8]">
                            Step slightly back so head, hips, knees, and ankles stay in view.
                          </p>
                        )}
                      </div>
                    ) : overallFormStatus === 'amber' ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="pointer-events-auto max-w-xl rounded-xl border border-[#B9A16A] bg-[#261F10]/92 px-4 py-2 text-[#FAF7EF] shadow-lg backdrop-blur-xs"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#E5C98F] uppercase">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Slight Drift — Adjust Gently</span>
                        </div>
                        {wrongJoints[0] && (
                          <p className="mt-1 text-xs text-[#FAF7EF]/90">
                            <span className="font-semibold">{wrongJoints[0].bodyRegionLabel}:</span>{' '}
                            {wrongJoints[0].cueEn}
                          </p>
                        )}
                      </div>
                    ) : overallFormStatus === 'green' ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#8A9C79] bg-[#10271D]/88 px-3.5 py-1 text-xs font-semibold text-[#DCE7D2] backdrop-blur-xs">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
                        <span>Posture Aligned — Hold Steady</span>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* Step-by-Step Posture Guide Overlay (Bottom-Left) */}
                {showStepsOverlay && (
                  <aside
                    aria-label="Step-by-step posture instructions overlay"
                    className="pointer-events-auto absolute bottom-20 left-3 z-20 hidden max-w-xs rounded-xl border border-[#B9A16A]/45 bg-[#10271D]/88 p-3 text-xs text-[#FAF7EF] backdrop-blur-xs md:block"
                  >
                    <p className="text-[10px] font-bold tracking-wider text-[#B9A16A] uppercase">
                      Step-by-Step Guide
                    </p>
                    <ol className="mt-1.5 space-y-1.5">
                      {stepByStepList.map((step, idx) => {
                        const isActiveStep = idx === activeStepIndex;
                        return (
                          <li
                            key={step.stepNumber}
                            className={`flex items-start gap-2 rounded-md px-2 py-1 transition ${
                              isActiveStep
                                ? 'border border-[#B9A16A]/60 bg-[#183629] text-[#FAF7EF]'
                                : 'text-[#FAF7EF]/75'
                            }`}
                          >
                            <span
                              className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                                isActiveStep
                                  ? 'bg-[#B9A16A] text-[#10271D]'
                                  : 'bg-[#183629] text-[#B9A16A]'
                              }`}
                            >
                              {step.stepNumber}
                            </span>
                            <span className="leading-snug">{step.textEn}</span>
                          </li>
                        );
                      })}
                    </ol>
                  </aside>
                )}

                {/* Live Bilingual Caption & Quick Session Controls Overlay (Bottom-Center) */}
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
                  {isFullscreen && activeCaption && (
                    <div className="pointer-events-auto max-w-2xl rounded-xl border border-[#B9A16A]/50 bg-[#0A130E]/90 px-4 py-2 text-center text-xs text-[#FAF7EF] backdrop-blur-xs">
                      <p className="font-semibold">{activeCaption.textEn}</p>
                      <p className="font-tamil mt-0.5 text-[11px] text-[#E9A6B7]">
                        {activeCaption.textTa}
                      </p>
                    </div>
                  )}

                  <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#B9A16A]/40 bg-[#10271D]/90 px-3 py-2 text-xs backdrop-blur-xs">
                    {isSessionPlaying ? (
                      <Button variant="outline" size="sm" onClick={pauseGuidedSession}>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        Pause
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={
                          sessionSnapshot.status === 'completed' ||
                          sessionSnapshot.status === 'stopped' ||
                          safetyInterruption.state !== 'active'
                        }
                        onClick={handleStartOrResume}
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        {sessionSnapshot.status === 'paused' ? 'Resume' : 'Start Session'}
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={sessionSnapshot.currentIndex === 0}
                      onClick={prevGuidedPose}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Prev
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={sessionSnapshot.currentIndex >= sessionSnapshot.totalPoses - 1}
                      onClick={nextGuidedPose}
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>

                    {!isLiveActive ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={cameraStatus === 'requesting' || cameraStatus === 'unsupported'}
                        onClick={() => void startCamera()}
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        Camera
                      </Button>
                    ) : (
                      <Button variant="destructive" size="sm" onClick={stopCamera}>
                        <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Stop Cam
                      </Button>
                    )}
                  </div>
                </div>

                {/* Exercise Completed Banner + Next Exercise Action */}
                {(sessionSnapshot.status === 'resting' || currentSlot.completed) &&
                  sessionSnapshot.status !== 'completed' && (
                    <div className="absolute inset-x-4 bottom-20 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8A9C79] bg-[#10271D]/95 p-4 text-[#FAF7EF] shadow-lg backdrop-blur-xs">
                      <div>
                        <p className="text-[11px] font-semibold tracking-wider text-[#B9A16A] uppercase">
                          Exercise Completed
                        </p>
                        <p className="font-editorial text-lg font-semibold">
                          {activePose.commonNameEn} • {(currentSlot.validHoldMs / 1000).toFixed(1)}s
                          held
                        </p>
                      </div>
                      {sessionSnapshot.currentIndex < sessionSnapshot.totalPoses - 1 ? (
                        <Button variant="primary" size="sm" onClick={nextGuidedPose}>
                          Move to Next Exercise
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => openPostSessionCheckIn('completed')}
                        >
                          Finish &amp; Check-In
                        </Button>
                      )}
                    </div>
                  )}

                {!isLiveActive && !isRunningFixture && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <Camera className="h-10 w-10 text-[#AA8950]" aria-hidden="true" />
                    <p className="font-display mt-3 text-lg font-bold text-[#FAF6EC]">
                      {cameraStatus === 'requesting'
                        ? 'Requesting local camera access…'
                        : cameraStatus === 'unsupported'
                          ? 'Camera API unavailable in this browser'
                          : 'Camera stopped — ready when you are'}
                    </p>
                    <p className="mt-1 max-w-md text-xs text-[#C9D2C4]">
                      Click <strong>Start Local Camera</strong> to enable posture tracking on your
                      device, or run the <strong>Synthetic 33-Landmark Replay</strong> below without
                      a physical webcam.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Error / Permission States */}
            {cameraError && (
              <div className="mt-4">
                <Alert variant="error" title="Camera Access Notice">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>{cameraError}</span>
                    {cameraStatus !== 'unsupported' && (
                      <Button variant="outline" size="sm" onClick={() => void startCamera()}>
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry Camera
                      </Button>
                    )}
                  </div>
                </Alert>
              </div>
            )}

            {visionWarning && (
              <div className="mt-3">
                <Alert variant="warning" title="MediaPipe Runtime Notice">
                  {visionWarning}
                </Alert>
              </div>
            )}

            {/* Camera, Overlay & Safety Stop Controls */}
            <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#AA8950]/25 pt-4">
              {isLiveActive ? (
                <Button variant="destructive" size="sm" onClick={stopCamera}>
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  Stop Camera
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={cameraStatus === 'requesting' || cameraStatus === 'unsupported'}
                  onClick={() => void startCamera()}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  {cameraStatus === 'requesting' ? 'Starting…' : 'Start Local Camera'}
                </Button>
              )}

              <Button variant="outline" size="sm" onClick={toggleFacingMode}>
                <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                {facingMode === 'user' ? 'Front Camera' : 'Rear Camera'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                aria-pressed={mirrored}
                onClick={() => setMirrored((prev) => !prev)}
              >
                <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
                {mirrored ? 'Mirrored' : 'Unmirrored'}
              </Button>

              <Button
                variant="destructive"
                size="sm"
                disabled={safetyInterruption.state !== 'active'}
                onClick={triggerManualSafetyStop}
              >
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Pain / Dizziness Stop
              </Button>

              {devices.length > 0 && (
                <div className="min-w-[180px] flex-1">
                  <Select
                    label="Camera Device"
                    value={selectedDeviceId}
                    onChange={selectCameraDevice}
                    options={[
                      { value: '', label: 'Auto default camera' },
                      ...devices.map((d) => ({ value: d.deviceId, label: d.label })),
                    ]}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Traffic-Light Joint Angle Feedback Panel */}
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#14231B]">
                  Live Joint Angle Rules & Region Feedback
                </h2>
              </div>
              <Badge surface="light" variant="blossom">
                Demo Geometry Only
              </Badge>
            </div>

            <div className="mt-3 space-y-2.5">
              {jointEvaluations.length === 0 ? (
                <p className="text-xs text-[#5A5244]">
                  Start your local camera or run a synthetic replay sequence to see smoothed joint
                  angles and segment status.
                </p>
              ) : (
                jointEvaluations.map((ev) => {
                  const badgeMeta = FORM_BADGE_MAP[ev.status] ?? FORM_BADGE_MAP.unavailable!;

                  return (
                    <div
                      key={ev.jointName}
                      className="rounded-lg border border-[#AA8950]/45 bg-white/75 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#14231B]">{ev.bodyRegionLabel}</span>
                          <span className="ml-2 text-[11px] text-[#5A5244]">
                            ({ev.jointName} · target {ev.targetMinDeg}°–{ev.targetMaxDeg}°)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-numeric font-bold text-[#14231B]">
                            {ev.smoothedAngleDeg !== null
                              ? `${ev.smoothedAngleDeg}°`
                              : 'Unavailable'}
                          </span>
                          <Badge surface="light" variant={badgeMeta.variant}>
                            {badgeMeta.label}
                          </Badge>
                        </div>
                      </div>
                      <p className="mt-1 text-[#211F1B]">{ev.reason}</p>
                      <p className="mt-0.5 text-[11px] text-[#5A5244]">Cue: {ev.cueEn}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Hardware-Free Synthetic Fixture Harness */}
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#A94C36]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#14231B]">
                    Synthetic 33-Landmark Replay Harness
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#5A5244]">
                  Replays deterministic non-identifiable landmark sequences locally to verify canvas
                  mirroring, DPI alignment, angle smoothing, and visibility checks without a webcam.
                </p>
              </div>
              {isRunningFixture ? (
                <Button variant="outline" surface="light" size="sm" onClick={stopFixtureReplay}>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop Replay
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => startFixtureReplay(activeFixtureId)}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Run Synthetic Replay
                </Button>
              )}
            </div>

            <div className="mt-3">
              <Select
                surface="light"
                label="Synthetic Test Sequence"
                value={activeFixtureId}
                onChange={(val) => {
                  const id = val as SyntheticLandmarkSequence['id'];
                  startFixtureReplay(id);
                }}
                options={SYNTHETIC_LANDMARK_SEQUENCES.map((s) => ({
                  value: s.id,
                  label: s.label,
                }))}
              />
            </div>
          </div>
        </div>

        {/* Right / Muscle Stretch Visualization & Session Extras */}
        <div
          className={`space-y-3 lg:col-span-5 xl:col-span-4 ${
            mobilePanel === 'camera' ? 'hidden lg:block' : ''
          }`}
        >
          <MuscleAnatomyPanel
            pose={activePose}
            depthProxy={depthProxy}
            jointEvaluations={jointEvaluations}
          />

          {/* Hold Eligibility & Coverage-Aware Consistency Card */}
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                <Clock className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                Hold & Visibility Coverage
              </span>
              <Badge surface="light" variant={holdProgress.timerActive ? 'moss' : 'gold'}>
                {holdProgress.timerActive ? 'Hold Counting' : 'Hold Paused'}
              </Badge>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[#F1E8D2] p-2.5">
                <span className="block text-[10px] font-semibold uppercase text-[#5A5244]">
                  Valid Hold
                </span>
                <span className="font-numeric text-base font-bold text-[#14231B]">
                  {(holdProgress.accumulatedHoldMs / 1000).toFixed(1)}s
                </span>
              </div>
              <div className="rounded-lg bg-[#F1E8D2] p-2.5">
                <span className="block text-[10px] font-semibold uppercase text-[#5A5244]">
                  Coverage
                </span>
                <span className="font-numeric text-base font-bold text-[#14231B]">
                  {holdProgress.coveragePct}%
                </span>
              </div>
              <div className="rounded-lg bg-[#F1E8D2] p-2.5">
                <span className="block text-[10px] font-semibold uppercase text-[#5A5244]">
                  Consistency
                </span>
                <span className="font-numeric text-base font-bold text-[#14231B]">
                  {holdProgress.descriptiveConsistencyScore !== null
                    ? `${holdProgress.descriptiveConsistencyScore}%`
                    : 'N/A'}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-[#5A5244]">
              {holdProgress.methodologyLabel} Hold timer activates only after 500 ms of stable valid
              visibility and alignment.
            </p>
          </div>

          {/* Extra Session Details: Calibration & Framing (expanded after completion or on demand) */}
          <details
            open={sessionSnapshot.status === 'completed' || readiness.visibleLandmarksCount > 0}
            className="group rounded-xl border border-[#242923]/15 bg-[#FAF6EC] p-4 text-[#211F1B]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold tracking-wider text-[#183629] uppercase">
              <span className="inline-flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                Calibration &amp; Framing Details
              </span>
              <Badge surface="light" variant={readinessMeta.variant}>
                {readinessMeta.label}
              </Badge>
            </summary>

            <div className="mt-4 space-y-4 border-t border-[#AA8950]/25 pt-4">
              {/* Calibration Readiness Card */}
              <div className="rounded-lg border border-[#242923]/12 bg-[#F1E8D2]/70 p-3.5 text-[#211F1B]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider text-[#5A5244] uppercase">
                    Neutral Calibration
                  </span>
                  <Badge
                    surface="light"
                    variant={calibration.status === 'calibrated' ? 'moss' : 'gold'}
                  >
                    {calibration.status} ({calibration.progressPct}%)
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-[#14231B]">{calibration.messageEn}</p>
                <p className="mt-1.5 text-[11px] text-[#5A5244]">{calibration.disclaimer}</p>
                <Button
                  variant="outline"
                  surface="light"
                  size="sm"
                  className="mt-3"
                  onClick={resetCalibration}
                >
                  Recalibrate Neutral Baseline
                </Button>
              </div>

              <div className="rounded-lg border border-[#242923]/12 bg-[#F1E8D2]/70 p-3.5 text-[#211F1B]">
                <h3 className="font-display text-base font-bold text-[#14231B]">
                  {readiness.headlineEn}
                </h3>
                <p className="font-tamil mt-0.5 text-xs text-[#5A5244]">{readiness.headlineTa}</p>
                <p className="mt-2 text-xs leading-relaxed text-[#211F1B]">
                  {readiness.guidanceEn}
                </p>
                <p className="font-tamil mt-1 text-[11px] text-[#5A5244]">{readiness.guidanceTa}</p>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#AA8950]/30 pt-3 text-xs">
                  <div className="rounded-lg bg-[#FAF6EC] p-2.5">
                    <span className="block text-[10px] font-semibold text-[#5A5244] uppercase">
                      Visible Keypoints
                    </span>
                    <span className="font-numeric text-base font-bold text-[#14231B]">
                      {readiness.visibleLandmarksCount} / 33
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#F1E8D2] p-2.5">
                    <span className="block text-[10px] font-semibold uppercase text-[#5A5244]">
                      Full Body Framed
                    </span>
                    <span className="font-numeric text-base font-bold text-[#14231B]">
                      {readiness.fullBodyVisible ? 'Yes' : 'Not yet'}
                    </span>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-[11px] text-[#5A5244]">
                  <ShieldCheck
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#294C36]"
                    aria-hidden="true"
                  />
                  <span>
                    Visibility readiness confirms camera tracking only — it never assesses medical
                    safety.
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-[#AA8950]/50 bg-[#F2E9D5] p-5 text-[#211F1B]">
                <h3 className="font-display text-base font-bold text-[#14231B]">
                  Camera Framing Checklist
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#211F1B]">
                  {FRAMING_TIPS.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#294C36]"
                      />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 border-t border-[#AA8950]/30 pt-3 text-[11px] text-[#5A5244]">
                  Model: <strong>{MEDIAPIPE_ASSETS.modelName}</strong> (
                  {MEDIAPIPE_ASSETS.packageName}@{MEDIAPIPE_ASSETS.packageVersion},{' '}
                  {MEDIAPIPE_ASSETS.license}).
                </p>
              </div>
            </div>
          </details>
        </div>
      </div>

      <Dialog
        open={confirmEndOpen}
        heading="End Guided Session?"
        description="Your valid hold timer and speech feedback will stop cleanly."
        cancelLabel="Keep Practicing"
        confirmLabel="Confirm End Session"
        confirmVariant="destructive"
        onConfirm={() => {
          setConfirmEndOpen(false);
          stopGuidedSession();
          const allPosesDone =
            sessionSnapshot.progressPct >= 100 ||
            sessionSnapshot.slots.every((s) => s.completed || s.skipped);
          openPostSessionCheckIn(allPosesDone ? 'completed' : 'abandoned');
        }}
        onClose={() => setConfirmEndOpen(false)}
      >
        <p className="text-xs text-[#211F1B]">
          Current valid hold time:{' '}
          <strong>{(sessionSnapshot.totalValidHoldMs / 1000).toFixed(1)}s</strong> across{' '}
          <strong>{sessionSnapshot.totalPoses}</strong> planned poses.
        </p>
      </Dialog>

      <Dialog
        open={checkInOpen}
        heading="Post-Session Pain & Recovery Check-In"
        description="Saved only after you confirm below. Uses the same 0–10 pain scale as intake."
        cancelLabel="Skip Pain Check-In"
        confirmLabel={savingCheckIn ? 'Saving…' : 'Confirm & Save Check-In'}
        confirmVariant="primary"
        size="lg"
        autoCloseOnConfirm={false}
        onConfirm={() => void handleSavePostSessionCheckIn(true)}
        onClose={() => {
          if (!savingCheckIn) {
            void handleSavePostSessionCheckIn(false);
          }
        }}
      >
        <div className="space-y-4 text-xs text-[#211F1B]">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="post-session-status-select"
                className="mb-1 block text-xs font-semibold text-[#14231B]"
              >
                Session Outcome
              </label>
              <select
                id="post-session-status-select"
                value={checkInTargetStatus}
                onChange={(e) =>
                  setCheckInTargetStatus(
                    e.target.value as 'completed' | 'stopped_safety' | 'abandoned'
                  )
                }
                className="w-full rounded-lg border border-[#AA8950]/70 bg-[#FAF6EC] px-3 py-2 text-xs text-[#211F1B]"
              >
                <option value="completed">Completed Session (counts toward daily streak)</option>
                <option value="abandoned">
                  Stopped Early / Partial Practice (no streak credit)
                </option>
                <option value="stopped_safety">Safety / Symptom Stop (locks progression)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="post-session-pain-rating"
                className="mb-1 block text-xs font-semibold text-[#14231B]"
              >
                Post-Session Pain Rating (0–10 scale)
              </label>
              <select
                id="post-session-pain-rating"
                value={String(postPainRating)}
                onChange={(e) => setPostPainRating(Number(e.target.value))}
                className="w-full rounded-lg border border-[#AA8950]/70 bg-[#FAF6EC] px-3 py-2 text-xs text-[#211F1B]"
              >
                <option value="0">0 — No pain</option>
                <option value="1">1 — Barely noticeable</option>
                <option value="2">2 — Mild stiffness</option>
                <option value="3">3 — Mild discomfort</option>
                <option value="4">4 — Moderate discomfort</option>
                <option value="5">5 — Moderate pain</option>
                <option value="6">6 — Uncomfortable</option>
                <option value="7">7 — High pain (consider stopping earlier)</option>
                <option value="8">8 — Severe pain</option>
                <option value="9">9 — Very severe pain</option>
                <option value="10">10 — Extreme pain</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-[#AA8950]/50 bg-[#F2E9D5] p-3">
            <input
              type="checkbox"
              checked={postWorseningSymptoms}
              onChange={(e) => setPostWorseningSymptoms(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#9D4029]"
            />
            <span>
              <strong>New or worsening symptoms?</strong> Check if you noticed sharp pain, tingling,
              numbness, dizziness, or joint locking during or after this session.
            </span>
          </label>

          <div>
            <label
              htmlFor="post-session-notes"
              className="mb-1 block text-xs font-semibold text-[#14231B]"
            >
              Optional Reflection Notes
            </label>
            <textarea
              id="post-session-notes"
              rows={2}
              maxLength={300}
              value={postPainNotes}
              onChange={(e) => setPostPainNotes(e.target.value)}
              placeholder="e.g., Seated variant felt comfortable on lower back."
              className="w-full rounded-lg border border-[#AA8950]/70 bg-[#FAF6EC] px-3 py-2 text-xs text-[#211F1B]"
            />
          </div>

          <p className="text-[11px] text-[#5A5244]">
            Valid hold: <strong>{(sessionSnapshot.totalValidHoldMs / 1000).toFixed(1)}s</strong>{' '}
            &bull; Coverage: <strong>{holdProgress.coveragePct}%</strong>. Your pain log is saved
            only when you click <strong>Confirm &amp; Save Check-In</strong>.
          </p>

          {checkInError && (
            <Alert variant="error" title="Could Not Save Check-In">
              {checkInError}
            </Alert>
          )}
        </div>
      </Dialog>
    </div>
  );
}
