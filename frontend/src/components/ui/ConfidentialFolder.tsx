import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '../../lib/utils';

const SLEEVE = '#10271D';
const PAPER = '#FAF7EF';
const RULE = 'rgba(16, 39, 29, 0.14)';
const STAGE = '#0D1E16';
const BASE_W = 320;
const BASE_H = 400;
const LETTER_W = 282 / BASE_W;
const LETTER_H = 354 / BASE_H;
const LETTER_INSET_X = (BASE_W - 282) / 2 / BASE_W;
const LETTER_INSET_Y = (BASE_H - 354) / 2 / BASE_H;
const TUCK_PCT = (44 / 282) * 100;
const HOVER_PCT = (66 / 282) * 100;
const EXTRACT_PCT = (330 / 282) * 100;

type FolderPhase =
  'tucked' | 'extracting' | 'landing' | 'revealed' | 'unflipping' | 'aligning_side' | 'sliding_in';

function cardTransform(phase: FolderPhase, hovered: boolean): string {
  if (phase === 'tucked') {
    return hovered
      ? `translate3d(${HOVER_PCT}%, 0px, 2px) scale(0.97) rotate(0deg) rotateY(0deg)`
      : `translate3d(${TUCK_PCT}%, 0px, 2px) scale(0.96) rotate(0deg) rotateY(0deg)`;
  }
  if (phase === 'extracting') {
    return `translate3d(${EXTRACT_PCT}%, -2px, 4px) scale(1) rotate(1deg) rotateY(0deg)`;
  }
  if (phase === 'landing') {
    return 'translate3d(0px, -2px, 36px) scale(1.05) rotate(0deg) rotateY(0deg)';
  }
  if (phase === 'revealed') {
    return 'translate3d(0px, -2px, 36px) scale(1.05) rotate(-4deg) rotateY(180deg)';
  }
  if (phase === 'unflipping') {
    return 'translate3d(0px, -2px, 36px) scale(1.05) rotate(0deg) rotateY(0deg)';
  }
  if (phase === 'aligning_side') {
    return `translate3d(${EXTRACT_PCT}%, -2px, 4px) scale(1) rotate(0deg) rotateY(0deg)`;
  }
  if (phase === 'sliding_in') {
    return `translate3d(${TUCK_PCT}%, 0px, 2px) scale(0.96) rotate(0deg) rotateY(0deg)`;
  }
  return `translate3d(${TUCK_PCT}%, 0, 2px)`;
}

function cardTransition(phase: FolderPhase, reduced: boolean): string {
  if (reduced) return 'none';
  if (phase === 'revealed') {
    return 'transform 0.65s cubic-bezier(0.34, 1.35, 0.64, 1), box-shadow 0.65s ease';
  }
  if (phase === 'unflipping') {
    return 'transform 0.52s cubic-bezier(0.34, 1.25, 0.64, 1), box-shadow 0.52s ease';
  }
  if (phase === 'aligning_side') {
    return 'transform 0.35s cubic-bezier(0.2, 0.85, 0.35, 1.15)';
  }
  if (phase === 'extracting') {
    return 'transform 0.42s cubic-bezier(0.2, 0.85, 0.35, 1.15)';
  }
  if (phase === 'landing') {
    return 'transform 0.38s cubic-bezier(0.2, 0.9, 0.35, 1.1)';
  }
  if (phase === 'sliding_in') {
    return 'transform 0.42s cubic-bezier(0.2, 0.85, 0.35, 1.15)';
  }
  return 'transform 0.35s cubic-bezier(0.34, 1.3, 0.64, 1)';
}

export interface ConfidentialFolderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  subtitle?: string;
  badge?: string;
  cover?: ReactNode;
  letterFront?: ReactNode;
  letterBack?: ReactNode;
  stage?: boolean;
  width?: number;
  height?: number;
  letterZIndex?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  paper?: string;
}

