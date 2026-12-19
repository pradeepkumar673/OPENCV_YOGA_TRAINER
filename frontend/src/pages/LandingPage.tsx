import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useApiHealth } from '../hooks/useApiHealth';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import { EditorialHeading, EditorialSection } from '../components/editorial/EditorialSection';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Health Assessment',
    description:
      'Complete a 6-step intake recording wellness goals, mobility baselines, and pain or red-flag screening.',
  },
  {
    step: '02',
    title: 'Personalized Therapy Plan',
    description:
      'Receive a structured weekly schedule of gentle, non-contraindicated poses tailored to your comfort level.',
  },
  {
    step: '03',
    title: 'Live AI Yoga Session',
    description:
      'Practice with real-time 33-landmark skeletal posture alignment, voice feedback, and live hold guidance.',
  },
] as const;

const FEATURES = [
  {
    icon: 'skeleton',
    title: '33-Landmark Pose Tracking',
    description:
      'Real-time joint angle analysis calculates spine neutrality, knee flexion, and shoulder symmetry at 30 FPS.',
  },
  {
    icon: 'fact_check',
    title: 'Condition-Aware Plans',
    description:
      'Deterministic clinical screening excludes contraindicated poses when red-flag symptoms or pain thresholds appear.',
  },
  {
    icon: 'record_voice_over',
    title: 'Bilingual Voice Guidance',
    description:
      'Clear spoken posture cues and on-screen captions available seamlessly in both English and தமிழ் (Tamil).',
  },
  {
    icon: 'accessibility',
    title: 'Muscle Activation Mapping',
    description:
      'Visual anatomical diagrams highlight target primary and stabilizing muscle groups during every exercise hold.',
  },
  {
    icon: 'shield_lock',
    title: 'Privacy-First Processing',
    description:
      'All webcam frames remain strictly local inside your browser. Zero video frames are uploaded or recorded.',
  },
  {
    icon: 'monitoring',
    title: 'Session Progress Tracking',
    description:
      'Review posture consistency scores, range-of-motion stability trends, and export one-page clinical reports.',
  },
] as const;

const SUPPORTED_GOALS = [
  {
    title: 'Lower Back Discomfort',
    description: 'Gentle lumbar decompression and core stabilization.',
  },
  {
    title: 'Knee Mobility',
    description: 'Controlled flexion, quad engagement, and joint support.',
  },
  {
    title: 'Neck & Shoulder Tension',
    description: 'Thoracic opening and upper trapezius relaxation.',
  },
  {
    title: 'Stress Management',
    description: 'Paced breathing and restorative nervous-system release.',
  },
  {
    title: 'Flexibility & Range',
    description: 'Gradual hamstring, hip flexor, and spine lengthening.',
  },
  {
    title: 'General Recovery',
    description: 'Low-impact posture awareness for everyday vitality.',
  },
] as const;

