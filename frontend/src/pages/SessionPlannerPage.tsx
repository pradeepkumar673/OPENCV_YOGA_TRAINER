import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Flower2,
  Play,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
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
import { PageShell } from '../components/layout/PageShell';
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
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">Deterministic Planner</Badge>
                <Badge variant="blossom">15–20 Min Conservative Window</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Session Planner & Variant Builder
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                பாதுகாப்பான 15–20 நிமிட பயிற்சித் திட்டம்
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Every plan enforces the server safety gate first, excludes contraindicated poses,
                adapts avoid-tagged movements to easier variants, and stays within 15–20 minutes.
              </p>
            </div>

            <Link to="/poses">
              <Button variant="outline" surface="dark" size="md">
                <Flower2 className="h-4 w-4" aria-hidden="true" />
                Browse Pose Library
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          {gateBlockedError ? (
            <Alert variant="error" title="Session Planning Blocked by Safety Gate">
              <div className="space-y-3">
                <p>{gateBlockedError.message}</p>
                <div className="flex flex-wrap gap-3">
                  <Link to="/assessment">
                    <Button variant="outline" surface="light" size="sm">
                      Review Health Assessment
                    </Button>
                  </Link>
                  <Link to="/onboarding">
                    <Button variant="outline" surface="light" size="sm">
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
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 shadow-[5px_6px_0_rgba(170,137,80,0.45)]">
                <div className="grid gap-4 md:grid-cols-4">
                  <Select
                    surface="light"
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
                    surface="light"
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
                    surface="light"
                    label="Optional Custom Routine Title"
                    placeholder="e.g. Evening Gentle Recovery"
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                  />

                  <div className="flex items-end gap-2">
                    <Button
                      variant="outline"
                      surface="light"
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
                            Saved plan ID{' '}
                            <code className="font-mono text-xs">{confirmedPlanId}</code>. Ready for
                            guided live session in Step 10.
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

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#AA8950]/50 bg-[#F2E9D5] px-5 py-4 text-sm">
                      <div className="flex flex-wrap items-center gap-3">
                        <Badge surface="light" variant="moss">
                          Planner v{plan.plannerVersion}
                        </Badge>
                        {plan.isDemoCatalog && (
                          <Badge surface="light" variant="blossom">
                            Demo Starter Catalog
                          </Badge>
                        )}
                        <span className="font-semibold text-[#14231B]">
                          {plan.poseCount} poses · {Math.round(plan.totalDurationSeconds / 60)} min
                          ({plan.totalDurationSeconds}s total)
                        </span>
                      </div>
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#5A5244]">
                        <Clock className="h-4 w-4" aria-hidden="true" />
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

                    <div className="space-y-4">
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

                        return (
                          <article
                            key={`${item.sequenceOrder}-${item.poseSlug}`}
                            className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 shadow-[4px_5px_0_rgba(170,137,80,0.45)]"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-numeric inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#14231B] text-xs font-bold text-[#FAF6EC]">
                                    {item.sequenceOrder}
                                  </span>
                                  <Badge surface="light" variant={phaseMeta.variant}>
                                    {phaseMeta.label}
                                  </Badge>
                                  <Badge surface="light" variant="gold">
                                    {item.difficulty}
                                  </Badge>
                                  {item.selectedVariant && (
                                    <Badge surface="light" variant="blossom">
                                      Adapted: {item.selectedVariant.titleEn}
                                    </Badge>
                                  )}
                                </div>
                                <h2 className="font-display mt-2 text-xl font-bold text-[#14231B]">
                                  {item.commonNameEn}{' '}
                                  <span className="text-sm font-normal text-[#A94C36]">
                                    ({item.sanskritName})
                                  </span>
                                </h2>
                                <p className="font-tamil text-xs text-[#5A5244]">
                                  {item.commonNameTa}
                                </p>
                              </div>

                              <div className="text-right text-xs font-semibold text-[#14231B]">
                                <span className="font-numeric text-base">
                                  {item.plannedSeconds}s
                                </span>{' '}
                                hold
                                {item.restAfterSeconds > 0 && (
                                  <span className="block text-[#5A5244]">
                                    + {item.restAfterSeconds}s calm transition
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className="mt-3 flex items-start gap-2 rounded-lg bg-[#EEF4EE] px-3 py-2 text-xs text-[#1C4731]">
                              <ShieldAlert
                                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item.selectionExplanation}</span>
                            </p>

                            <div className="mt-4 grid gap-3 border-t border-[#AA8950]/25 pt-4 sm:grid-cols-2">
                              <Select
                                surface="light"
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
                                surface="light"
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

                    {savedPlans.length > 0 && (
                      <div className="rounded-xl border border-[#AA8950]/45 bg-[#FAF6EC] p-5">
                        <h3 className="font-display text-lg font-bold text-[#14231B]">
                          Confirmed Plans ({savedPlans.length})
                        </h3>
                        <ul className="mt-3 space-y-2 text-xs">
                          {savedPlans.slice(0, 5).map((sp) => (
                            <li
                              key={sp.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#AA8950]/30 bg-white/65 px-3 py-2"
                            >
                              <span className="font-semibold text-[#14231B]">{sp.title}</span>
                              <span className="text-[#5A5244]">
                                {sp.actualDurationMin} min · v{sp.plannerVersion} ·{' '}
                                <Badge surface="light" variant="moss">
                                  {sp.status}
                                </Badge>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
