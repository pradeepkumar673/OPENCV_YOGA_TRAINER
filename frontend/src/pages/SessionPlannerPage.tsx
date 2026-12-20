import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Flower2, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import type { GeneratedPlan, PlanItemOverrideSchema, PoseDto } from '@yoga/shared';
import type { z } from 'zod';
import { ApiClientError } from '../api/client';
import {
  confirmSessionPlan,
  listSavedPlans,
  previewSessionPlan,
  type SavedSessionPlanRecord,
} from '../api/plans';
import { fetchPoses } from '../api/poses';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { PoseReferenceIllustration } from '../components/ui/PoseReferenceIllustration';
import {
  Alert,
  Badge,
  Button,
  CardSkeleton,
  ErrorState,
  Input,
  Select,
  useToast,
} from '../components/ui';

type PlanOverride = z.infer<typeof PlanItemOverrideSchema>;

interface SessionPlannerPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

const PHASE_META: Record<string, { label: string; variant: 'gold' | 'moss' | 'blossom' }> = {
  warmup: { label: 'Warm-up', variant: 'gold' },
  main: { label: 'Main Practice', variant: 'moss' },
  cooldown: { label: 'Cool-down', variant: 'blossom' },
};

const WEEKLY_SCHEDULE = [
  { day: 'MON', status: 'Completed', tone: 'completed' },
  { day: 'TUE', status: 'Completed', tone: 'completed' },
  { day: 'WED', status: 'Rest Day', tone: 'rest' },
  { day: 'THU', status: 'Completed', tone: 'completed' },
  { day: 'FRI', status: 'Completed', tone: 'completed' },
  { day: 'SAT • TODAY', status: 'Guided Flow', tone: 'today' },
  { day: 'SUN', status: 'Gentle Breath', tone: 'rest' },
] as const;

