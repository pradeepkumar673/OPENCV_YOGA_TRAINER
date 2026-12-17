import { Link } from 'react-router-dom';
import { Activity, Flower2, ShieldCheck } from 'lucide-react';
import { useApiHealth } from '../../hooks/useApiHealth';
import { BotanicalCanopy } from '../fx/BotanicalCanopy';

export function Footer() {
  const { healthState } = useApiHealth();

  return (
    <footer className="relative mt-0 border-t border-[#AA8950]/25 bg-[#14231B] pt-16 pb-14 text-xs text-[#C9D2C4]">
      <BotanicalCanopy variant="footer" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-[#AA8950]/25 pb-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3 text-left">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#AA8950]/75 bg-[#203B2B] text-[#F4C8D2] shadow-md">
                <Flower2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="font-display block text-xl font-bold text-[#FAF6EC]">
                  AI Yoga Therapy Coach
                </span>
                <span className="block text-[11px] tracking-widest text-[#E9A6B7] uppercase">
                  Calm • Condition-Aware • Local Vision
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-md text-xs leading-relaxed text-[#C9D2C4]">
              An educational yoga wellness prototype pairing deterministic safety screening and
              15–20-minute routine planning with browser-local MediaPipe posture guidance and
              bilingual Tamil/English cues.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#AA8950]/40 bg-[#1A2E23] px-3 py-1.5">
              <Activity className="h-3.5 w-3.5 text-[#E9A6B7]" aria-hidden="true" />
              <span>
                API:{' '}
                {healthState.status === 'success'
                  ? `${healthState.data.service} (${healthState.data.status})`
                  : healthState.status === 'loading'
                    ? 'checking…'
                    : 'offline'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-[11px] font-semibold tracking-widest text-[#AA8950] uppercase">
              Practice Flow
            </h2>
            <nav aria-label="Footer navigation" className="mt-3.5 flex flex-col gap-2">
              <Link to="/onboarding" className="transition hover:text-[#F4C8D2]">
                Onboarding &amp; Consent
              </Link>
              <Link to="/assessment" className="transition hover:text-[#F4C8D2]">
                Health Intake &amp; Safety Gate
              </Link>
              <Link to="/poses" className="transition hover:text-[#F4C8D2]">
                Yoga Pose Library
              </Link>
              <Link to="/session" className="transition hover:text-[#F4C8D2]">
                Guided Session Player
              </Link>
              <Link to="/dashboard" className="transition hover:text-[#F4C8D2]">
                Progress Dashboard
              </Link>
            </nav>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-[11px] font-semibold tracking-widest text-[#AA8950] uppercase">
              Safety &amp; Privacy Disclosure
            </h2>
            <div className="mt-3.5 rounded-xl border border-[#AA8950]/45 bg-[#192D21] p-4">
              <p className="inline-flex items-center gap-1.5 font-semibold text-[#FAF6EC]">
                <ShieldCheck className="h-4 w-4 text-[#718A5D]" aria-hidden="true" />
                <span>Not a Medical Device</span>
              </p>
              <p className="mt-2 leading-relaxed text-[#C9D2C4]">
                Never push through sharp pain, dizziness, numbness, or breathlessness. Webcam frames
                are processed locally in your browser and never saved or uploaded by default.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-[11px]">
                <Link to="/settings" className="text-[#E9A6B7] underline underline-offset-2">
                  Privacy &amp; Settings
                </Link>
                <Link to="/report" className="text-[#AA8950] underline underline-offset-2">
                  Wellness Report
                </Link>
                <Link to="/design-system" className="text-[#C9D2C4] underline underline-offset-2">
                  Design Codex
                </Link>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[#8F9B8A]">
          AI Yoga Therapy Coach — Non-Diagnostic Wellness Sanctuary Prototype.
        </p>
      </div>
    </footer>
  );
}
