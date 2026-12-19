import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { useApiHealth } from '../hooks/useApiHealth';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';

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
    title: 'Privacy-First On-Device Processing',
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
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Hero Copy (Left 6 cols) */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#315C47]/20 bg-[#DCE7DC] px-3 py-1 text-xs font-medium text-[#1B382A]">
              <span className="h-2 w-2 rounded-full bg-[#65A47B]" aria-hidden="true" />
              <span>ON-DEVICE AI POSE DETECTION</span>
            </div>

            <h1 className="font-headline text-3xl leading-[1.15] font-semibold tracking-tight text-[#202824] sm:text-5xl">
              {language === 'ta'
                ? 'நிகழ்நேர AI தோரணை பகுப்பாய்வுடன் கூடிய தனிப்பயனாக்கப்பட்ட யோகா சிகிச்சை'
                : 'Personalized Yoga Therapy Guided by Real-Time AI Posture Analysis'}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#58605B] sm:text-lg">
              {language === 'ta'
                ? 'மருத்துவ அடிப்படையிலான உடற்பயிற்சி திட்டங்கள், 33-புள்ளி எலும்புக்கூடு கண்காணிப்பு மற்றும் தமிழ் / ஆங்கில குரல் வழிகாட்டல்.'
                : 'Evidence-informed yoga therapy plans tailored to your body, backed by calm computer-vision alignment tracking, bilingual English & Tamil voice cues, and complete on-device camera privacy.'}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Link
                to="/onboarding"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#315C47] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#1B382A]"
              >
                <span>Start Health Assessment</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/session"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-6 py-3 text-sm font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
              >
                <span>View Demo Session</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#58605B]">
              <p className="inline-flex items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-[16px] text-[#315C47]"
                  aria-hidden="true"
                >
                  lock
                </span>
                <span>On-device MediaPipe processing • No raw video saved</span>
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5DE] bg-[#FFFFFF] px-2.5 py-0.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    healthState.status === 'success'
                      ? 'bg-[#65A47B]'
                      : healthState.status === 'loading'
                        ? 'bg-[#E9B45B]'
                        : 'bg-[#D96B65]'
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
                    className="ml-1 inline-flex items-center text-[#315C47] hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </button>
                )}
              </span>
            </div>
          </div>

          {/* Hero Visual Card (Right 6 cols): Warrior II Yoga with Skeletal Pose Tracking Overlay */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#DCE5DE] bg-[#151D19] shadow-lg">
              <img
                src="/images/hero_yoga_practitioner.jpg"
                alt="Woman practicing Warrior II yoga pose with real-time AI skeletal tracking overlay"
                className="aspect-[4/3] w-full object-cover opacity-90"
              />

              {/* Subtle 33-Landmark Skeletal Tracking SVG Overlay */}
              <svg
                viewBox="0 0 600 450"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <line
                  x1="300"
                  y1="40"
                  x2="300"
                  y2="410"
                  stroke="#779B83"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  opacity="0.55"
                />
                <g stroke="#65A47B" strokeWidth="2.5" strokeLinecap="round" opacity="0.9">
                  <line x1="300" y1="95" x2="300" y2="148" />
                  <line x1="300" y1="148" x2="298" y2="245" />
                  <line x1="262" y1="148" x2="338" y2="148" />
                  <line x1="262" y1="148" x2="205" y2="152" />
                  <line x1="205" y1="152" x2="148" y2="150" />
                  <line x1="338" y1="148" x2="395" y2="146" />
                  <line x1="395" y1="146" x2="452" y2="145" />
                  <line x1="274" y1="245" x2="322" y2="245" />
                  <line x1="274" y1="245" x2="225" y2="310" stroke="#E9B45B" />
                  <line x1="225" y1="310" x2="218" y2="385" stroke="#E9B45B" />
                  <line x1="322" y1="245" x2="378" y2="318" />
                  <line x1="378" y1="318" x2="420" y2="385" />
                </g>
                <g fill="#65A47B" stroke="#FFFFFF" strokeWidth="1.5">
                  <circle cx="300" cy="95" r="5" />
                  <circle cx="262" cy="148" r="5" />
                  <circle cx="338" cy="148" r="5" />
                  <circle cx="205" cy="152" r="4.5" />
                  <circle cx="148" cy="150" r="4.5" />
                  <circle cx="395" cy="146" r="4.5" />
                  <circle cx="452" cy="145" r="4.5" />
                  <circle cx="274" cy="245" r="5" />
                  <circle cx="322" cy="245" r="5" />
                  <circle cx="225" cy="310" r="6" fill="#E9B45B" />
                  <circle cx="218" cy="385" r="4.5" />
                  <circle cx="378" cy="318" r="5" />
                  <circle cx="420" cy="385" r="4.5" />
                </g>
              </svg>

              {/* Floating Pose Telemetry Overlay */}
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#858D87]/60 bg-[#151D19]/90 px-4 py-3 text-[#F7F8F5] backdrop-blur-sm">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#65A47B]" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-[11px] tracking-wider opacity-80">
                      POSE CONFIDENCE
                    </p>
                    <p className="font-mono text-sm font-medium tabular-nums">98.4% • Warrior II</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="rounded bg-[#E3F0E7] px-2.5 py-1 text-[#234730]">
                    SPINE: 178°
                  </span>
                  <span className="rounded bg-[#FBF1DE] px-2.5 py-1 text-[#5C4011]">
                    L KNEE: 94°
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-[#DCE5DE] bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-headline text-2xl font-semibold text-[#202824] sm:text-3xl">
              How It Works
            </h2>
            <p className="mt-2 text-base text-[#58605B]">
              Three guided clinical steps from health screening to live posture feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col gap-3 rounded-xl border border-[#DCE5DE] bg-[#F7F8F5] p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCE7DC] font-mono text-xs font-medium text-[#1B382A]">
                  {item.step}
                </span>
                <h3 className="font-title text-lg font-semibold text-[#202824]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[#58605B]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-headline text-2xl font-semibold text-[#202824] sm:text-3xl">
              Intelligent Posture &amp; Wellness Guidance
            </h2>
            <p className="mt-2 text-base text-[#58605B]">
              Designed to feel calm, unhurried, and respectful of your movement limits.
            </p>
          </div>
          <Link
            to="/poses"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#315C47] hover:underline"
          >
            <span>Browse All Therapeutic Poses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="flex flex-col gap-2.5 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6"
            >
              <span
                className="material-symbols-outlined text-[24px] text-[#315C47]"
                aria-hidden="true"
              >
                {feat.icon}
              </span>
              <h3 className="font-title text-base font-semibold text-[#202824]">{feat.title}</h3>
              <p className="text-sm leading-relaxed text-[#58605B]">{feat.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Conditions Grid */}
      <section className="border-t border-[#DCE5DE] bg-[#FFFFFF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-headline text-2xl font-semibold text-[#202824] sm:text-3xl">
              Supported Wellness Goals
            </h2>
            <p className="mt-2 text-base text-[#58605B]">
              Select your area of discomfort during onboarding to calibrate exercise intensity and
              restrictions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUPPORTED_GOALS.map((goal) => (
              <Link
                key={goal.title}
                to="/onboarding"
                className="flex items-start gap-3 rounded-xl border border-[#DCE5DE] bg-[#F7F8F5] p-5 transition-colors hover:border-[#315C47]"
              >
                <span
                  className="material-symbols-outlined mt-0.5 text-[20px] text-[#315C47]"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <div>
                  <h3 className="font-title text-base font-semibold text-[#202824]">
                    {goal.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#58605B]">{goal.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Medical Disclaimer Banner */}
      <section id="safety" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-start gap-4 rounded-xl border border-[#E9B45B] bg-[#FBF1DE] p-6">
          <span
            className="material-symbols-outlined shrink-0 text-[24px] text-[#5C4011]"
            aria-hidden="true"
          >
            medical_services
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-base font-semibold text-[#5C4011]">
              Wellness Guidance Notice — Non-Diagnostic Support
            </h3>
            <p className="text-sm leading-relaxed text-[#5C4011]">
              SanaMotion AI provides structured posture feedback and educational yoga therapy flows.
              It does not diagnose conditions or replace clinical physiotherapy. Always stop
              immediately if you experience sharp pain, tingling, or dizziness, and consult a
              physician before beginning exercise following surgery or injury.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#DCE5DE] bg-[#FFFFFF] p-8 md:flex-row md:items-center md:p-10">
          <div className="max-w-xl">
            <h2 className="font-headline text-2xl font-semibold text-[#202824]">
              Start your safe, guided practice
            </h2>
            <p className="mt-1.5 text-base text-[#58605B]">
              Create your account and complete the 6-step health intake to generate your tailored
              therapy plan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/onboarding"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#315C47] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#1B382A]"
            >
              <span>Begin Assessment</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/sign-in"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-6 py-3 text-sm font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
