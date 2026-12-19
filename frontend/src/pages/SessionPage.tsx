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
    <div className="flex min-h-screen flex-col bg-[#F7F8F5] text-[#202824]">
      {/* Compact Session Top Bar (LiveAISession.html) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#DCE5DE] bg-[#FFFFFF] px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE5DE] text-[#202824] transition hover:bg-[#EFEFEB]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <h1 className="font-title text-base font-semibold text-[#202824]">
            {statePlan?.title || 'Live AI Yoga Session'}
          </h1>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#E3F0E7] px-2.5 py-0.5 text-xs font-medium text-[#234730] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#65A47B]" aria-hidden="true" />
            AI Tracking Active
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono hidden text-xs font-medium text-[#58605B] tabular-nums sm:inline">
            33 LANDMARKS
          </span>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
          >
            <Languages className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
            <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
          </button>
          <Link
            to="/plan"
            className="inline-flex items-center rounded-lg border border-[#DCE5DE] bg-[#F7F8F5] px-3 py-1.5 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
          >
            Planner
          </Link>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
        <CameraPoseStage initialPlan={statePlan} />
      </main>
    </div>
  );
}
