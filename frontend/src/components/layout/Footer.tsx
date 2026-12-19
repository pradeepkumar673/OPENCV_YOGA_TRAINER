import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { useApiHealth } from '../../hooks/useApiHealth';

export function Footer() {
  const { healthState } = useApiHealth();

  return (
    <footer className="border-t border-[#DCE5DE] bg-[#FFFFFF] py-8 text-xs text-[#58605B]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[#315C47] text-white">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                accessibility_new
              </span>
            </span>
            <span className="font-title text-sm font-semibold text-[#202824]">SanaMotion AI</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5DE] bg-[#F7F8F5] px-2.5 py-0.5 text-[11px] font-medium">
            <Activity className="h-3 w-3 text-[#65A47B]" aria-hidden="true" />
            API:{' '}
            {healthState.status === 'success'
              ? `${healthState.data.status}`
              : healthState.status === 'loading'
                ? 'checking…'
                : 'offline'}
          </span>
        </div>

        <p className="text-xs text-[#58605B]">
          Educational Yoga Therapy Support • On-Device Computer Vision • Not a Medical Device
        </p>

        <div className="flex items-center gap-5 text-xs font-medium text-[#58605B]">
          <Link to="/sign-in" className="transition hover:text-[#202824]">
            Sign In
          </Link>
          <Link to="/poses" className="transition hover:text-[#202824]">
            Pose Library
          </Link>
          <Link to="/onboarding" className="transition hover:text-[#202824]">
            Assessment
          </Link>
          <Link to="/settings" className="transition hover:text-[#202824]">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}
