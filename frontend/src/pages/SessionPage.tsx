import { Camera } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { Badge, Button } from '../components/ui';
import type { UiLanguage } from '../theme/yogaCopy';

interface SessionPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function SessionPage({ language, onToggleLanguage }: SessionPageProps) {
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
                <Badge variant="gold">Local Browser Vision</Badge>
                <Badge variant="blossom">33 MediaPipe Landmarks</Badge>
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Guided Yoga Session & Posture Sanctuary
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                நேரடி கேமரா வழிகாட்டுதல் மற்றும் தோரணை நிலைச் சோதனை
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Local MediaPipe Pose Landmarker tracking with mirrored canvas overlay, framing
                readiness indicators, and instant camera stop controls. Angle scoring activates in
                Step 07.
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
          <CameraPoseStage />
        </div>
      </section>
    </PageShell>
  );
}
