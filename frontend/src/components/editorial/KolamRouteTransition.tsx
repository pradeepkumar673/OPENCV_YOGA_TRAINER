import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Full-screen hand-drawn crayon/chalk Tamil Kolam route transition overlay.
 * Stays visible for ~1.15s across screen changes, remains pointer-events-none,
 * and respects prefers-reduced-motion and automated test environments.
 */
export function KolamRouteTransition() {
  const { pathname } = useLocation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const prevPathRef = useRef<string | null>(null);
  const [transitionKey, setTransitionKey] = useState<number | null>(null);

  useEffect(() => {
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return undefined;
    }
    if (prevPathRef.current === pathname) {
      return undefined;
    }
    prevPathRef.current = pathname;

    const isTestOrAutomation =
      import.meta.env.MODE === 'test' ||
      (typeof navigator !== 'undefined' && navigator.webdriver === true);
    if (prefersReducedMotion || isTestOrAutomation) {
      return undefined;
    }

    const key = Date.now();
    const raf = window.requestAnimationFrame(() => {
      setTransitionKey(key);
    });
    const timer = window.setTimeout(() => {
      setTransitionKey((current) => (current === key ? null : current));
    }, 1220);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname, prefersReducedMotion]);

  if (transitionKey === null) {
    return null;
  }

  return (
    <div
      key={transitionKey}
      aria-hidden="true"
      data-testid="kolam-route-transition"
      className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#10271D]/92 backdrop-blur-[3px] select-none"
      style={{
        animation: 'kolamVeilFade 1200ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }}
    >
      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[108vmin] w-[108vmin] max-w-none"
        style={{
          animation: 'kolamBloom 1200ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        <defs>
          {/* Hand-drawn crayon / rice-flour chalk displacement filter */}
          <filter id="kolam-crayon" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.065"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="4.2"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        <g filter="url(#kolam-crayon)" strokeLinecap="round" strokeLinejoin="round">
          {/* Full-screen outer chalk Kolam ring & cardinal pulli loops */}
          <circle
            cx="300"
            cy="300"
            r="272"
            stroke="#B9A16A"
            strokeWidth="3.5"
            strokeOpacity="0.6"
            strokeDasharray="10 12"
          />
          <circle
            cx="300"
            cy="300"
            r="236"
            stroke="#FAF7EF"
            strokeWidth="4.2"
            strokeOpacity="0.72"
            strokeDasharray="18 8"
          />
          <circle cx="300" cy="300" r="175" stroke="#B9A16A" strokeWidth="4" strokeOpacity="0.82" />
          <circle
            cx="300"
            cy="300"
            r="112"
            stroke="#FAF7EF"
            strokeWidth="3.6"
            strokeOpacity="0.8"
          />

          {/* Interlaced sacred Kolam squares & sweeping sikku loops */}
          <path
            d="M300 28 L572 300 L300 572 L28 300 Z"
            stroke="#FAF7EF"
            strokeWidth="4.5"
            strokeOpacity="0.84"
          />
          <path
            d="M108 108 L492 108 L492 492 L108 492 Z"
            stroke="#B9A16A"
            strokeWidth="3.8"
            strokeOpacity="0.78"
          />
          <path
            d="M300 52 C390 140 460 210 548 300 C460 390 390 460 300 548 C210 460 140 390 52 300 C140 210 210 140 300 52 Z"
            stroke="#C96D61"
            strokeWidth="3.4"
            strokeOpacity="0.75"
          />

          {/* 8-petal chalk-drawn lotus Kolam heart */}
          <g stroke="#FAF7EF" strokeWidth="4.2" strokeOpacity="0.92">
            <path d="M300 105 C338 180 338 238 300 300 C262 238 262 180 300 105 Z" />
            <path d="M300 495 C338 420 338 362 300 300 C262 362 262 420 300 495 Z" />
            <path d="M105 300 C180 262 238 262 300 300 C238 338 180 338 105 300 Z" />
            <path d="M495 300 C420 262 362 262 300 300 C362 338 420 338 495 300 Z" />
            <path
              d="M162 162 C230 198 264 238 300 300 C238 264 198 230 162 162 Z"
              stroke="#B9A16A"
            />
            <path
              d="M438 162 C370 198 336 238 300 300 C362 264 402 230 438 162 Z"
              stroke="#B9A16A"
            />
            <path
              d="M162 438 C230 402 264 362 300 300 C238 336 198 370 162 438 Z"
              stroke="#B9A16A"
            />
            <path
              d="M438 438 C370 402 336 362 300 300 C362 336 402 370 438 438 Z"
              stroke="#B9A16A"
            />
          </g>

          {/* Traditional Kolam pulli (rice-flour & terracotta chalk dots) */}
          <g fill="#FAF7EF" fillOpacity="0.9">
            <circle cx="300" cy="48" r="6" />
            <circle cx="300" cy="552" r="6" />
            <circle cx="48" cy="300" r="6" />
            <circle cx="552" cy="300" r="6" />
            <circle cx="122" cy="122" r="5.5" />
            <circle cx="478" cy="122" r="5.5" />
            <circle cx="122" cy="478" r="5.5" />
            <circle cx="478" cy="478" r="5.5" />
            <circle cx="300" cy="195" r="4.5" fill="#C96D61" />
            <circle cx="300" cy="405" r="4.5" fill="#C96D61" />
            <circle cx="195" cy="300" r="4.5" fill="#C96D61" />
            <circle cx="405" cy="300" r="4.5" fill="#C96D61" />
          </g>

          <circle cx="300" cy="300" r="16" fill="#B9A16A" />
        </g>
      </svg>
    </div>
  );
}
