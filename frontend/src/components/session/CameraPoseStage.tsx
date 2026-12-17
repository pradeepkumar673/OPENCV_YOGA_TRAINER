import {
  Activity,
  Camera,
  CameraOff,
  Clock,
  Eye,
  FlipHorizontal2,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  SwitchCamera,
} from 'lucide-react';
import { STARTER_POSE_CATALOG } from '@yoga/shared';
import {
  useCameraPoseStream,
  type UseCameraPoseStreamOptions,
} from '../../hooks/useCameraPoseStream';
import {
  SYNTHETIC_LANDMARK_SEQUENCES,
  type SyntheticLandmarkSequence,
} from '../../vision/landmarkFixtures';
import { MEDIAPIPE_ASSETS } from '../../vision/types';
import { Alert, Badge, Button, Select } from '../ui';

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

export function CameraPoseStage(options: UseCameraPoseStreamOptions) {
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
    jointEvaluations,
    overallFormStatus,
    trackingQuality,
    calibration,
    holdProgress,
    safetyInterruption,
    selectActivePoseSlug,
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

  return (
    <div className="space-y-6">
      <Alert variant="info" title="On-Device Privacy Guarantee">
        All webcam frames and 33 MediaPipe body landmarks stay 100% inside your browser memory. Raw
        video, snapshots, and raw landmark streams are never uploaded or logged.
      </Alert>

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
              <Button variant="destructive" size="sm" onClick={endSessionFromSafetyStop}>
                End Session Safely
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {safetyInterruption.state === 'stopped' && (
        <Alert variant="warning" title="Session Stopped by User Safety Control">
          Session timer and camera were stopped cleanly. Rest comfortably and consult a qualified
          healthcare professional if symptoms persist.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left / Main Viewport */}
        <div className="space-y-4 lg:col-span-2">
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

            {/* Stable Aspect-Ratio Video + Skeleton Overlay Canvas */}
            <div
              ref={containerRef}
              className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#AA8950]/50 bg-[#0A130E]"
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

              {!isLiveActive && !isRunningFixture && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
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
                    device, or run the <strong>Synthetic 33-Landmark Replay</strong> below without a
                    physical webcam.
                  </p>
                </div>
              )}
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

        {/* Right / Calibration, Hold Timer & Framing Guidance */}
        <div className="space-y-4">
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

          {/* Calibration Readiness Card */}
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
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

          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                <Eye className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                Framing & Visibility
              </span>
              <Badge surface="light" variant={readinessMeta.variant}>
                {readinessMeta.label}
              </Badge>
            </div>

            <h3 className="font-display mt-3 text-lg font-bold text-[#14231B]">
              {readiness.headlineEn}
            </h3>
            <p className="font-tamil mt-0.5 text-xs text-[#5A5244]">{readiness.headlineTa}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#211F1B]">{readiness.guidanceEn}</p>
            <p className="font-tamil mt-1 text-[11px] text-[#5A5244]">{readiness.guidanceTa}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#AA8950]/30 pt-3 text-xs">
              <div className="rounded-lg bg-[#F1E8D2] p-2.5">
                <span className="block text-[10px] font-semibold uppercase text-[#5A5244]">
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
              Model: <strong>{MEDIAPIPE_ASSETS.modelName}</strong> ({MEDIAPIPE_ASSETS.packageName}@
              {MEDIAPIPE_ASSETS.packageVersion}, {MEDIAPIPE_ASSETS.license}).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
