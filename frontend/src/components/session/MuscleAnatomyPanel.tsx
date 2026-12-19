import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, RotateCw } from 'lucide-react';
import {
  ANATOMY_EMG_LIMITATION_NOTICE,
  resolveAndValidatePoseMuscles,
  type AnatomyView,
  type JointRuleEvaluation,
  type PoseDepthProxySnapshot,
  type PoseDto,
} from '@yoga/shared';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { Alert, Badge, Button, ErrorBoundary } from '../ui';
import type { ActiveMuscleHighlight } from './AnatomySilhouetteSvg';
import { GymMuscleSvg, type DualAnatomyView } from './GymMuscleSvg';

export interface MuscleAnatomyPanelProps {
  pose: PoseDto;
  depthProxy: PoseDepthProxySnapshot;
  jointEvaluations?: JointRuleEvaluation[];
  forceTextFallback?: boolean;
}

export function MuscleAnatomyPanel({
  pose,
  depthProxy,
  jointEvaluations = [],
  forceTextFallback = false,
}: MuscleAnatomyPanelProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [viewOverride, setViewOverride] = useState<{
    poseSlug: string;
    view: DualAnatomyView;
  } | null>(null);
  const [selectedMuscleId, setSelectedMuscleId] = useState<string | null>(null);
  const [showTextFallback, setShowTextFallback] = useState(forceTextFallback);

  const diagnostic = useMemo(() => resolveAndValidatePoseMuscles(pose), [pose]);

  const primaryView: AnatomyView = useMemo(() => {
    const primary = diagnostic.resolved.find((r) => r.involvementRole === 'primary');
    return primary?.metadata.views[0] ?? 'front';
  }, [diagnostic]);

  const activeView: DualAnatomyView =
    viewOverride?.poseSlug === pose.slug ? viewOverride.view : 'both';

  const highlightsById = useMemo(() => {
    const map = new Map<string, ActiveMuscleHighlight>();
    for (const item of diagnostic.resolved) {
      map.set(item.metadata.id, { involvementRole: item.involvementRole });
    }
    return map;
  }, [diagnostic]);

  const activeDetail = useMemo(() => {
    if (selectedMuscleId) {
      const fromPose = diagnostic.resolved.find((r) => r.metadata.id === selectedMuscleId);
      if (fromPose) return fromPose;
    }
    return (
      diagnostic.resolved.find((r) => r.involvementRole === 'primary') ??
      diagnostic.resolved[0] ??
      null
    );
  }, [diagnostic, selectedMuscleId]);

  const depthPct =
    depthProxy.smoothedDepth !== null ? Math.round(depthProxy.smoothedDepth * 100) : null;
  const effectiveIntensity = depthProxy.smoothedDepth ?? 0.65;
  const liveActive = depthProxy.smoothedDepth !== null || jointEvaluations.length > 0;
  const inRangeCount = jointEvaluations.filter((j) => j.issueType === 'aligned').length;
  const inTargetAlignment =
    jointEvaluations.length > 0
      ? inRangeCount / jointEvaluations.length >= 0.6
      : (depthProxy.smoothedDepth ?? 0) >= 0.72;

  const renderFallbackTextList = () => (
    <div
      data-testid="anatomy-text-fallback"
      className="space-y-2 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3.5 text-xs text-[#10271D]"
    >
      <p className="font-semibold text-[#183629]">
        Accessible Muscle Region List (
        {prefersReducedMotion ? 'Reduced Motion Active' : 'Text View'})
      </p>
      <ul className="space-y-2">
        {diagnostic.resolved.map((item) => (
          <li
            key={item.metadata.id}
            className="rounded-lg border border-[#242923]/12 bg-[#FAF7EF] p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">
                {item.metadata.nameEn}{' '}
                <span className="font-tamil font-normal text-[#242923]/75">
                  ({item.metadata.nameTa})
                </span>
              </span>
              <Badge variant={item.involvementRole === 'primary' ? 'moss' : 'gold'}>
                {item.involvementRole}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-[#242923]/75">{item.metadata.plainExplanationEn}</p>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section
      aria-label="Intended Muscle Engagement Map"
      className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-4 text-[#10271D]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242923]/12 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#183629]" aria-hidden="true" />
            <h3 className="font-title text-sm font-semibold text-[#10271D]">Muscle Engagement</h3>
          </div>
          <p className="text-[11px] text-[#242923]/75">Intended regions • Not EMG measurement</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div role="group" aria-label="Anatomy view orientation" className="flex gap-1">
            <button
              type="button"
              aria-pressed={activeView === 'both'}
              onClick={() => setViewOverride({ poseSlug: pose.slug, view: 'both' })}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                activeView === 'both'
                  ? 'border-[#315C47] bg-[#183629] text-white'
                  : 'border-[#242923]/12 bg-[#F3EBD8]/65 text-[#10271D] hover:bg-[#F3EBD8]'
              }`}
            >
              Both
            </button>
            <button
              type="button"
              aria-pressed={activeView === 'front'}
              onClick={() => setViewOverride({ poseSlug: pose.slug, view: 'front' })}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                activeView === 'front'
                  ? 'border-[#315C47] bg-[#183629] text-white'
                  : 'border-[#242923]/12 bg-[#F3EBD8]/65 text-[#10271D] hover:bg-[#F3EBD8]'
              }`}
            >
              Front
            </button>
            <button
              type="button"
              aria-pressed={activeView === 'back'}
              onClick={() => setViewOverride({ poseSlug: pose.slug, view: 'back' })}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                activeView === 'back'
                  ? 'border-[#315C47] bg-[#183629] text-white'
                  : 'border-[#242923]/12 bg-[#F3EBD8]/65 text-[#10271D] hover:bg-[#F3EBD8]'
              }`}
            >
              <RotateCw className="mr-1 inline h-3 w-3" aria-hidden="true" />
              Back
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowTextFallback((v) => !v)}>
            {showTextFallback ? 'SVG Map' : 'Text List'}
          </Button>
        </div>
      </div>

      {!diagnostic.valid && (
        <div className="mt-3">
          <Alert variant="warning" title="Muscle Mapping Diagnostic Notice">
            Skipped unknown muscle region ID(s): {diagnostic.unknownMuscleIds.join(', ')}.
          </Alert>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          {showTextFallback ? (
            renderFallbackTextList()
          ) : (
            <ErrorBoundary
              fallback={
                <div className="space-y-2">
                  <Alert variant="warning" title="Anatomy SVG Fallback Active">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Showing accessible muscle list fallback.
                    </span>
                  </Alert>
                  {renderFallbackTextList()}
                </div>
              }
            >
              <div className="flex flex-col items-center rounded-xl border border-[#242923]/12 bg-[#F3EBD8]/65 p-3">
                <div className="mb-2 flex w-full items-center justify-between gap-2 text-[10px] font-semibold tracking-wider uppercase">
                  <span className="text-[#183629]">
                    {liveActive
                      ? inTargetAlignment
                        ? 'Live Stretch Active'
                        : 'Warming Into Stretch'
                      : 'Target Stretch Map'}
                  </span>
                  {liveActive && (
                    <span className="inline-flex items-center gap-1 text-[#C96D61]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#C96D61]" />
                      LIVE VISION
                    </span>
                  )}
                </div>
                <GymMuscleSvg
                  view={activeView}
                  primaryView={primaryView}
                  highlightsById={highlightsById}
                  selectedMuscleId={activeDetail?.metadata.id ?? null}
                  depthIntensity={effectiveIntensity}
                  liveActive={liveActive}
                  inTargetAlignment={inTargetAlignment}
                  reducedMotion={prefersReducedMotion}
                  onSelectMuscle={setSelectedMuscleId}
                />
                <div className="mt-2 flex flex-wrap justify-center gap-3 text-[10px] text-[#242923]/75">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#C96D61]" />
                    Primary Stretch
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#B9A16A]" />
                    Approaching
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#8A9C79]" />
                    Stabilizer
                  </span>
                </div>
              </div>
            </ErrorBoundary>
          )}
        </div>

        <div className="flex flex-col justify-between gap-3 sm:col-span-7">
          {activeDetail ? (
            <div
              data-testid="active-muscle-detail"
              className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#10271D]">{activeDetail.metadata.nameEn}</span>
                <Badge variant={activeDetail.involvementRole === 'primary' ? 'moss' : 'gold'}>
                  {activeDetail.involvementRole}
                </Badge>
              </div>
              <p className="font-tamil mt-0.5 text-[11px] text-[#242923]/75">
                {activeDetail.metadata.nameTa}
              </p>
              <p className="mt-2 leading-relaxed text-[#10271D]">
                {activeDetail.metadata.plainExplanationEn}
              </p>
              <p className="font-tamil mt-1 leading-relaxed text-[#242923]/75">
                {activeDetail.metadata.plainExplanationTa}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#242923]/75">
              No anatomical muscle regions mapped for this pose.
            </p>
          )}

          {diagnostic.resolved.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Pose muscle regions">
              {diagnostic.resolved.map((item) => {
                const isSelected = activeDetail?.metadata.id === item.metadata.id;
                return (
                  <button
                    key={item.metadata.id}
                    type="button"
                    onClick={() => {
                      setSelectedMuscleId(item.metadata.id);
                    }}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                      isSelected
                        ? 'border-[#315C47] bg-[#DCE7DC] text-[#1B382A]'
                        : 'border-[#242923]/12 bg-[#FAF7EF] text-[#242923]/75 hover:border-[#315C47] hover:text-[#10271D]'
                    }`}
                  >
                    {item.metadata.nameEn}
                  </button>
                );
              })}
            </div>
          )}

          <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-[#242923]/75">Pose Depth Proxy</span>
              <span className="font-mono font-semibold text-[#10271D] tabular-nums">
                {depthPct !== null ? `${depthPct}%` : 'Awaiting Pose'}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#DCE5DE]">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  inTargetAlignment && liveActive ? 'bg-[#C96D61]' : 'bg-[#183629]'
                }`}
                style={{ width: `${depthPct ?? 0}%` }}
              />
            </div>
            {jointEvaluations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {jointEvaluations.map((ev) => {
                  const aligned = ev.issueType === 'aligned';
                  return (
                    <span
                      key={ev.jointName}
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        aligned
                          ? 'bg-[#183629]/12 text-[#183629]'
                          : 'bg-[#C96D61]/15 text-[#9C3B30]'
                      }`}
                    >
                      {ev.bodyRegionLabel}:{' '}
                      {ev.smoothedAngleDeg !== null ? `${Math.round(ev.smoothedAngleDeg)}°` : '—'}{' '}
                      {aligned ? '✓' : '•'}
                    </span>
                  );
                })}
              </div>
            )}
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#242923]/75">
              {ANATOMY_EMG_LIMITATION_NOTICE}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
