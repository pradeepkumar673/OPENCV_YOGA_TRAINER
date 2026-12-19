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

function BranchArtwork({ side, variant }: { side: 'left' | 'right'; variant: BranchVariant }) {
  // Alternate between our two distinct botanical branch illustrations so left, right,
  // canopy, bough, and twig boundaries never look repetitive.
  const useOakLeft =
    variant === 'canopy' || variant === 'footer-arch' || (variant === 'bough' && side === 'left');

  const src = useOakLeft ? '/images/tree-branch-left.png' : '/images/tree-branch-right.png';
  const shouldMirror = (useOakLeft && side === 'right') || (!useOakLeft && side === 'left');

  const sizeClass =
    variant === 'twig'
      ? 'w-[280px] sm:w-[340px] lg:w-[400px]'
      : variant === 'footer-arch'
        ? 'w-[340px] sm:w-[440px] lg:w-[540px]'
        : variant === 'canopy'
          ? 'w-[360px] sm:w-[460px] lg:w-[560px]'
          : 'w-[320px] sm:w-[420px] lg:w-[500px]';

  return (
    <div className={cn('origin-center', shouldMirror && '-scale-x-100')}>
      <img
        src={src}
        alt=""
        decoding="async"
        draggable={false}
        className={cn('branch-leaf-sway h-auto w-full select-none object-contain', sizeClass)}
        style={{
          filter: 'drop-shadow(0 18px 26px rgba(8, 20, 14, 0.38))',
        }}
      />
    </div>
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

  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion) {
      return undefined;
    }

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
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  const placementClass =
    placement === 'top-boundary'
      ? 'top-0 -translate-y-1/2'
      : placement === 'bottom-boundary'
        ? 'bottom-0 translate-y-1/2'
        : 'my-2';

  const shiftLeft = prefersReducedMotion ? 0 : -offsetX;
  const shiftRight = prefersReducedMotion ? 0 : offsetX;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 z-10 overflow-visible select-none opacity-100 transition-opacity duration-500',
        placement === 'inline' && 'relative inset-x-auto translate-y-0',
        placementClass,
        className
      )}
    >
      <div className="relative h-0 w-full">
        {(position === 'left' || position === 'both') && (
          <div
            className="absolute -left-6 top-1/2 -translate-y-1/2 transition-transform duration-150 ease-out will-change-transform sm:-left-8"
            style={{ transform: `translate3d(${shiftLeft}px, -50%, 0)` }}
          >
            <BranchArtwork side="left" variant={variant} />
          </div>
        )}

        {(position === 'right' || position === 'both') && (
          <div
            className="absolute -right-6 top-1/2 -translate-y-1/2 transition-transform duration-150 ease-out will-change-transform sm:-right-8"
            style={{ transform: `translate3d(${shiftRight}px, -50%, 0)` }}
          >
            <BranchArtwork side="right" variant={variant} />
          </div>
        )}
      </div>
    </div>
  );
}
