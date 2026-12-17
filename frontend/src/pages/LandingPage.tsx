import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Camera,
  HeartPulse,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import heroSanctuaryArtUrl from '../assets/sanctuary/hero-forest-sanctuary.svg';
import { useApiHealth } from '../hooks/useApiHealth';
import { YOGA_COPY, type UiLanguage } from '../theme/yogaCopy';
import { BotanicalCanopy } from '../components/fx/BotanicalCanopy';
import { MoonlitPetals } from '../components/fx/MoonlitPetals';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, ErrorState, PoseCard, Skeleton } from '../components/ui';

const DEMO_SAMPLE_POSES = [
  {
    sanskritName: 'Tadasana',
    commonNameEn: 'Mountain Pose (Supported)',
    commonNameTa: 'தாடாசனம் (மலை நிலை)',
    difficulty: 'gentle' as const,
    durationSeconds: 60,
    cameraView: 'front' as const,
    primaryMuscle: 'Quadriceps & Core',
    provenanceLabel: 'Demo Seed',
    suitabilityNote: 'Gentle standing posture awareness; chair-supported variant available.',
  },
  {
    sanskritName: 'Marjaryasana-Bitilasana',
    commonNameEn: 'Gentle Cat-Cow Mobility',
    commonNameTa: 'பூனை-பசு இயக்கம்',
    difficulty: 'gentle' as const,
    durationSeconds: 75,
    cameraView: 'side' as const,
    primaryMuscle: 'Spinal Extensors',
    provenanceLabel: 'Demo Seed',
    suitabilityNote: 'Slow breath-led mobility; seated chair variant available for knee comfort.',
  },
  {
    sanskritName: 'Balasana',
    commonNameEn: 'Supported Resting Pose',
    commonNameTa: 'பாலாசனம் (ஓய்வு நிலை)',
    difficulty: 'restorative' as const,
    durationSeconds: 90,
    cameraView: 'side' as const,
    primaryMuscle: 'Upper Back & Glutes',
    provenanceLabel: 'Demo Seed',
    suitabilityNote: 'Restorative cool-down with bolster or chair-rest adaptation.',
  },
];

