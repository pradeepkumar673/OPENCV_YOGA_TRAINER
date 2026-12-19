import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../lib/utils';

export type BranchPosition = 'left' | 'right' | 'both';
export type BranchVariant = 'canopy' | 'bough' | 'twig' | 'footer-arch';

export interface TreeBranchDividerProps {
  position?: BranchPosition;
  variant?: BranchVariant;
  className?: string;
  /** Controls vertical overlap straddling the boundary between two alternating sections */
  placement?: 'top-boundary' | 'bottom-boundary' | 'inline';
}

function renderBoughSvg(flip: boolean, variant: BranchVariant, uid: string) {
  const leafPalette = {
    deep: '#193823',
    mid: '#2C5C36',
    bright: '#467D49',
    sunlit: '#78A364',
    barkDark: '#231A12',
    barkMid: '#3C2D1F',
    barkLight: '#5A4632',
  };

  return (
    <svg
      viewBox="0 0 760 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        'h-auto w-full select-none',
        flip && '-scale-x-100',
        variant === 'twig' ? 'max-w-[440px] sm:max-w-[540px]' : 'max-w-[580px] lg:max-w-[740px]'
      )}
      style={{
        filter: 'drop-shadow(0 16px 24px rgba(10, 22, 15, 0.34))',
      }}
    >
      <defs>
        <linearGradient id={`bark-${uid}`} x1="0%" y1="0%" x2="100%" y2="20%">
          <stop offset="0%" stopColor={leafPalette.barkDark} />
          <stop offset="55%" stopColor={leafPalette.barkMid} />
          <stop offset="100%" stopColor={leafPalette.barkLight} />
        </linearGradient>
        <linearGradient id={`leafA-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={leafPalette.sunlit} />
          <stop offset="50%" stopColor={leafPalette.bright} />
          <stop offset="100%" stopColor={leafPalette.deep} />
        </linearGradient>
        <linearGradient id={`leafB-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={leafPalette.mid} />
          <stop offset="100%" stopColor={leafPalette.deep} />
        </linearGradient>
      </defs>

      {/* Deep shadow foliage layer */}
      <g opacity="0.92">
        <path
          d="M140 88 C175 56, 228 52, 265 78 C228 104, 176 106, 140 88 Z"
          fill={leafPalette.deep}
        />
        <path
          d="M275 112 C320 84, 376 88, 412 118 C372 142, 316 140, 275 112 Z"
          fill={leafPalette.deep}
        />
        <path
          d="M420 128 C462 104, 514 112, 544 138 C505 158, 456 152, 420 128 Z"
          fill={leafPalette.deep}
        />
        <path
          d="M84 128 C126 106, 182 112, 214 138 C172 160, 120 156, 84 128 Z"
          fill={leafPalette.deep}
        />
        <path
          d="M525 104 C562 82, 608 86, 636 112 C598 130, 554 126, 525 104 Z"
          fill={leafPalette.deep}
        />
      </g>

      {/* Primary gnarled tree branch & organic offshoots */}
      <path
        d="M-12 72 C95 82, 195 108, 310 116 C420 124, 535 114, 650 130 C688 135, 718 144, 742 154 C714 150, 682 144, 646 140 C532 128, 418 138, 304 130 C190 122, 90 100, -12 94 Z"
        fill={`url(#bark-${uid})`}
      />
      <path
        d="M175 104 C228 84, 286 68, 354 58 C394 52, 434 54, 468 62 C432 60, 394 61, 356 68 C294 78, 240 96, 190 112 Z"
        fill={`url(#bark-${uid})`}
      />
      <path
        d="M365 124 C422 144, 480 162, 548 170 C584 174, 614 172, 642 166 C610 178, 578 182, 540 178 C474 170, 414 152, 352 132 Z"
        fill={`url(#bark-${uid})`}
      />
      <path
        d="M90 88 C134 114, 180 136, 236 150 C178 144, 130 124, 80 96 Z"
        fill={`url(#bark-${uid})`}
      />

      {/* Mid-tone & sunlit foliage clusters with subtle sway */}
      <g className="branch-leaf-sway">
        {/* Cluster 1 (near base) */}
        <path
          d="M28 54 C64 26, 118 28, 148 58 C112 80, 62 78, 28 54 Z"
          fill={`url(#leafB-${uid})`}
        />
        <path
          d="M54 96 C94 70, 146 74, 178 104 C136 124, 88 120, 54 96 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M114 48 C154 20, 206 24, 236 52 C196 74, 146 70, 114 48 Z"
          fill={`url(#leafA-${uid})`}
        />

        {/* Cluster 2 (upper fork) */}
        <path
          d="M236 62 C276 34, 330 34, 366 60 C328 86, 274 84, 236 62 Z"
          fill={`url(#leafB-${uid})`}
        />
        <path
          d="M312 42 C354 16, 408 18, 444 46 C404 70, 352 68, 312 42 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M396 50 C436 28, 484 32, 514 58 C476 78, 428 74, 396 50 Z"
          fill={`url(#leafB-${uid})`}
        />

        {/* Cluster 3 (center canopy) */}
        <path
          d="M188 128 C230 104, 286 108, 322 134 C282 158, 228 156, 188 128 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M286 98 C332 74, 388 78, 424 106 C384 130, 328 126, 286 98 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M368 150 C412 128, 466 132, 502 158 C462 180, 408 176, 368 150 Z"
          fill={`url(#leafB-${uid})`}
        />

        {/* Cluster 4 (extended tip) */}
        <path
          d="M466 108 C506 84, 558 86, 594 112 C554 134, 504 132, 466 108 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M532 156 C572 136, 620 140, 650 164 C612 184, 566 180, 532 156 Z"
          fill={`url(#leafA-${uid})`}
        />
        <path
          d="M604 126 C642 106, 686 110, 714 134 C678 152, 636 148, 604 126 Z"
          fill={`url(#leafB-${uid})`}
        />
        <path
          d="M668 144 C698 130, 730 134, 748 152 C720 166, 690 162, 668 144 Z"
          fill={`url(#leafA-${uid})`}
        />
      </g>

      {/* Delicate leaf veins & warm gold sunlight flecks */}
      <g stroke="#B9A16A" strokeOpacity="0.38" strokeWidth="1.1" strokeLinecap="round">
        <path d="M68 96 Q116 92 162 102" />
        <path d="M324 44 Q378 38 430 46" />
        <path d="M298 100 Q354 96 408 104" />
        <path d="M478 110 Q530 106 580 112" />
        <path d="M614 128 Q660 124 702 134" />
      </g>
    </svg>
  );
}

