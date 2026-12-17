import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FastForward, Sparkles } from 'lucide-react';
import sanctuaryLotusUrl from '../../assets/sanctuary/sanctuary-lotus-emblem.svg';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { SANCTUARY_INTRO_CONFIG, segmentTamilGraphemes } from '../../theme/yogaCopy';
import { SanctuaryIntroContext } from './sanctuaryIntroContext';

function shouldShowInitialIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.MODE === 'test') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '1') return true;
    if (window.location.pathname !== '/') return false;
    return window.sessionStorage.getItem(SANCTUARY_INTRO_CONFIG.sessionStorageKey) !== '1';
  } catch {
    return false;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function mixRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

export function SanctuaryIntroProvider({
  children,
  initialOpen,
}: {
  children: ReactNode;
  initialOpen?: boolean;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState<boolean>(() =>
    initialOpen !== undefined ? initialOpen : shouldShowInitialIntro()
  );
  const [progress, setProgress] = useState<number>(reducedMotion ? 1 : 0);
  const [runId, setRunId] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);

  const dismissIntro = useCallback(() => {
    setIsOpen(false);
    try {
      window.sessionStorage.setItem(SANCTUARY_INTRO_CONFIG.sessionStorageKey, '1');
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, []);

  const replayIntro = useCallback(() => {
    setProgress(reducedMotion ? 1 : 0);
    setRunId((n) => n + 1);
    setIsOpen(true);
  }, [reducedMotion]);

  useEffect(() => {
    if (!isOpen) return undefined;
    skipBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, dismissIntro]);

  useEffect(() => {
    if (!isOpen || reducedMotion) return undefined;

    const startedAt = performance.now();
    const duration = SANCTUARY_INTRO_CONFIG.durationMs;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const p = Math.max(0, Math.min(1, elapsed / duration));
      setProgress(p);

      const canvas = canvasRef.current;
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = canvas?.getContext?.('2d') ?? null;
      } catch {
        ctx = null;
      }
      if (canvas && ctx) {
        const w = (canvas.width = window.innerWidth || 1280);
        const h = (canvas.height = window.innerHeight || 720);
        const { act1Vermilion, act2Emerald, act3ForestNight, act3Blossom } =
          SANCTUARY_INTRO_CONFIG.palette;

        const skyColor =
          p < 0.35
            ? mixRgb(act1Vermilion, act2Emerald, p / 0.35)
            : mixRgb(act2Emerald, act3ForestNight, (p - 0.35) / 0.65);

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `rgb(${skyColor.join(',')})`);
        grad.addColorStop(0.62, `rgb(${act3ForestNight.join(',')})`);
        grad.addColorStop(1, `rgba(${act3Blossom.join(',')}, 0.22)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Breath halo expanding gently at horizon
        const haloR = Math.min(w, h) * (0.18 + 0.12 * Math.sin(p * Math.PI * 2));
        const halo = ctx.createRadialGradient(w / 2, h * 0.48, 8, w / 2, h * 0.48, haloR);
        halo.addColorStop(0, 'rgba(250, 246, 236, 0.36)');
        halo.addColorStop(0.6, 'rgba(233, 166, 183, 0.18)');
        halo.addColorStop(1, 'rgba(20, 35, 27, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.48, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        dismissIntro();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, reducedMotion, runId, dismissIntro]);

  const effectiveProgress = reducedMotion ? 1 : progress;
  const actNumber =
    effectiveProgress < 0.3 ? 1 : effectiveProgress < 0.6 ? 2 : effectiveProgress < 0.82 ? 3 : 4;
  const showFinale = reducedMotion || effectiveProgress >= 0.78;

  const tamilGraphemes = useMemo(
    () => segmentTamilGraphemes(SANCTUARY_INTRO_CONFIG.text.tamilStream),
    []
  );

  const contextValue = useMemo(
    () => ({ isOpen, replayIntro, dismissIntro }),
    [isOpen, replayIntro, dismissIntro]
  );

  return (
    <SanctuaryIntroContext.Provider value={contextValue}>
      {children}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sanctuary loading and welcome experience"
          data-testid="sanctuary-intro"
          data-act={actNumber}
          data-reduced-motion={String(reducedMotion)}
          className={`fixed inset-0 z-[200] flex items-center justify-center overflow-hidden select-none ${
            showFinale ? 'bg-[#FAF6EC] text-[#14231B]' : 'bg-[#14231B] text-[#FAF6EC]'
          } transition-colors duration-500`}
        >
          {!showFinale && (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
          )}

          {/* Left vertical Tamil wellness stream */}
          {!showFinale && (
            <div
              aria-hidden="true"
              className="font-tamil pointer-events-none absolute top-14 left-5 hidden flex-col gap-1.5 text-sm font-semibold text-[#F4C8D2]/70 sm:flex"
            >
              {tamilGraphemes.slice(0, 14).map((glyph, idx) => (
                <span key={idx}>{glyph}</span>
              ))}
            </div>
          )}

          {/* Right vertical English breath stream */}
          {!showFinale && (
            <div
              aria-hidden="true"
              className="font-display pointer-events-none absolute top-14 right-5 hidden flex-col items-end gap-2 text-xs font-bold tracking-[0.25em] text-[#AA8950]/75 sm:flex"
            >
              {SANCTUARY_INTRO_CONFIG.text.englishStream.split(' ').map((word) => (
                <span key={word}>{word}</span>
              ))}
            </div>
          )}

          {/* Centerpiece */}
          <div className="relative z-10 flex max-w-lg flex-col items-center px-6 text-center">
            <img
              src={sanctuaryLotusUrl}
              alt="Sanctuary lotus crest"
              className="h-24 w-24 sm:h-32 sm:w-32"
            />

            {showFinale ? (
              <div data-testid="intro-finale" className="mt-5 space-y-2">
                <p className="font-display text-2xl font-black tracking-[0.24em] text-[#14231B] sm:text-4xl">
                  {SANCTUARY_INTRO_CONFIG.text.finaleEnglish}
                </p>
                <p className="font-tamil text-lg font-bold text-[#A94C36] sm:text-2xl">
                  {SANCTUARY_INTRO_CONFIG.text.finaleTamil}
                </p>
                <p className="text-xs text-[#5A5244]">
                  {SANCTUARY_INTRO_CONFIG.text.welcomeEn} • {SANCTUARY_INTRO_CONFIG.text.welcomeTa}
                </p>
                <div className="pt-3">
                  <button
                    ref={skipBtnRef}
                    type="button"
                    onClick={dismissIntro}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-[#211F1B] bg-[#203B2B] px-5 py-2.5 text-sm font-bold text-[#FAF6EC] shadow-[4px_4px_0_#AA8950] transition hover:bg-[#294C36]"
                  >
                    <Sparkles className="h-4 w-4 text-[#E9A6B7]" aria-hidden="true" />
                    <span>Enter Yoga Sanctuary</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 w-full max-w-xs space-y-3">
                <p className="font-display text-xs font-bold tracking-[0.26em] text-[#E9A6B7] uppercase">
                  {SANCTUARY_INTRO_CONFIG.text.loadingPrefix}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#14231B]/60 ring-1 ring-[#AA8950]/45">
                  <div
                    className="h-full origin-left bg-gradient-to-r from-[#AA8950] to-[#E9A6B7]"
                    style={{ width: `${Math.round(effectiveProgress * 100)}%` }}
                  />
                </div>
                <p className="font-anime-script text-base text-[#FAF6EC]">
                  {SANCTUARY_INTRO_CONFIG.text.welcomeEn}
                </p>
              </div>
            )}
          </div>

          {!showFinale && (
            <button
              ref={skipBtnRef}
              type="button"
              onClick={dismissIntro}
              aria-label="Skip Sanctuary intro"
              className="fixed right-5 bottom-5 z-20 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#AA8950]/80 bg-[#14231B]/90 px-4 py-2 text-xs font-bold text-[#FAF6EC] shadow-lg transition hover:border-[#E9A6B7] hover:bg-[#203B2B]"
            >
              <span>Skip Intro</span>
              <FastForward className="h-3.5 w-3.5 text-[#E9A6B7]" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </SanctuaryIntroContext.Provider>
  );
}
