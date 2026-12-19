import { Link } from 'react-router-dom';
import { Activity, ShieldCheck } from 'lucide-react';
import { useApiHealth } from '../../hooks/useApiHealth';
import { TreeBranchDivider } from '../editorial/TreeBranchDivider';

export function Footer() {
  const { healthState } = useApiHealth();

  return (
    <footer className="bg-traditional-forest relative overflow-x-clip border-t border-[#B9A16A]/25 pt-28 pb-14 text-xs text-[#FAF7EF]/75 sm:pt-32">
      <TreeBranchDivider position="both" variant="footer-arch" placement="top-boundary" />

      <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-[#B9A16A]/20 pb-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B9A16A] uppercase">
              AI Yoga Therapy Sanctuary
            </p>
            <h2 className="font-editorial text-4xl font-semibold tracking-wider text-[#FAF7EF] uppercase sm:text-5xl">
              SANAMOTION
            </h2>
            <p className="max-w-md text-xs leading-relaxed text-[#FAF7EF]/75">
              Calm, condition-aware yoga therapy combining deterministic safety screening, on-device
              33-landmark posture guidance, and bilingual English &amp; Tamil coaching.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B9A16A]/35 bg-[#183629] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7EF]">
              <Activity className="h-3.5 w-3.5 text-[#8A9C79]" aria-hidden="true" />
              <span>
                API:{' '}
                {healthState.status === 'success'
                  ? `${healthState.data.status}`
                  : healthState.status === 'loading'
                    ? 'checking…'
                    : 'offline'}
              </span>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B9A16A] uppercase">
              Practice Flow
            </p>
            <nav aria-label="Footer navigation" className="flex flex-col gap-2.5">
              <Link to="/sign-in" className="transition hover:text-[#B9A16A]">
                Sign In / Account
              </Link>
              <Link to="/onboarding" className="transition hover:text-[#B9A16A]">
                Onboarding &amp; Consent
              </Link>
              <Link to="/poses" className="transition hover:text-[#B9A16A]">
                Yoga Pose Library
              </Link>
              <Link to="/session" className="transition hover:text-[#B9A16A]">
                Live AI Yoga Session
              </Link>
              <Link to="/dashboard" className="transition hover:text-[#B9A16A]">
                Wellness Dashboard
              </Link>
            </nav>
          </div>

          <div className="space-y-3 lg:col-span-4">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#B9A16A] uppercase">
              Safety &amp; Privacy Notice
            </p>
            <div className="rounded-xl border border-[#B9A16A]/25 bg-[#183629]/80 p-4">
              <p className="inline-flex items-center gap-1.5 font-semibold text-[#FAF7EF]">
                <ShieldCheck className="h-4 w-4 text-[#8A9C79]" aria-hidden="true" />
                <span>Educational Wellness Support • Not a Medical Device</span>
              </p>
              <p className="mt-2 leading-relaxed text-[#FAF7EF]/75">
                Webcam frames execute locally inside your browser and are never uploaded or saved.
                Stop immediately if you feel sharp pain, dizziness, or numbness.
              </p>
              <div className="mt-3 flex gap-4 text-[11px] font-medium text-[#B9A16A]">
                <Link to="/settings" className="hover:underline">
                  Privacy &amp; Settings
                </Link>
                <Link to="/report" className="hover:underline">
                  Wellness Report
                </Link>
                <Link to="/design-system" className="hover:underline">
                  Design System
                </Link>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] tracking-wider text-[#FAF7EF]/55 uppercase">
          SanaMotion AI • Natural Posture &amp; Breath Sanctuary • On-Device Computer Vision
        </p>
      </div>
    </footer>
  );
}
