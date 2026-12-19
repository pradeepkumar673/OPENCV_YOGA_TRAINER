import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, RotateCw } from 'lucide-react';
import {
  ANATOMY_EMG_LIMITATION_NOTICE,
  resolveAndValidatePoseMuscles,
  type AnatomyView,
  type PoseDepthProxySnapshot,
  type PoseDto,
} from '@yoga/shared';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { Alert, Badge, Button, ErrorBoundary } from '../ui';
import { AnatomySilhouetteSvg, type ActiveMuscleHighlight } from './AnatomySilhouetteSvg';

export interface MuscleAnatomyPanelProps {
  pose: PoseDto;
  depthProxy: PoseDepthProxySnapshot;
  forceTextFallback?: boolean;
}

export function MuscleAnatomyPanel({
  pose,
  depthProxy,
  forceTextFallback = false,
}: MuscleAnatomyPanelProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [viewOverride, setViewOverride] = useState<{
    poseSlug: string;
    view: AnatomyView;
  } | null>(null);
  const [selectedMuscleId, setSelectedMuscleId] = useState<string | null>(null);
  const [showTextFallback, setShowTextFallback] = useState(forceTextFallback);

  const diagnostic = useMemo(() => resolveAndValidatePoseMuscles(pose), [pose]);

  const defaultViewForPose: AnatomyView = useMemo(() => {
    const primary = diagnostic.resolved.find((r) => r.involvementRole === 'primary');
    return primary?.metadata.views[0] ?? 'front';
  }, [diagnostic]);

  const activeView: AnatomyView =
    viewOverride?.poseSlug === pose.slug ? viewOverride.view : defaultViewForPose;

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
                <AnatomySilhouetteSvg
                  view={activeView}
                  highlightsById={highlightsById}
                  selectedMuscleId={activeDetail?.metadata.id ?? null}
                  depthIntensity={effectiveIntensity}
                  reducedMotion={prefersReducedMotion}
                  onSelectMuscle={setSelectedMuscleId}
                />
                <div className="mt-2 flex flex-wrap justify-center gap-3 text-[10px] text-[#242923]/75">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#183629]" />
                    Primary Focus
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#779B83]" />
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
                      const preferredView = item.metadata.views[0];
                      if (preferredView && preferredView !== activeView) {
                        setViewOverride({ poseSlug: pose.slug, view: preferredView });
                      }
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
                className="h-full rounded-full bg-[#183629] transition-[width] duration-300"
                style={{ width: `${depthPct ?? 0}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#242923]/75">
              {ANATOMY_EMG_LIMITATION_NOTICE}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