export const ConfidentialFolder = forwardRef<HTMLDivElement, ConfidentialFolderProps>(
  (
    {
      title = 'Archive Entry',
      subtitle = '',
      badge = '',
      cover,
      letterFront,
      letterBack,
      stage = false,
      width = BASE_W,
      height = BASE_H,
      letterZIndex = 999,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      paper = PAPER,
      className,
      ...props
    },
    ref
  ) => {
    const [phase, setPhase] = useState<FolderPhase>(defaultOpen ? 'revealed' : 'tucked');
    const [prevControlledOpen, setPrevControlledOpen] = useState<boolean | undefined>(
      controlledOpen
    );
    const [hovered, setHovered] = useState(false);
    const [mouse, setMouse] = useState({ x: 0, y: 0 });
    const [canHover, setCanHover] = useState(false);
    const [reduced, setReduced] = useState(false);

    if (controlledOpen !== undefined && controlledOpen !== prevControlledOpen) {
      setPrevControlledOpen(controlledOpen);
      if (controlledOpen && phase === 'tucked') {
        setPhase(reduced ? 'revealed' : 'extracting');
      } else if (!controlledOpen && phase === 'revealed') {
        setPhase(reduced ? 'tucked' : 'unflipping');
      }
    }

    const wrapRef = useRef<HTMLDivElement | null>(null);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
      if (typeof window.matchMedia !== 'function') return;
      const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
      const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const sync = () => {
        setCanHover(hoverMq.matches);
        setReduced(motionMq.matches);
      };
      sync();
      hoverMq.addEventListener('change', sync);
      motionMq.addEventListener('change', sync);
      return () => {
        hoverMq.removeEventListener('change', sync);
        motionMq.removeEventListener('change', sync);
      };
    }, []);

    useEffect(() => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (reduced) return;
      const wait =
        phase === 'extracting'
          ? 380
          : phase === 'landing'
            ? 320
            : phase === 'unflipping'
              ? 500
              : phase === 'aligning_side'
                ? 320
                : phase === 'sliding_in'
                  ? 420
                  : 0;
      if (!wait) return;
      const next: FolderPhase =
        phase === 'extracting'
          ? 'landing'
          : phase === 'landing'
            ? 'revealed'
            : phase === 'unflipping'
              ? 'aligning_side'
              : phase === 'aligning_side'
                ? 'sliding_in'
                : 'tucked';
      timerRef.current = window.setTimeout(() => setPhase(next), wait);
      return () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
      };
    }, [phase, reduced]);

    const busy = phase !== 'tucked' && phase !== 'revealed';

    const onToggle = (e: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => {
      e.stopPropagation();
      if (busy) return;
      if (phase === 'tucked') {
        setPhase(reduced ? 'revealed' : 'extracting');
        onOpenChange?.(true);
      } else if (phase === 'revealed') {
        setPhase(reduced ? 'tucked' : 'unflipping');
        onOpenChange?.(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onToggle(e);
      }
    };

    const onMove = (e: MouseEvent<HTMLDivElement>) => {
      if (!wrapRef.current || !canHover || reduced) return;
      const rect = wrapRef.current.getBoundingClientRect();
      setMouse({
        x: (e.clientX - rect.left) / rect.width - 0.5,
        y: (e.clientY - rect.top) / rect.height - 0.5,
      });
    };

    const inFront =
      phase === 'landing' ||
      phase === 'revealed' ||
      phase === 'unflipping' ||
      phase === 'aligning_side';

    const tiltX = canHover && hovered && !reduced ? -mouse.y * 12 : 0;
    const tiltY = canHover && hovered && !reduced ? mouse.x * 12 : 0;
    const lift = canHover && hovered && phase === 'tucked' && !reduced;
    const sx = width / BASE_W;
    const cut = `radial-gradient(circle ${18 * sx}px at 100% 50%, transparent ${16.5 * sx}px, #000 ${17.5 * sx}px)`;

    return (
      <div
        ref={ref}
        className={cn(
          'relative flex flex-col items-center justify-center font-sans font-synthesis-none antialiased',
          stage && 'h-full min-h-[560px] w-full px-8 py-16',
          className
        )}
        style={stage ? { background: STAGE } : undefined}
        {...props}
      >
        <div
          ref={wrapRef}
          className="relative max-w-full cursor-pointer overflow-visible touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B9A16A]"
          style={{
            width,
            aspectRatio: `${width} / ${height}`,
            perspective: '2000px',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(${lift ? -4 : 0}px)`,
            zIndex: inFront ? letterZIndex : undefined,
            transition: reduced ? 'none' : 'transform 150ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
          onClick={onToggle}
          onKeyDown={onKeyDown}
          onMouseMove={onMove}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => {
            setHovered(false);
            setMouse({ x: 0, y: 0 });
          }}
          role="button"
          tabIndex={0}
          aria-expanded={phase === 'revealed'}
          aria-label={`${title} dossier. ${phase === 'revealed' ? 'Close' : 'Open'} details.`}
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-[22px]"
            style={{
              background: SLEEVE,
              boxShadow: inFront
                ? '0 0 0 1px rgb(185 161 106 / 0.2), 0 28px 56px -16px rgb(0 0 0 / 0.5)'
                : hovered
                  ? '0 0 0 1px rgb(185 161 106 / 0.25), 0 22px 44px -14px rgb(0 0 0 / 0.42)'
                  : '0 0 0 1px rgb(185 161 106 / 0.16), 0 16px 32px -12px rgb(0 0 0 / 0.35)',
              transform: 'translate3d(0, 0, 0px)',
              zIndex: 1,
              transition: reduced ? 'none' : 'box-shadow 150ms ease-out',
            }}
          />

          <div
            className="absolute rounded-[18px]"
            style={{
              width: `${LETTER_W * 100}%`,
              height: `${LETTER_H * 100}%`,
              left: `${LETTER_INSET_X * 100}%`,
              top: `${LETTER_INSET_Y * 100}%`,
              transform: cardTransform(phase, hovered && canHover),
              transformStyle: 'preserve-3d',
              zIndex: inFront ? letterZIndex : 3,
              transition: cardTransition(phase, reduced),
              boxShadow: inFront
                ? '0 0 0 1px rgb(16 39 29 / 0.12), 0 24px 48px -12px rgb(0 0 0 / 0.35)'
                : '0 0 0 1px rgb(16 39 29 / 0.08), 0 2px 6px rgb(0 0 0 / 0.08)',
              background: paper,
            }}
          >
            <div
              className="absolute inset-0 overflow-hidden rounded-[18px]"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(0deg) translateZ(1px)',
                background: paper,
              }}
            >
              {letterFront ?? (
                <div className="flex h-full flex-col py-5 pr-3 pl-5 font-mono text-[10px] leading-[1.55] text-[#242923]/80">
                  <p className="tracking-[0.14em] text-[#10271D] uppercase">Therapy Dossier</p>
                  <div className="mt-4 h-px" style={{ background: RULE }} />
                  <p className="mt-4 font-semibold text-[#10271D]">{title}</p>
                  {subtitle && <p className="mt-1">{subtitle}</p>}
                  {badge && <p className="mt-auto tracking-[0.12em] uppercase">{badge}</p>}
                </div>
              )}
            </div>

            <div
              className="absolute inset-0 overflow-hidden rounded-[18px]"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg) translateZ(1px)',
                background: paper,
              }}
            >
              {letterBack}
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]"
            style={{
              background: SLEEVE,
              transform: 'translate3d(0, 0, 8px)',
              zIndex: 10,
              boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.06)',
              WebkitMaskImage: cut,
              maskImage: cut,
            }}
          >
            {cover}
          </div>
        </div>
      </div>
    );
  }
);

ConfidentialFolder.displayName = 'ConfidentialFolder';

export default ConfidentialFolder;
