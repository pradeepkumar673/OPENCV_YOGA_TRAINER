import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Full-screen vibrant, realistic hand-sprinkled Tamil Kolam / Rangoli route transition.
 * Combines rice-flour chalk white, turmeric marigold, kumkum vermilion, emerald, and gold
 * with SVG powder-grain displacement and soft floor shadow for >= 1.2s per screen change.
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
    }, 1260);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [pathname, prefersReducedMotion]);

  if (transitionKey === null) {
    return null;
  }

  const outerPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const innerPetals = Array.from({ length: 12 }, (_, i) => i * 30);
  const sparkleDots = Array.from({ length: 24 }, (_, i) => {
    const rad = (i * 15 * Math.PI) / 180;
    const r = i % 2 === 0 ? 284 : 254;
    return {
      cx: 300 + Math.cos(rad) * r,
      cy: 300 + Math.sin(rad) * r,
      r: i % 3 === 0 ? 4.2 : 2.8,
      color: i % 3 === 0 ? '#FBBF24' : i % 3 === 1 ? '#FFFDF7' : '#FB7185',
    };
  });

  return (
    <div
      key={transitionKey}
      aria-hidden="true"
      data-testid="kolam-route-transition"
      className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#0D2017]/94 backdrop-blur-[3px] select-none"
      style={{
        animation: 'kolamVeilFade 1250ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }}
    >
      {/* Subtle warm ceremonial floor glow behind the Rangoli Kolam */}
      <div
        className="absolute h-[85vmin] w-[85vmin] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(225,29,72,0.12) 38%, rgba(16,185,129,0.08) 62%, transparent 78%)',
        }}
      />

      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-[108vmin] w-[108vmin] max-w-none"
        style={{
          animation: 'kolamBloom 1250ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        <defs>
          {/* Realistic rice-flour / rangoli powder grain + soft floor shadow */}
          <filter id="kolam-powder" x="-12%" y="-12%" width="124%" height="124%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.14"
              numOctaves="3"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3.6"
              xChannelSelector="R"
              yChannelSelector="G"
              result="textured"
            />
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="2.5"
              floodColor="#050D09"
              floodOpacity="0.65"
            />
          </filter>

          <radialGradient id="rangoli-marigold" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>

          <radialGradient id="rangoli-kumkum" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#9F1239" />
          </radialGradient>

          <radialGradient id="rangoli-emerald" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="60%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </radialGradient>
        </defs>

        <g filter="url(#kolam-powder)" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer 16-petal vibrant Rangoli scalloped crown */}
          {outerPetals.map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg} 300 300)`}>
              <path
                d="M300 22 C328 54 334 92 300 124 C266 92 272 54 300 22 Z"
                fill={idx % 2 === 0 ? 'url(#rangoli-marigold)' : 'url(#rangoli-kumkum)'}
                fillOpacity="0.82"
                stroke="#FFFDF7"
                strokeWidth="3.2"
              />
              <circle cx="300" cy="64" r="5" fill="#FFFDF7" />
            </g>
          ))}

          {/* Rice-flour chalk outer rings */}
          <circle
            cx="300"
            cy="300"
            r="268"
            stroke="#FFFDF7"
            strokeWidth="3.5"
            strokeOpacity="0.82"
            strokeDasharray="12 10"
          />
          <circle
            cx="300"
            cy="300"
            r="224"
            stroke="#FBBF24"
            strokeWidth="4.2"
            strokeOpacity="0.9"
          />
          <circle
            cx="300"
            cy="300"
            r="172"
            stroke="#FFFDF7"
            strokeWidth="3.8"
            strokeOpacity="0.88"
          />

          {/* Interlaced sacred Kolam squares & Sikku infinity loops */}
          <path
            d="M300 58 L542 300 L300 542 L58 300 Z"
            stroke="#FFFDF7"
            strokeWidth="4.4"
            strokeOpacity="0.92"
          />
          <path
            d="M126 126 L474 126 L474 474 L126 474 Z"
            stroke="#34D399"
            strokeWidth="4.2"
            strokeOpacity="0.88"
          />
          <path
            d="M300 72 C378 152 448 222 528 300 C448 378 378 448 300 528 C222 448 152 378 72 300 C152 222 222 152 300 72 Z"
            fill="url(#rangoli-emerald)"
            fillOpacity="0.22"
            stroke="#FBBF24"
            strokeWidth="3.8"
          />

          {/* Inner 12-petal rich shaded Lotus Mandala */}
          {innerPetals.map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg} 300 300)`}>
              <path
                d="M300 128 C332 184 330 242 300 296 C270 242 268 184 300 128 Z"
                fill={
                  idx % 3 === 0
                    ? 'url(#rangoli-kumkum)'
                    : idx % 3 === 1
                      ? 'url(#rangoli-marigold)'
                      : 'url(#rangoli-emerald)'
                }
                fillOpacity="0.88"
                stroke="#FFFDF7"
                strokeWidth="3"
              />
            </g>
          ))}

          {/* Center radiant lotus rosette */}
          <circle
            cx="300"
            cy="300"
            r="68"
            fill="#10271D"
            fillOpacity="0.82"
            stroke="#FBBF24"
            strokeWidth="4"
          />
          <circle
            cx="300"
            cy="300"
            r="46"
            fill="url(#rangoli-kumkum)"
            stroke="#FFFDF7"
            strokeWidth="3.2"
          />
          <circle
            cx="300"
            cy="300"
            r="22"
            fill="url(#rangoli-marigold)"
            stroke="#FFFDF7"
            strokeWidth="2.6"
          />
          <circle cx="300" cy="300" r="8" fill="#FFFDF7" />

          {/* Traditional Pulli (rice-flour & colored powder dots) */}
          {sparkleDots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill={dot.color}
              fillOpacity="0.95"
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
