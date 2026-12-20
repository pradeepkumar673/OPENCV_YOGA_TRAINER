import { ArrowLeft, Languages } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { GeneratedPlan } from '@yoga/shared';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import type { UiLanguage } from '../theme/yogaCopy';

interface SessionPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function SessionPage({ language, onToggleLanguage }: SessionPageProps) {
  const location = useLocation();
  const statePlan =
    location.state && typeof location.state === 'object' && 'generatedPlan' in location.state
      ? ((location.state as { generatedPlan?: GeneratedPlan }).generatedPlan ?? null)
      : null;

  return (
    <div className="bg-traditional-cream flex min-h-screen flex-col text-[#242923]">
      {/* Compact Forest-Green Session Top Bar (no branches overlapping camera) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#B9A16A]/25 bg-[#10271D] px-4 text-[#FAF7EF] lg:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#B9A16A]/35 text-[#FAF7EF] transition hover:bg-[#183629]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <h1 className="font-editorial text-xl font-semibold text-[#FAF7EF]">
            {statePlan?.title || 'Live AI Yoga Session'}
          </h1>
          <span className="hidden items-center gap-1.5 rounded-full border border-[#8A9C79]/50 bg-[#183629] px-2.5 py-0.5 text-[11px] font-medium text-[#DCE7D2] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8A9C79]" aria-hidden="true" />
            AI Tracking Active
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono hidden text-xs font-medium text-[#B9A16A] tabular-nums sm:inline">
            33 LANDMARKS
          </span>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#B9A16A]/35 bg-[#183629] px-3 py-1.5 text-xs font-medium text-[#FAF7EF] transition hover:border-[#B9A16A]"
          >
            <Languages className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
            <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
          </button>
          <Link
            to="/plan"
            className="inline-flex items-center rounded-md border border-[#B9A16A]/35 bg-transparent px-3 py-1.5 text-xs font-medium text-[#FAF7EF] transition hover:bg-[#183629]"
          >
            Planner
          </Link>
        </div>
      </header>

      <main id="main-content" className="w-full flex-1 px-2 py-2 sm:px-3 sm:py-3">
        <CameraPoseStage initialPlan={statePlan} />
      </main>
    </div>
  );
}