export function LandingPage({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const { healthState, refreshHealth } = useApiHealth();

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      {/* SECTION 1 — DEEP FOREST HERO WITH TREE BRANCH BOUNDARY */}
      <EditorialSection
        surface="forest"
        bottomBranch={{ position: 'right', variant: 'canopy' }}
        className="pt-12 pb-24 sm:pt-16 sm:pb-28 lg:pt-20 lg:pb-32"
      >
        <div className="editorial-fade-in grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Asymmetric Editorial Hero Copy (Left 6 cols) */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#B9A16A] uppercase">
              00 — ON-DEVICE AI YOGA THERAPY
            </p>

            <h1 className="font-editorial text-4xl leading-[1.03] font-semibold tracking-tight text-[#FAF7EF] sm:text-5xl lg:text-6xl">
              {language === 'ta'
                ? 'நிகழ்நேர AI தோரணை பகுப்பாய்வுடன் கூடிய தனிப்பயனாக்கப்பட்ட யோகா சிகிச்சை'
                : 'Personalized Yoga Therapy Guided by Real-Time AI Posture Analysis'}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#FAF7EF]/80 sm:text-base">
              {language === 'ta'
                ? 'மருத்துவ அடிப்படையிலான உடற்பயிற்சி திட்டங்கள், 33-புள்ளி எலும்புக்கூடு கண்காணிப்பு மற்றும் தமிழ் / ஆங்கில குரல் வழிகாட்டல்.'
                : 'Evidence-informed yoga therapy plans tailored to your body, backed by calm computer-vision alignment tracking, bilingual English & Tamil voice cues, and complete on-device camera privacy.'}
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                to="/onboarding"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#B9A16A] px-7 py-3 text-xs font-semibold tracking-wider text-[#10271D] uppercase transition hover:bg-[#cbb37c]"
              >
                <span>Start Health Assessment</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/session"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#B9A16A]/45 bg-[#183629] px-7 py-3 text-xs font-semibold tracking-wider text-[#FAF7EF] uppercase transition hover:border-[#B9A16A]"
              >
                <span>View Demo Session</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#FAF7EF]/70">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-[16px] text-[#8A9C79]"
                  aria-hidden="true"
                >
                  lock
                </span>
                <span>On-device MediaPipe • Zero video saved</span>
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-[#B9A16A]/35 bg-[#183629] px-3 py-1 text-[11px] font-medium text-[#FAF7EF]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    healthState.status === 'success'
                      ? 'bg-[#8A9C79]'
                      : healthState.status === 'loading'
                        ? 'bg-[#B9A16A]'
                        : 'bg-[#C96D61]'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  API:{' '}
                  {healthState.status === 'success'
                    ? 'Healthy'
                    : healthState.status === 'loading'
                      ? 'Checking…'
                      : 'Offline'}
                </span>
                {healthState.status === 'error' && (
                  <button
                    type="button"
                    onClick={refreshHealth}
                    aria-label="Retry API health check"
                    className="ml-1 inline-flex items-center text-[#B9A16A] hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </button>
                )}
              </span>
            </div>
          </div>

          {/* Right 6 cols: Framed Forest Sanctuary & Warrior II Skeletal Telemetry */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-xl border border-[#B9A16A]/35 bg-[#183629] shadow-2xl">
              <img
                src="/images/forest-hero-canopy.jpg"
                alt="Sunlit forest sanctuary backdrop"
                className="aspect-[16/10] w-full object-cover opacity-50"
              />
              <img
                src="/images/hero_yoga_practitioner.jpg"
                alt="Practitioner performing Warrior II yoga pose with AI posture alignment"
                className="absolute inset-0 h-full w-full object-cover mix-blend-lighten opacity-85"
              />

              {/* Subtle 33-Landmark Skeletal Tracking SVG Overlay */}
              <svg
                viewBox="0 0 600 400"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <line
                  x1="300"
                  y1="30"
                  x2="300"
                  y2="370"
                  stroke="#B9A16A"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  opacity="0.45"
                />
                <g stroke="#8A9C79" strokeWidth="2.5" strokeLinecap="round" opacity="0.92">
                  <line x1="300" y1="84" x2="300" y2="136" />
                  <line x1="300" y1="136" x2="298" y2="225" />
                  <line x1="262" y1="136" x2="338" y2="136" />
                  <line x1="262" y1="136" x2="205" y2="140" />
                  <line x1="205" y1="140" x2="148" y2="138" />
                  <line x1="338" y1="136" x2="395" y2="134" />
                  <line x1="395" y1="134" x2="452" y2="132" />
                  <line x1="274" y1="225" x2="322" y2="225" />
                  <line x1="274" y1="225" x2="225" y2="288" stroke="#B9A16A" />
                  <line x1="225" y1="288" x2="218" y2="352" stroke="#B9A16A" />
                  <line x1="322" y1="225" x2="378" y2="294" />
                  <line x1="378" y1="294" x2="420" y2="352" />
                </g>
                <g fill="#8A9C79" stroke="#FAF7EF" strokeWidth="1.5">
                  <circle cx="300" cy="84" r="4.5" />
                  <circle cx="262" cy="136" r="4.5" />
                  <circle cx="338" cy="136" r="4.5" />
                  <circle cx="274" cy="225" r="4.5" />
                  <circle cx="322" cy="225" r="4.5" />
                  <circle cx="225" cy="288" r="5.5" fill="#B9A16A" />
                  <circle cx="378" cy="294" r="4.5" />
                </g>
              </svg>

              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B9A16A]/35 bg-[#10271D]/90 px-4 py-3 text-[#FAF7EF] backdrop-blur-xs">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#B9A16A] uppercase">
                    POSE CONFIDENCE
                  </p>
                  <p className="font-mono text-sm font-medium tabular-nums">98.4% • Warrior II</p>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="rounded bg-[#183629] px-2.5 py-1 text-[#DCE7D2]">
                    SPINE: 178°
                  </span>
                  <span className="rounded bg-[#B9A16A]/20 px-2.5 py-1 text-[#E5D3A3]">
                    L KNEE: 94°
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </EditorialSection>

      {/* SECTION 2 — WARM CREAM: HOW IT WORKS (01 / 02 / 03) */}
      <EditorialSection
        id="how-it-works"
        surface="cream"
        bottomBranch={{ position: 'left', variant: 'bough' }}
        className="pt-20 pb-24"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <EditorialHeading
              surface="cream"
              eyebrow="01 — THE METHOD"
              title="Three Guided Steps From Screening to Calm Practice"
            />
          </div>
          <p className="text-sm leading-relaxed text-[#242923]/80 lg:col-span-6">
            Every session begins with your comfort and safety boundaries, building an unhurried
            practice calibrated to your joints and breath.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <article
              key={item.step}
              className="flex flex-col gap-3 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-7"
            >
              <span className="font-editorial text-3xl font-semibold text-[#B9A16A]">
                {item.step}
              </span>
              <h3 className="font-editorial text-2xl font-semibold text-[#10271D]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[#242923]/80">{item.description}</p>
            </article>
          ))}
        </div>
      </EditorialSection>

      {/* SECTION 3 — DEEP FOREST: INTELLIGENT POSTURE & BIOMECHANICS */}
      <EditorialSection
        id="features"
        surface="forest"
        bottomBranch={{ position: 'right', variant: 'canopy' }}
        className="pt-20 pb-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-6">
          <EditorialHeading
            surface="forest"
            eyebrow="02 — POSTURE INTELLIGENCE"
            title="Clinical Precision Meets Natural Calm"
            subtitle="Designed to respect your movement limits without noisy dashboards or invasive recording."
          />
          <Link
            to="/poses"
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#B9A16A] uppercase hover:underline"
          >
            <span>Explore 24 Therapeutic Poses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="flex flex-col gap-3 rounded-xl border border-[#B9A16A]/25 bg-[#183629]/85 p-7 transition-colors hover:border-[#B9A16A]/65"
            >
              <span
                className="material-symbols-outlined text-[24px] text-[#B9A16A]"
                aria-hidden="true"
              >
                {feat.icon}
              </span>
              <h3 className="font-editorial text-2xl font-semibold text-[#FAF7EF]">{feat.title}</h3>
              <p className="text-sm leading-relaxed text-[#FAF7EF]/75">{feat.description}</p>
            </div>
          ))}
        </div>
      </EditorialSection>

      {/* SECTION 4 — WARM CREAM: SUPPORTED WELLNESS GOALS */}
      <EditorialSection
        surface="cream"
        bottomBranch={{ position: 'left', variant: 'twig' }}
        className="pt-20 pb-24"
      >
        <EditorialHeading
          surface="cream"
          eyebrow="03 — SUPPORTED GOALS"
          title="Tailored to Your Body's Needs"
          subtitle="Select your focus area during onboarding to calibrate exercise pacing, camera angles, and safer chair or wall adaptations."
        />

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_GOALS.map((goal) => (
            <Link
              key={goal.title}
              to="/onboarding"
              className="group flex items-start gap-3.5 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 transition-colors hover:border-[#183629]"
            >
              <span
                className="material-symbols-outlined mt-0.5 text-[20px] text-[#8A9C79] transition-colors group-hover:text-[#183629]"
                aria-hidden="true"
              >
                check_circle
              </span>
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#10271D]">
                  {goal.title}
                </h3>
                <p className="mt-1 text-sm text-[#242923]/75">{goal.description}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Safety & Non-Diagnostic Notice */}
        <div
          id="safety"
          className="mt-12 flex items-start gap-4 rounded-xl border border-[#C96D61]/45 bg-[#F9EAE8] p-6 text-[#6E2A22]"
        >
          <span
            className="material-symbols-outlined shrink-0 text-[24px] text-[#C96D61]"
            aria-hidden="true"
          >
            medical_services
          </span>
          <div className="space-y-1">
            <h3 className="font-editorial text-xl font-semibold">
              Wellness Guidance Notice — Non-Diagnostic Support
            </h3>
            <p className="text-sm leading-relaxed opacity-90">
              SanaMotion AI provides structured posture feedback and educational yoga therapy flows.
              It does not diagnose conditions or replace clinical physiotherapy. Always stop
              immediately if you experience sharp pain, tingling, or dizziness.
            </p>
          </div>
        </div>
      </EditorialSection>

      {/* SECTION 5 — DEEP FOREST FINAL CTA */}
      <EditorialSection surface="forest" className="pt-20 pb-28 sm:pb-32">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#B9A16A] uppercase">
            04 — BEGIN YOUR PRACTICE
          </p>
          <h2 className="font-editorial mt-3 text-4xl font-semibold text-[#FAF7EF] sm:text-5xl">
            Every Movement Begins With Calm Awareness
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#FAF7EF]/80 sm:text-base">
            Create your account and complete the 6-step health screening to unlock your personalized
            weekly yoga therapy plan.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/onboarding"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#B9A16A] px-7 py-3 text-xs font-semibold tracking-wider text-[#10271D] uppercase transition hover:bg-[#cbb37c]"
            >
              <span>Begin Assessment</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/sign-in"
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#B9A16A]/45 bg-[#183629] px-7 py-3 text-xs font-semibold tracking-wider text-[#FAF7EF] uppercase transition hover:border-[#B9A16A]"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </EditorialSection>
    </PageShell>
  );
}
