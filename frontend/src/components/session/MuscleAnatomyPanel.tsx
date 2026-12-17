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
      className="space-y-2 rounded-lg border border-[#AA8950]/45 bg-[#14231B] p-3.5 text-xs text-[#FAF6EC]"
    >
      <p className="font-semibold text-[#E5C98F]">
        Accessible Muscle Region List (
        {prefersReducedMotion ? 'Reduced Motion Active' : 'Text View'})
      </p>
      <ul className="space-y-2">
        {diagnostic.resolved.map((item) => (
          <li
            key={item.metadata.id}
            className="rounded border border-[#AA8950]/30 bg-[#192D21] p-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                {item.metadata.nameEn}{' '}
                <span className="font-tamil font-normal text-[#C9D2C4]">
                  ({item.metadata.nameTa})
                </span>
              </span>
              <Badge variant={item.involvementRole === 'primary' ? 'vermilion' : 'gold'}>
                {item.involvementRole}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-[#C9D2C4]">{item.metadata.plainExplanationEn}</p>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section
      aria-label="Human Muscle Anatomy Map"
      className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.4)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5A5244]">
          <Activity className="h-4 w-4 text-[#A94C36]" aria-hidden="true" />
          Intended Muscle Focus
        </span>
        <Badge surface="light" variant="blossom">
          Not EMG · Visual Only
        </Badge>
      </div>

      {/* Diagnostic warning if any unknown muscle ID was encountered */}
      {!diagnostic.valid && (
        <div className="mt-3">
          <Alert variant="warning" title="Muscle Mapping Diagnostic Notice">
            Skipped unknown muscle region ID(s): {diagnostic.unknownMuscleIds.join(', ')}.
          </Alert>
        </div>
      )}

      {/* Front / Back View Toggle + Accessible List Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Anatomy view orientation" className="flex gap-1.5">
          <Button
            variant={activeView === 'front' ? 'primary' : 'outline'}
            surface="light"
            size="sm"
            aria-pressed={activeView === 'front'}
            onClick={() => setViewOverride({ poseSlug: pose.slug, view: 'front' })}
          >
            Front View
          </Button>
          <Button
            variant={activeView === 'back' ? 'primary' : 'outline'}
            surface="light"
            size="sm"
            aria-pressed={activeView === 'back'}
            onClick={() => setViewOverride({ poseSlug: pose.slug, view: 'back' })}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Back View
          </Button>
        </div>

        <Button
          variant="outline"
          surface="light"
          size="sm"
          onClick={() => setShowTextFallback((prev) => !prev)}
        >
          {showTextFallback ? 'Show SVG Map' : 'Text List View'}
        </Button>
      </div>

      {/* Primary / Secondary Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#5A5244]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E06D53]" aria-hidden="true" />
          Primary intended focus
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E5C98F]" aria-hidden="true" />
          Secondary support
        </span>
      </div>

      {/* Interactive Front / Back SVG Canvas or Fallback */}
      <div className="mt-3 rounded-xl border border-[#AA8950]/45 bg-[#14231B] p-3">
        {showTextFallback ? (
          renderFallbackTextList()
        ) : (
          <ErrorBoundary fallback={renderFallbackTextList()}>
            <AnatomySilhouetteSvg
              view={activeView}
              highlightsById={highlightsById}
              selectedMuscleId={activeDetail?.metadata.id ?? null}
              onSelectMuscle={(id) => setSelectedMuscleId(id)}
              depthIntensity={effectiveIntensity}
              reducedMotion={prefersReducedMotion}
            />
          </ErrorBoundary>
        )}
      </div>

      {/* Reduced-motion accessible list alongside SVG when prefersReducedMotion is enabled */}
      {prefersReducedMotion && !showTextFallback && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#5A5244]">
          <AlertTriangle className="h-3.5 w-3.5 text-[#A94C36]" aria-hidden="true" />
          Reduced motion active — SVG animations disabled cleanly.
        </p>
      )}

      {/* Smoothed Target-Range Position / Depth Proxy */}
      <div className="mt-3 rounded-lg bg-[#F1E8D2] p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#14231B]">Estimated Position / Depth Proxy</span>
          <span className="font-numeric font-bold text-[#294C36]">
            {depthProxy.available && depthPct !== null
              ? `${depthPct}% target proximity`
              : depthPct !== null
                ? `${depthPct}% (paused — invalid landmarks)`
                : 'Unavailable (waiting for valid landmarks)'}
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#DFCFAF]">
          <div
            className="h-full bg-[#A94C36] transition-all duration-200"
            style={{ width: `${depthPct ?? 0}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-[#5A5244]">{depthProxy.label}</p>
      </div>

      {/* Mapped Muscles Quick-Select & Selected Region Explanation */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {diagnostic.resolved.map((item) => {
          const isSelected = activeDetail?.metadata.id === item.metadata.id;
          return (
            <button
              key={item.metadata.id}
              type="button"
              onClick={() => {
                setSelectedMuscleId(item.metadata.id);
                if (!item.metadata.views.includes(activeView)) {
                  setViewOverride({
                    poseSlug: pose.slug,
                    view: item.metadata.views[0] ?? 'front',
                  });
                }
              }}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                isSelected
                  ? 'border-[#211F1B] bg-[#14231B] text-[#FAF6EC]'
                  : 'border-[#AA8950]/55 bg-[#F2E9D5] text-[#211F1B] hover:border-[#294C36]'
              }`}
            >
              {item.poseLabelEn} ({item.involvementRole})
            </button>
          );
        })}
      </div>

      {activeDetail && (
        <div className="mt-3 rounded-lg border border-[#AA8950]/40 bg-white/75 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#14231B]">
              {activeDetail.metadata.nameEn}{' '}
              <span className="font-tamil font-normal text-[#5A5244]">
                ({activeDetail.metadata.nameTa})
              </span>
            </span>
            <Badge
              surface="light"
              variant={activeDetail.involvementRole === 'primary' ? 'vermilion' : 'gold'}
            >
              {activeDetail.involvementRole} focus
            </Badge>
          </div>
          <p className="mt-1 text-[#211F1B]">{activeDetail.metadata.plainExplanationEn}</p>
          <p className="font-tamil mt-0.5 text-[11px] text-[#5A5244]">
            {activeDetail.metadata.plainExplanationTa}
          </p>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[#5A5244]">
        {ANATOMY_EMG_LIMITATION_NOTICE} Original vector map authored for AI Yoga Therapy Coach
        (MIT/project license).
      </p>
    </section>
  );
}