export function TreeBranchDivider({
  position = 'left',
  variant = 'canopy',
  placement = 'bottom-boundary',
  className = '',
}: TreeBranchDividerProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [offsetX, setOffsetX] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
          }
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const progress = Math.max(-1, Math.min(1, (rect.top - vh * 0.5) / vh));
        setOffsetX(Math.round(progress * 18));
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  const placementClass =
    placement === 'top-boundary'
      ? '-top-12 sm:-top-16 md:-top-20'
      : placement === 'bottom-boundary'
        ? '-bottom-12 sm:-bottom-16 md:-bottom-20'
        : 'my-2';

  const shiftLeft = prefersReducedMotion ? 0 : -offsetX;
  const shiftRight = prefersReducedMotion ? 0 : offsetX;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 z-20 overflow-visible select-none transition-opacity duration-700',
        placement === 'inline' && 'relative inset-x-auto',
        placementClass,
        visible ? 'opacity-100' : 'opacity-0',
        className
      )}
    >
      <div className="relative mx-auto flex w-full max-w-[1600px] items-center justify-between">
        {(position === 'left' || position === 'both') && (
          <div
            className={cn(
              'w-[56%] sm:w-[46%] lg:w-[42%] transition-transform duration-150 ease-out will-change-transform',
              variant === 'twig' && 'w-[42%] sm:w-[34%]'
            )}
            style={{ transform: `translate3d(${shiftLeft}px, 0, 0)` }}
          >
            {renderBoughSvg(false, variant, `l-${variant}-${position}`)}
          </div>
        )}

        {position === 'right' && <div className="flex-1" />}

        {(position === 'right' || position === 'both') && (
          <div
            className={cn(
              'ml-auto flex w-[56%] justify-end sm:w-[46%] lg:w-[42%] transition-transform duration-150 ease-out will-change-transform',
              variant === 'twig' && 'w-[42%] sm:w-[34%]'
            )}
            style={{ transform: `translate3d(${shiftRight}px, 0, 0)` }}
          >
            {renderBoughSvg(true, variant, `r-${variant}-${position}`)}
          </div>
        )}
      </div>
    </div>
  );
}
