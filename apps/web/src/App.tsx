import { useCallback, useEffect, useState } from 'react';
import { Activity, Camera, HeartPulse, Languages, RefreshCw, ShieldAlert } from 'lucide-react';
import type { HealthResponse } from '@yoga/shared';
import { fetchApiHealth } from './api/health';

type HealthState =
  | { status: 'loading' }
  | { status: 'success'; data: HealthResponse }
  | { status: 'error'; message: string };

const BASELINE_PILLARS = [
  {
    icon: ShieldAlert,
    title: 'Deterministic Safety Gate',
    description:
      'Red-flag screening and pregnancy/post-surgery clearance checks are enforced deterministically on both UI and API.',
  },
  {
    icon: Camera,
    title: 'Local MediaPipe Vision',
    description:
      'Pose landmark estimation runs locally inside the browser. Raw camera video is never uploaded or stored by default.',
  },
  {
    icon: Languages,
    title: 'Tamil & English Guidance',
    description:
      'Step-by-step posture cues, spoken corrections one at a time, and an anatomy depth-indicator map in both languages.',
  },
];

export function App() {
  const [healthState, setHealthState] = useState<HealthState>({ status: 'loading' });
  const [refreshNonce, setRefreshNonce] = useState(0);

  const handleRefresh = useCallback(() => {
    setHealthState({ status: 'loading' });
    setRefreshNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchApiHealth(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setHealthState({ status: 'success', data });
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Unable to reach the Yoga Therapy API.';
        setHealthState({ status: 'error', message });
      });

    return () => controller.abort();
  }, [refreshNonce]);

  return (
    <div className="flex min-h-screen flex-col bg-[#14231B] text-[#FAF6EC]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:rounded focus:bg-[#F1E8D2] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#211F1B]"
      >
        Skip to main content
      </a>

      <header className="border-b border-[#AA8950]/45 bg-[#E5D7B9] text-[#211F1B]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-wide text-[#14231B]">
                AI Yoga Therapy Coach
              </p>
              <p className="text-xs font-semibold text-[#5A5244]">
                யோகா நல வழிகாட்டி • Wellness Sanctuary Baseline
              </p>
            </div>
          </div>

          <span className="rounded-full border border-[#AA8950]/60 bg-[#203B2B] px-3 py-1 text-xs font-semibold text-[#FAF6EC]">
            Step 01 • Foundation
          </span>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6"
      >
        <section className="rounded-2xl border border-[#AA8950]/40 bg-[#203B2B]/85 p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E9A6B7]/40 bg-[#14231B]/80 px-3 py-1 text-xs font-semibold text-[#F4C8D2]">
                Non-Diagnostic Wellness Prototype
              </span>
              <h1 className="font-display mt-4 text-3xl font-bold tracking-wide text-[#FAF6EC] sm:text-4xl">
                Condition-Aware Yoga &amp; Posture Sanctuary
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#C9D2C4] sm:text-base">
                A calm, safety-first yoga wellness platform combining personalised 15–20-minute
                sessions, local MediaPipe posture coaching, muscle anatomy guidance, and
                conservative pain-aware progression. Not a medical device or clinical diagnosis
                tool.
              </p>
            </div>

            <div
              aria-live="polite"
              className="w-full rounded-xl border border-[#AA8950]/50 bg-[#14231B] p-4 sm:w-80"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#AA8950]/25 pb-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#AA8950] uppercase">
                  <Activity className="h-4 w-4 text-[#E9A6B7]" aria-hidden="true" />
                  <span>API Health Status</span>
                </span>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={healthState.status === 'loading'}
                  className="inline-flex items-center gap-1.5 rounded border border-[#AA8950]/60 bg-[#203B2B] px-2.5 py-1 text-xs font-semibold text-[#FAF6EC] transition hover:border-[#E9A6B7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${healthState.status === 'loading' ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              </div>

              {healthState.status === 'loading' && (
                <p className="mt-3 text-xs text-[#C9D2C4]">Checking /api/health…</p>
              )}

              {healthState.status === 'error' && (
                <div role="alert" className="mt-3 space-y-2 text-xs">
                  <p className="font-semibold text-[#F4C8D2]">API Disconnected</p>
                  <p className="text-[#C9D2C4]">{healthState.message}</p>
                </div>
              )}

              {healthState.status === 'success' && (
                <dl className="mt-3 space-y-1.5 text-xs">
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
                    <dt className="text-[#C9D2C4]">Environment</dt>
                    <dd className="font-numeric text-[#FAF6EC]">{healthState.data.environment}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#C9D2C4]">DB / Auth Env</dt>
                    <dd className="font-numeric text-[#AA8950]">
                      {healthState.data.env.ready ? 'Ready' : 'Pending Step 02'}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        </section>

        <section aria-label="Core architecture pillars" className="grid gap-4 md:grid-cols-3">
          {BASELINE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="rounded-xl border border-[#AA8950]/40 bg-[#F1E8D2] p-5 text-[#211F1B] shadow-md"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-base font-bold text-[#14231B]">
                    {pillar.title}
                  </h2>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#5A5244]">{pillar.description}</p>
              </article>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-[#AA8950]/25 bg-[#101D16] py-5 text-center text-xs text-[#C9D2C4]">
        <p className="mx-auto max-w-4xl px-4">
          AI Yoga Therapy Coach — Educational Wellness Prototype. Never push through pain; stop
          immediately and seek qualified medical care for concerning symptoms.
        </p>
      </footer>
    </div>
  );
}

export default App;
