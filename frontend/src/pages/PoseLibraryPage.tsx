import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Flower2, ShieldAlert, Sparkles } from 'lucide-react';
import type { DifficultyTier, HealthConditionDto, PoseCategory, PoseDto } from '@yoga/shared';
import { fetchConditions, fetchPoses } from '../api/poses';
import { ApiClientError } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import {
  Alert,
  Badge,
  Button,
  CardSkeleton,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PoseCard,
  Select,
} from '../components/ui';

interface PoseLibraryPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

const CATEGORY_TABS: Array<{ id: PoseCategory | 'all'; label: string; badge?: string }> = [
  { id: 'all', label: 'All Poses' },
  { id: 'warmup', label: 'Warm-up' },
  { id: 'standing', label: 'Standing' },
  { id: 'seated', label: 'Seated' },
  { id: 'supine', label: 'Supine' },
  { id: 'balance', label: 'Balance' },
  { id: 'cooldown', label: 'Cool-down' },
];

const SUITABILITY_BADGE_MAP: Record<
  string,
  { variant: 'moss' | 'gold' | 'vermilion' | 'blossom'; label: string }
> = {
  include: { variant: 'moss', label: 'Recommended / Include' },
  caution_modify: { variant: 'gold', label: 'Caution · Modify' },
  avoid: { variant: 'vermilion', label: 'Avoid for Condition' },
  needs_clinician_review: { variant: 'blossom', label: 'Clinician Review Required' },
};