export function SessionPlannerPage({ language, onToggleLanguage }: SessionPlannerPageProps) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);
  const { showToast } = useToast();

  const [targetMinutes, setTargetMinutes] = useState(17);
  const [difficultyPreference, setDifficultyPreference] = useState<
    '' | 'gentle' | 'moderate' | 'restorative'
  >('');
  const [planTitle, setPlanTitle] = useState('');
  const [overrides, setOverrides] = useState<PlanOverride[]>([]);

  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [catalogBySlug, setCatalogBySlug] = useState<Map<string, PoseDto>>(new Map());
  const [savedPlans, setSavedPlans] = useState<SavedSessionPlanRecord[]>([]);
  const [confirmedPlanId, setConfirmedPlanId] = useState<string | null>(null);

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [saving, setSaving] = useState(false);
  const [gateBlockedError, setGateBlockedError] = useState<{
    code: string;
    message: string;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const runPreview = useCallback(
    async (
      token: string,
      minutes: number,
      difficulty: '' | 'gentle' | 'moderate' | 'restorative',
      nextOverrides: PlanOverride[]
    ) => {
      const [generated, catalogRes, history] = await Promise.all([
        previewSessionPlan(
          {
            targetMinutes: minutes,
            ...(difficulty ? { difficultyPreference: difficulty } : {}),
            overrides: nextOverrides,
          },
          token,
          markSessionExpired
        ),
        fetchPoses({}, token, markSessionExpired),
        listSavedPlans(token, markSessionExpired).catch(() => []),
      ]);

      return { generated, catalogRes, history };
    },
    [markSessionExpired]
  );

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    runPreview(accessToken, targetMinutes, difficultyPreference, overrides)
      .then(({ generated, catalogRes, history }) => {
        if (!active) return;
        setPlan(generated);
        setCatalogBySlug(new Map(catalogRes.poses.map((p) => [p.slug, p])));
        setSavedPlans(history);
        setGateBlockedError(null);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (
          err instanceof ApiClientError &&
          (err.code === 'SAFETY_GATE_BLOCKED' || err.code === 'CONSENT_REQUIRED')
        ) {
          setGateBlockedError({ code: err.code, message: err.message });
          setLoadError(null);
        } else {
          setGateBlockedError(null);
          setLoadError(
            err instanceof ApiClientError
              ? err.message
              : 'Could not generate deterministic session plan.'
          );
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, difficultyPreference, overrides, refreshTick, runPreview, targetMinutes]);

  const updateOverride = (poseSlug: string, patch: Partial<PlanOverride>) => {
    setLoading(true);
    setConfirmedPlanId(null);
    setOverrides((prev) => {
      const idx = prev.findIndex((o) => o.poseSlug === poseSlug);
      if (idx === -1) {
        return [...prev, { poseSlug, ...patch }];
      }
      const next = [...prev];
      next[idx] = { ...next[idx]!, ...patch };
      return next;
    });
  };

  const handleConfirmSave = async () => {
    if (!accessToken || !plan || plan.status !== 'ready') return;
    setSaving(true);
    try {
      const res = await confirmSessionPlan(
        {
          targetMinutes,
          ...(difficultyPreference ? { difficultyPreference } : {}),
          overrides,
          ...(planTitle.trim().length >= 2 ? { title: planTitle.trim() } : {}),
        },
        accessToken,
        markSessionExpired
      );
      setConfirmedPlanId(res.plan.id);
      setPlan(res.generatedPlan);
      const updatedList = await listSavedPlans(accessToken, markSessionExpired).catch(() => []);
      setSavedPlans(updatedList);
      showToast(`Session plan confirmed & saved (${res.plan.actualDurationMin} min)`, 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not save session plan cleanly.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell
      title="Personalized Yoga Therapy Plan"
      subtitle={`Safe 15–20 min conservative routine • ${targetMinutes} min target`}
      language={language}
      onToggleLanguage={onToggleLanguage}
      headerActions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/poses">
            <Button variant="outline" size="md">
              <Flower2 className="h-4 w-4" aria-hidden="true" />
              Browse Pose Library
            </Button>
          </Link>
          <Link to="/session" state={plan ? { generatedPlan: plan } : undefined}>
            <Button variant="primary" size="md">
              <Play className="h-4 w-4" aria-hidden="true" />
              Start Today&apos;s Session
            </Button>
          </Link>
        </div>
      }
    >
      {/* Weekly Schedule Timeline */}
      <section className="space-y-3 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">Weekly Schedule</h2>
          <span className="text-xs text-[#242923]/75">
            5 guided sessions + 2 active recovery days
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKLY_SCHEDULE.map((item) => (
            <div
              key={item.day}
              className={`rounded-lg border p-3 ${
                item.tone === 'completed'
                  ? 'border-[#8A9C79]/50 bg-[#E6ECE0] text-[#10271D]'
                  : item.tone === 'today'
                    ? 'border-[#183629] bg-[#183629] text-[#FAF7EF]'
                    : 'border-[#242923]/12 bg-[#F3EBD8]/70 text-[#242923]/75'
              }`}
            >
              <p className="font-mono text-xs font-medium">{item.day}</p>
              <p className="mt-1 text-xs font-medium">{item.status}</p>
            </div>
          ))}
        </div>
      </section>

      {gateBlockedError ? (
        <Alert variant="error" title="Session Planning Blocked by Safety Gate">
          <div className="space-y-3">
            <p>{gateBlockedError.message}</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/assessment">
                <Button variant="outline" size="sm">
                  Review Health Assessment
                </Button>
              </Link>
              <Link to="/onboarding">
                <Button variant="outline" size="sm">
                  Check Consent Settings
                </Button>
              </Link>
            </div>
          </div>
        </Alert>
      ) : loadError ? (
        <ErrorState
          title="Planner request failed"
          message={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setRefreshTick((t) => t + 1);
          }}
        />
      ) : (
        <>
          {/* Planner Controls */}
          <div className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
            <div className="grid gap-4 md:grid-cols-4">
              <Select
                label="Target Session Length"
                value={String(targetMinutes)}
                onChange={(val) => {
                  setLoading(true);
                  setConfirmedPlanId(null);
                  setTargetMinutes(Number(val));
                }}
                options={[
                  { value: '15', label: '15 minutes (900s)' },
                  { value: '16', label: '16 minutes (960s)' },
                  { value: '17', label: '17 minutes (1020s)' },
                  { value: '18', label: '18 minutes (1080s)' },
                  { value: '19', label: '19 minutes (1140s)' },
                  { value: '20', label: '20 minutes (1200s)' },
                ]}
              />

              <Select
                label="Pacing Preference"
                value={difficultyPreference}
                onChange={(val) => {
                  setLoading(true);
                  setConfirmedPlanId(null);
                  setDifficultyPreference(val as '' | 'gentle' | 'moderate' | 'restorative');
                }}
                options={[
                  { value: '', label: 'Auto from safety profile' },
                  { value: 'gentle', label: 'Gentle only' },
                  { value: 'restorative', label: 'Restorative focus' },
                  { value: 'moderate', label: 'Allow moderate (if safe)' },
                ]}
              />

              <Input
                label="Optional Custom Routine Title"
                placeholder="e.g. Evening Gentle Recovery"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
              />

              <div className="flex items-end gap-2">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setLoading(true);
                    setOverrides([]);
                    setConfirmedPlanId(null);
                    setRefreshTick((t) => t + 1);
                  }}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Reset
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  disabled={loading || saving || plan?.status !== 'ready'}
                  onClick={() => void handleConfirmSave()}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {saving ? 'Saving…' : 'Confirm Plan'}
                </Button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : plan?.status === 'cannot_build_plan' ? (
            <Alert variant="warning" title="Cannot Build Safe Plan (No Padding)">
              <div className="space-y-2">
                <p>{plan.cannotBuildReason}</p>
                {plan.excludedPoses.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    {plan.excludedPoses.map((ex) => (
                      <li key={ex.poseSlug}>
                        <strong>{ex.commonNameEn}:</strong> {ex.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Alert>
          ) : (
            plan && (
              <div className="space-y-6">
                {confirmedPlanId && (
                  <Alert variant="success" title="Plan Confirmed & Saved to Your Profile">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span>
                        Saved plan ID <code className="font-mono text-xs">{confirmedPlanId}</code>.
                        Ready for guided live session.
                      </span>
                      <Link to="/session" state={{ generatedPlan: plan }}>
                        <Button variant="primary" size="sm">
                          <Play className="h-4 w-4" aria-hidden="true" />
                          Open Session View
                        </Button>
                      </Link>
                    </div>
                  </Alert>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] px-5 py-4 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant="moss">Planner v{plan.plannerVersion}</Badge>
                    {plan.isDemoCatalog && <Badge variant="blossom">Demo Starter Catalog</Badge>}
                    <span className="font-mono font-medium text-[#10271D]">
                      {plan.poseCount} poses · {Math.round(plan.totalDurationSeconds / 60)} min (
                      {plan.totalDurationSeconds}s total)
                    </span>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[#242923]/75">
                    <Clock className="h-4 w-4 text-[#183629]" aria-hidden="true" />
                    Warm-up → Main → Cool-down
                  </span>
                </div>

                {plan.excludedPoses.length > 0 && (
                  <Alert
                    variant="info"
                    title={`Safety Filter Excluded ${plan.excludedPoses.length} Pose(s)`}
                  >
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs">
                      {plan.excludedPoses.map((ex) => (
                        <li key={ex.poseSlug}>
                          <strong>{ex.commonNameEn}:</strong> {ex.reason}
                        </li>
                      ))}
                    </ul>
                  </Alert>
                )}

                <section className="space-y-4">
                  <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                    Today&apos;s Pose Sequence
                  </h2>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {plan.items.map((item) => {
                      const phaseMeta = PHASE_META[item.phase] ?? {
                        label: item.phase,
                        variant: 'moss' as const,
                      };
                      const replacementOptions = [
                        { value: item.poseSlug, label: `Keep: ${item.commonNameEn}` },
                        ...plan.eligiblePoseSlugs
                          .filter((slug) => slug !== item.poseSlug)
                          .map((slug) => {
                            const found = catalogBySlug.get(slug);
                            return {
                              value: slug,
                              label: `Swap to: ${found?.commonNameEn ?? slug} (${found?.category ?? 'pose'})`,
                            };
                          }),
                      ];

                      const variantOptions = [
                        { value: '', label: 'Base pose (no variant)' },
                        ...item.availableVariants.map((v) => ({
                          value: v.slug,
                          label: `Easier: ${v.titleEn}`,
                        })),
                      ];

                      const catalogPose = catalogBySlug.get(item.poseSlug);

                      return (
                        <article
                          key={`${item.sequenceOrder}-${item.poseSlug}`}
                          className="flex flex-col justify-between gap-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6"
                        >
                          <div className="space-y-3">
                            <PoseReferenceIllustration
                              poseSlug={item.poseSlug}
                              imageUrl={catalogPose?.referenceImageUrl}
                              title={item.commonNameEn}
                            />
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#183629] text-xs font-medium text-white">
                                    {item.sequenceOrder}
                                  </span>
                                  <Badge variant={phaseMeta.variant}>{phaseMeta.label}</Badge>
                                  <Badge variant="stone">{item.difficulty}</Badge>
                                  {item.selectedVariant && (
                                    <Badge variant="blossom">
                                      Adapted: {item.selectedVariant.titleEn}
                                    </Badge>
                                  )}
                                </div>
                                <h3 className="font-title mt-2.5 text-lg font-semibold text-[#10271D]">
                                  {item.commonNameEn}{' '}
                                  <span className="text-sm font-normal text-[#242923]/75">
                                    ({item.sanskritName})
                                  </span>
                                </h3>
                                <p className="font-tamil text-xs text-[#242923]/75">
                                  {item.commonNameTa}
                                </p>
                              </div>

                              <div className="text-right text-xs text-[#242923]/75">
                                <span className="font-mono text-base font-semibold text-[#10271D]">
                                  {item.plannedSeconds}s
                                </span>{' '}
                                hold
                                {item.restAfterSeconds > 0 && (
                                  <span className="block">+ {item.restAfterSeconds}s rest</span>
                                )}
                              </div>
                            </div>

                            {catalogPose && (
                              <div className="rounded-lg border border-[#8A9C79]/30 bg-white/65 p-3 text-xs text-[#242923]">
                                <p className="text-[10px] font-bold tracking-wider text-[#183629] uppercase">
                                  Posture Instructions
                                </p>
                                <p className="mt-1 leading-relaxed">
                                  {catalogPose.variants.find(
                                    (v) => v.slug === item.selectedVariant?.slug
                                  )?.instructionsEn ?? catalogPose.instructionsEn}
                                </p>
                                <p className="font-tamil mt-1 text-[11px] text-[#242923]/75">
                                  {catalogPose.variants.find(
                                    (v) => v.slug === item.selectedVariant?.slug
                                  )?.instructionsTa ?? catalogPose.instructionsTa}
                                </p>
                              </div>
                            )}

                            <div className="flex items-start gap-2 rounded-lg border border-[#242923]/12 bg-[#F3EBD8] p-3 text-xs text-[#242923]/75">
                              <ShieldAlert
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#183629]"
                                aria-hidden="true"
                              />
                              <span>{item.selectionExplanation}</span>
                            </div>
                          </div>

                          <div className="grid gap-3 border-t border-[#242923]/12 pt-4 sm:grid-cols-2">
                            <Select
                              label="Easier Variant Adaptation"
                              value={item.selectedVariant?.slug ?? ''}
                              onChange={(nextVar) => {
                                updateOverride(item.poseSlug, {
                                  variantSlug: nextVar === '' ? null : nextVar,
                                });
                              }}
                              options={variantOptions}
                            />

                            <Select
                              label="Replace with Eligible Pose"
                              value={item.poseSlug}
                              onChange={(nextSlug) => {
                                if (nextSlug !== item.poseSlug) {
                                  updateOverride(item.poseSlug, {
                                    replacementPoseSlug: nextSlug,
                                    variantSlug: undefined,
                                  });
                                }
                              }}
                              options={replacementOptions}
                            />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {savedPlans.length > 0 && (
                  <div className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
                    <h3 className="font-editorial text-2xl font-semibold text-[#10271D]">
                      Confirmed Plans ({savedPlans.length})
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs">
                      {savedPlans.slice(0, 5).map((sp) => (
                        <li
                          key={sp.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 px-4 py-2.5"
                        >
                          <span className="font-medium text-[#10271D]">{sp.title}</span>
                          <span className="font-mono text-[#242923]/75">
                            {sp.actualDurationMin} min · v{sp.plannerVersion} ·{' '}
                            <Badge variant="moss">{sp.status}</Badge>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Wellness Disclaimer */}
                <div className="flex items-start gap-3 rounded-xl border border-[#242923]/12 bg-[#F3EBD8] p-4 text-xs text-[#242923]/75">
                  <span
                    className="material-symbols-outlined text-[18px] text-[#183629]"
                    aria-hidden="true"
                  >
                    info
                  </span>
                  <p>
                    This sequence is generated from your self-reported wellness goals and safety
                    screening. It is not a clinically reviewed medical prescription. Stop any pose
                    that causes discomfort.
                  </p>
                </div>
              </div>
            )
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
