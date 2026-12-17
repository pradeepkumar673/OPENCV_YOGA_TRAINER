import { Camera } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { GeneratedPlan } from '@yoga/shared';
import { PageShell } from '../components/layout/PageShell';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { Badge, Button } from '../components/ui';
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
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">Guided Live Coaching</Badge>
                <Badge variant="blossom">EN / தமிழ் Voice & Captions</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Guided Yoga Session & Posture Sanctuary
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                நேரடி கேமரா வழிகாட்டுதல் மற்றும் தமிழ் / ஆங்கில குரல் பயிற்சி
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Follow step-by-step postures with valid-hold countdowns, calmer variant switching,
                and single-cue Tamil/English spoken coaching backed by accessible text captions.
              </p>
            </div>

            <Link to="/plan">
              <Button variant="outline" surface="dark" size="md">
                Open Session Planner
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CameraPoseStage initialPlan={statePlan} />
        </div>
      </section>
    </PageShell>
  );
}