export function PoseLibraryPage({ language, onToggleLanguage }: PoseLibraryPageProps) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [poses, setPoses] = useState<PoseDto[]>([]);
  const [conditions, setConditions] = useState<HealthConditionDto[]>([]);
  const [catalogSource, setCatalogSource] = useState<'api' | 'offline_demo_seed'>('api');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PoseCategory | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyTier | ''>('');
  const [selectedCondition, setSelectedCondition] = useState('');
  const [activePose, setActivePose] = useState<PoseDto | null>(null);

  useEffect(() => {
    let active = true;
    fetchConditions(accessToken, markSessionExpired)
      .then((res) => {
        if (!active) return;
        setConditions(res.conditions);
      })
      .catch(() => {
        // Handled cleanly alongside pose list status
      });
    return () => {
      active = false;
    };
  }, [accessToken, markSessionExpired, retryTick]);

  useEffect(() => {
    let active = true;
    fetchPoses(
      {
        q: searchQuery,
        category: selectedCategory === 'all' ? '' : selectedCategory,
        difficulty: selectedDifficulty,
        condition: selectedCondition,
      },
      accessToken,
      markSessionExpired
    )
      .then((res) => {
        if (!active) return;
        setPoses(res.poses);
        setCatalogSource(res.source);
        setErrorMsg(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Could not load pose library metadata cleanly.';
        setErrorMsg(msg);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    accessToken,
    markSessionExpired,
    searchQuery,
    selectedCategory,
    selectedDifficulty,
    selectedCondition,
    retryTick,
  ]);

  const resetFilters = () => {
    setLoading(true);
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedDifficulty('');
    setSelectedCondition('');
  };

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <Flower2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">Pose Library & Variants</Badge>
                <Badge variant="blossom">Demo Seed Catalog</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Yoga Therapy Pose Library
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                ஆசன நூலகம் மற்றும் எளிய மாற்று நிலைகள்
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Browse starter wellness postures with Sanskrit/English/Tamil names, breathing cues,
                camera landmarks, stop conditions, and safer easier variants. Condition tags never
                diagnose or guarantee medical treatment.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/plan">
                <Button variant="primary" size="md">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Build 15–20 Min Plan
                </Button>
              </Link>
              <Link to="/assessment">
                <Button variant="outline" surface="dark" size="md">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Safety Intake
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          <Alert
            variant="info"
            title={
              catalogSource === 'offline_demo_seed'
                ? 'Viewing Demo Seed Preview (Guest Mode)'
                : 'Non-Diagnostic Demo Pose Metadata'
            }
          >
            All starter postures and condition suitability tags are clearly marked{' '}
            <strong>demo_only</strong> starter data. Sign in and complete the health safety gate
            before generating or saving a personalised 15–20 minute session plan.
          </Alert>

          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 shadow-[5px_6px_0_rgba(170,137,80,0.45)]">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="md:col-span-2">
                <Input
                  surface="light"
                  label="Search poses, Sanskrit, Tamil, or muscles"
                  placeholder="e.g. chair, bridge, cat-cow, neck..."
                  value={searchQuery}
                  onChange={(e) => {
                    setLoading(true);
                    setSearchQuery(e.target.value);
                  }}
                />
              </div>

              <Select
                surface="light"
                label="Difficulty tier"
                value={selectedDifficulty}
                onChange={(val) => {
                  setLoading(true);
                  setSelectedDifficulty(val as DifficultyTier | '');
                }}
                options={[
                  { value: '', label: 'All difficulty tiers' },
                  { value: 'gentle', label: 'Gentle' },
                  { value: 'restorative', label: 'Restorative' },
                  { value: 'moderate', label: 'Moderate' },
                ]}
              />

              <Select
                surface="light"
                label="Condition / Wellness Filter"
                value={selectedCondition}
                onChange={(val) => {
                  setLoading(true);
                  setSelectedCondition(val);
                }}
                options={[
                  { value: '', label: 'All conditions & wellness goals' },
                  ...conditions.map((c) => ({
                    value: c.slug,
                    label: `${c.nameEn}${c.requiresClinicianClearance ? ' (Clearance req.)' : ''}`,
                  })),
                ]}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#AA8950]/25 pt-4">
              <div
                role="group"
                aria-label="Filter poses by category"
                className="flex flex-wrap gap-2"
              >
                {CATEGORY_TABS.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLoading(true);
                        setSelectedCategory(cat.id);
                      }}
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-[#211F1B] bg-[#14231B] text-[#FAF6EC]'
                          : 'border-[#AA8950]/50 bg-[#F1E8D2] text-[#211F1B] hover:border-[#294C36]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-numeric text-xs font-semibold text-[#5A5244]">
                {loading ? 'Filtering…' : `${poses.length} poses shown`}
              </span>
            </div>
          </div>

          {errorMsg ? (
            <ErrorState
              title="Unable to load pose library"
              message={errorMsg}
              onRetry={() => {
                setLoading(true);
                setErrorMsg(null);
                setRetryTick((t) => t + 1);
              }}
            />
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : poses.length === 0 ? (
            <EmptyState
              surface="light"
              title="No matching poses found"
              description="Try clearing your search query or adjusting the condition or difficulty filters."
              action={
                <Button variant="primary" size="sm" onClick={resetFilters}>
                  Reset All Filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {poses.map((pose) => {
                const activeCondRule = selectedCondition
                  ? pose.conditionRules.find((r) => r.conditionSlug === selectedCondition)
                  : undefined;

                const suitabilityNote = activeCondRule
                  ? activeCondRule.rationale
                  : `${pose.variants.length} easier variant${pose.variants.length === 1 ? '' : 's'} · ${pose.category}`;

                const primaryMuscle =
                  pose.muscles.find((m) => m.involvementRole === 'primary')?.muscleNameEn ??
                  pose.muscles[0]?.muscleNameEn ??
                  'Full body posture';

                return (
                  <PoseCard
                    key={pose.slug}
                    sanskritName={pose.sanskritName}
                    commonNameEn={pose.commonNameEn}
                    commonNameTa={pose.commonNameTa}
                    difficulty={pose.difficulty}
                    durationSeconds={pose.defaultDurationSeconds}
                    cameraView={pose.requiredCameraView}
                    primaryMuscle={primaryMuscle}
                    provenanceLabel={
                      pose.isDemoSeed ? 'Demo Seed · Non-clinical' : pose.provenanceStatus
                    }
                    suitabilityNote={suitabilityNote}
                    actions={
                      <Button
                        variant="outline"
                        surface="light"
                        size="sm"
                        className="w-full"
                        onClick={() => setActivePose(pose)}
                      >
                        Inspect Form & {pose.variants.length} Variant
                        {pose.variants.length === 1 ? '' : 's'}
                      </Button>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Dialog
        open={Boolean(activePose)}
        size="lg"
        heading={activePose ? `${activePose.commonNameEn} (${activePose.sanskritName})` : ''}
        description={activePose?.commonNameTa}
        cancelLabel="Close"
        onClose={() => setActivePose(null)}
      >
        {activePose && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge surface="light" variant="moss">
                {activePose.category}
              </Badge>
              <Badge surface="light" variant="gold">
                {activePose.difficulty}
              </Badge>
              <Badge surface="light" variant="blossom">
                {activePose.isDemoSeed ? 'Demo Seed Only' : activePose.provenanceStatus}
              </Badge>
              <Badge surface="light" variant="moss">
                Camera: {activePose.requiredCameraView}
              </Badge>
            </div>

            <div className="rounded-lg border border-[#AA8950]/40 bg-[#F2E9D5] p-3.5 text-xs">
              <p className="font-semibold text-[#14231B]">Step-by-step Guidance (EN / TA)</p>
              <p className="mt-1 text-[#211F1B]">{activePose.instructionsEn}</p>
              <p className="font-tamil mt-1 text-[#5A5244]">{activePose.instructionsTa}</p>
              <p className="mt-2 font-semibold text-[#1C4731]">
                Breathing cue: {activePose.breathingCueEn}
              </p>
              <p className="font-tamil text-[#5A5244]">{activePose.breathingCueTa}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#AA8950]/40 p-3.5 text-xs">
                <p className="font-semibold text-[#14231B]">Form Checks & Joint Angles</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[#211F1B]">
                  {activePose.formChecks.map((check) => (
                    <li key={check}>{check}</li>
                  ))}
                </ul>
                {activePose.defaultConstraints.map((c) => (
                  <p key={c.jointName} className="mt-2 text-[11px] text-[#5A5244]">
                    <strong>{c.jointName}:</strong> {c.minAngleDeg}°–{c.maxAngleDeg}° (amber ±
                    {c.amberToleranceDeg}°) — {c.cueEn}
                  </p>
                ))}
              </div>

              <div className="rounded-lg border border-[#AA8950]/40 p-3.5 text-xs">
                <p className="font-semibold text-[#14231B]">Intended Muscles & Transition</p>
                <ul className="mt-2 space-y-1">
                  {activePose.muscles.map((m) => (
                    <li key={m.muscleRegionId} className="flex items-center justify-between gap-2">
                      <span>
                        {m.muscleNameEn}{' '}
                        <span className="font-tamil text-[#5A5244]">({m.muscleNameTa})</span>
                      </span>
                      <Badge
                        surface="light"
                        variant={m.involvementRole === 'primary' ? 'moss' : 'gold'}
                      >
                        {m.involvementRole}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] text-[#5A5244]">
                  <strong>Transition:</strong> {activePose.transitionCueEn}
                </p>
              </div>
            </div>

            <Alert variant="warning" title="Stop Conditions">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <ul className="list-disc space-y-1 pl-4">
                  {activePose.stopConditions.map((stop) => (
                    <li key={stop}>{stop}</li>
                  ))}
                </ul>
              </div>
            </Alert>

            {activePose.conditionRules.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                  Condition Suitability Notes (Non-Clinical)
                </h3>
                <div className="mt-2 space-y-2">
                  {activePose.conditionRules.map((rule) => {
                    const meta = SUITABILITY_BADGE_MAP[rule.suitability] ?? {
                      variant: 'gold' as const,
                      label: rule.suitability,
                    };
                    return (
                      <div
                        key={rule.conditionSlug}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#AA8950]/35 bg-white/60 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#14231B]">
                            {rule.conditionSlug}:{' '}
                          </span>
                          <span className="text-[#211F1B]">{rule.rationale}</span>
                        </div>
                        <Badge surface="light" variant={meta.variant}>
                          {meta.label}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                Easier & Accessible Variants ({activePose.variants.length})
              </h3>
              {activePose.variants.length === 0 ? (
                <p className="mt-1 text-xs text-[#5A5244]">No separate easier variants listed.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {activePose.variants.map((variant) => (
                    <div
                      key={variant.slug}
                      className="rounded-lg border border-[#294C36]/35 bg-[#EEF4EE] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#14231B]">
                          {variant.titleEn}{' '}
                          <span className="font-tamil font-normal text-[#5A5244]">
                            ({variant.titleTa})
                          </span>
                        </span>
                        <Badge surface="light" variant="moss">
                          Level {variant.easierLevel} Easier
                        </Badge>
                      </div>
                      <p className="mt-1 text-[#211F1B]">
                        <strong>Why it helps:</strong> {variant.substitutionRationale}
                      </p>
                      <p className="mt-1 text-[#5A5244]">{variant.instructionsEn}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </PageShell>
  );
}