export function LandingPage({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const navigate = useNavigate();
  const { healthState, refreshHealth } = useApiHealth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'poses' | 'conditions'>('poses');

  function handleHeroSearch(event: FormEvent) {
    event.preventDefault();
    const cleaned = searchQuery.trim();
    if (searchScope === 'poses') {
      navigate(cleaned ? `/poses?q=${encodeURIComponent(cleaned)}` : '/poses');
    } else {
      navigate('/assessment');
    }
  }

  return (
    <PageShell transparentHeader language={language} onToggleLanguage={onToggleLanguage}>
      {/* SECTION 1 — ASYMMETRIC DARK FOREST SANCTUARY HERO */}
      <section className="relative overflow-hidden bg-[#14231B] pt-28 pb-16 sm:pt-32 sm:pb-20 lg:min-h-[620px]">
        <img
          src={heroSanctuaryArtUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-85 select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14231B] via-[#14231B]/82 to-[#14231B]/30"
        />
        <div aria-hidden="true" className="manga-speedlines pointer-events-none absolute inset-0" />
        <MoonlitPetals />
        <BotanicalCanopy variant="hero" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="blossom">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{YOGA_COPY.nonDiagnosticBadge[language]}</span>
                </Badge>
                <span className="font-anime-script hidden text-lg text-[#F4C8D2]/90 sm:inline">
                  Sanctuary Edition
                </span>
              </div>

              <h1 className="font-display mt-5 text-4xl leading-[1.04] font-bold tracking-wide text-[#FAF6EC] uppercase italic sm:text-6xl">
                {YOGA_COPY.heroHeadlineLine1[language]}
                <span className="mt-1 block text-[#F4C8D2]">
                  {YOGA_COPY.heroHeadlineLine2[language]}
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#C9D2C4] sm:text-base">
                {YOGA_COPY.heroEyebrow[language]} — safety-gated 15–20-minute plans, local browser
                MediaPipe posture feedback, bilingual Tamil/English spoken cues, and an interactive
                muscle anatomy guide.
              </p>

              {/* Framed Search / Entry Card matching PC Specs visual rhythm */}
              <div className="mt-7 rounded-xl border-2 border-[#211F1B] bg-[#14231B]/95 p-4 shadow-[6px_6px_0_#AA8950] backdrop-blur-sm">
                <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Lookup mode">
                  <button
                    type="button"
                    onClick={() => setSearchScope('poses')}
                    aria-pressed={searchScope === 'poses'}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold transition ${
                      searchScope === 'poses'
                        ? 'border-[#AA8950] bg-[#F1E8D2] text-[#211F1B]'
                        : 'border-[#AA8950]/30 bg-[#203B2B] text-[#C9D2C4] hover:border-[#AA8950]/60'
                    }`}
                  >
                    <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Browse Poses</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchScope('conditions')}
                    aria-pressed={searchScope === 'conditions'}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold transition ${
                      searchScope === 'conditions'
                        ? 'border-[#AA8950] bg-[#F1E8D2] text-[#211F1B]'
                        : 'border-[#AA8950]/30 bg-[#203B2B] text-[#C9D2C4] hover:border-[#AA8950]/60'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Start Intake Check</span>
                  </button>
                </div>

                <form
                  onSubmit={handleHeroSearch}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center"
                >
                  <label htmlFor="hero-pose-search" className="sr-only">
                    Search gentle yoga poses or conditions
                  </label>
                  <div className="relative flex-1">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#AA8950]"
                    />
                    <input
                      id="hero-pose-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search gentle poses (e.g. Tadasana, Cat-Cow)…"
                      className="w-full rounded-lg border border-[#AA8950]/35 bg-[#203B2B]/80 py-2.5 pr-3 pl-9 text-sm text-[#FAF6EC] placeholder:text-[#8F9B8A] focus:border-[#E9A6B7] focus:outline-none"
                    />
                  </div>
                  <Button type="submit" rightIcon={ArrowRight}>
                    {searchScope === 'poses' ? 'Explore Poses' : 'Begin Safety Intake'}
                  </Button>
                </form>
              </div>
            </div>

            {/* Right Column: Live API Health & Sanctuary Readiness Card */}
            <div className="lg:col-span-5">
              <div
                aria-live="polite"
                className="codex-panel-border rounded-2xl bg-[#1A2E23]/95 p-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#AA8950]/25 pb-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#AA8950] uppercase">
                    <Activity className="h-4 w-4 text-[#E9A6B7]" aria-hidden="true" />
                    <span>Sanctuary API Telemetry</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={refreshHealth}
                    loading={healthState.status === 'loading'}
                    leftIcon={RefreshCw}
                  >
                    Refresh
                  </Button>
                </div>

                {healthState.status === 'loading' && (
                  <div className="mt-4 space-y-2.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                )}

                {healthState.status === 'error' && (
                  <div className="mt-4">
                    <ErrorState
                      title="API Disconnected"
                      message={healthState.message}
                      onRetry={refreshHealth}
                    />
                  </div>
                )}

                {healthState.status === 'success' && (
                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#C9D2C4]">Status</dt>
                      <dd className="font-numeric rounded bg-[#294C36] px-2 py-0.5 font-semibold text-[#FAF6EC] uppercase">
                        {healthState.data.status}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#C9D2C4]">Service</dt>
                      <dd className="font-numeric text-[#FAF6EC]">{healthState.data.service}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#C9D2C4]">Version</dt>
                      <dd className="font-numeric text-[#FAF6EC]">v{healthState.data.version}</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#C9D2C4]">Vision Privacy</dt>
                      <dd className="inline-flex items-center gap-1 text-[#8fb474]">
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Browser-Local Only</span>
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#AA8950]/20 pt-3">
                  <Link
                    to="/assessment"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#AA8950]/70 bg-[#F1E8D2] px-3 py-1.5 text-xs font-bold text-[#211F1B] transition hover:bg-[#FAF6EC]"
                  >
                    Safety Intake
                  </Link>
                  <Link
                    to="/session"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#AA8950]/50 bg-[#203B2B] px-3 py-1.5 text-xs font-bold text-[#FAF6EC] transition hover:border-[#E9A6B7]"
                  >
                    Session Preview
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — PARCHMENT EDITORIAL STARTER POSES */}
      <section className="parchment-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#AA8950]/35 pb-5">
            <div>
              <Badge variant="parchment">Demo Seed Preview</Badge>
              <h2 className="font-display mt-2 text-2xl font-bold text-[#14231B] sm:text-3xl">
                Gentle Starter Poses &amp; Modifications
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-[#5A5244]">
                Every pose carries explicit condition suitability, easier variants, and provenance
                metadata. Live database filtering arrives in Step 05.
              </p>
            </div>
            <Link
              to="/poses"
              className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#211F1B] bg-[#203B2B] px-4 py-2 text-xs font-bold text-[#FAF6EC] shadow-[3px_3px_0_#AA8950] transition hover:bg-[#294C36]"
            >
              <span>Open Pose Library</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {DEMO_SAMPLE_POSES.map((pose) => (
              <PoseCard
                key={pose.sanskritName}
                {...pose}
                surface="light"
                actions={
                  <Link
                    to="/poses"
                    className="text-xs font-bold text-[#203B2B] underline underline-offset-2 hover:text-[#A94C36]"
                  >
                    Inspect Variants
                  </Link>
                }
              />
            ))}
          </div>

          <div className="mt-8">
            <Alert variant="info" title="Conservative Safety & Medical Disclosure">
              Completing an assessment or practicing with posture guidance does not constitute
              medical clearance. Stop immediately if you experience sharp pain, numbness, dizziness,
              or breathlessness.
            </Alert>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
