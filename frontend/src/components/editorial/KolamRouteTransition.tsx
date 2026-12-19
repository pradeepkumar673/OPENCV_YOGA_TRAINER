import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Traditional Tamil Kolam / Lotus-Mandala route transition overlay.
 * Briefly blooms across screen changes (~520ms), stays pointer-events-none,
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
    }, 560);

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
      className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-[#10271D]/88 backdrop-blur-[2px] select-none"
      style={{
        animation: 'kolamVeilFade 540ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }}
    >
      <svg
        viewBox="0 0 240 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-48 w-48 sm:h-60 sm:w-60"
        style={{
          animation: 'kolamBloom 540ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        {/* Outer Kolam pulli dots */}
        <g fill="#FAF7EF" fillOpacity="0.85">
          <circle cx="120" cy="18" r="3" />
          <circle cx="120" cy="222" r="3" />
          <circle cx="18" cy="120" r="3" />
          <circle cx="222" cy="120" r="3" />
          <circle cx="48" cy="48" r="2.5" />
          <circle cx="192" cy="48" r="2.5" />
          <circle cx="48" cy="192" r="2.5" />
          <circle cx="192" cy="192" r="2.5" />
        </g>

        {/* Interlaced sacred kolam diamonds & rings */}
        <g stroke="#B9A16A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="120" cy="120" r="88" strokeOpacity="0.55" strokeDasharray="4 6" />
          <circle cx="120" cy="120" r="56" strokeOpacity="0.8" />
          <path d="M120 26 L214 120 L120 214 L26 120 Z" strokeOpacity="0.85" />
          <path d="M54 54 L186 54 L186 186 L54 186 Z" strokeOpacity="0.65" />
        </g>

        {/* 8-petal lotus kolam center */}
        <g stroke="#FAF7EF" strokeWidth="1.5" strokeOpacity="0.9">
          <path d="M120 52 C134 80 134 98 120 120 C106 98 106 80 120 52 Z" />
          <path d="M120 188 C134 160 134 142 120 120 C106 142 106 160 120 188 Z" />
          <path d="M52 120 C80 106 98 106 120 120 C98 134 80 134 52 120 Z" />
          <path d="M188 120 C160 106 142 106 120 120 C142 134 160 134 188 120 Z" />
          <path d="M72 72 C98 84 108 98 120 120 C98 108 84 98 72 72 Z" stroke="#B9A16A" />
          <path d="M168 72 C142 84 132 98 120 120 C142 108 156 98 168 72 Z" stroke="#B9A16A" />
          <path d="M72 168 C98 156 108 142 120 120 C98 132 84 142 72 168 Z" stroke="#B9A16A" />
          <path d="M168 168 C142 156 132 142 120 120 C142 132 156 142 168 168 Z" stroke="#B9A16A" />
        </g>

        <circle cx="120" cy="120" r="8" fill="#B9A16A" />
      </svg>
    </div>
  );
}
