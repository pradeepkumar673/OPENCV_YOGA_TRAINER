import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * Full-screen hand-drawn rice-flour & turquoise-dot Tamil Kolam route transition
 * matching the 6-fold Shatkona star, hatched triangle tips, smudged lotus crowns,
 * and 3-petal buds from the reference Kolam design.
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

  const angles6 = [0, 60, 120, 180, 240, 300];
  const crownAngles = [30, 90, 150, 210, 270, 330];
  const centerRingDots = Array.from({ length: 12 }, (_, i) => {
    const rad = (i * 30 * Math.PI) / 180;
    return {
      cx: 300 + Math.cos(rad) * 29,
      cy: 300 + Math.sin(rad) * 29,
    };
  });

  return (
    <div
      key={transitionKey}
      aria-hidden="true"
      data-testid="kolam-route-transition"
      className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#10271D]/94 backdrop-blur-[3px] select-none"
      style={{
        animation: 'kolamVeilFade 1250ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }}
    >
      <svg
        viewBox="0 0 960 600"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-full w-full"
        style={{
          animation: 'kolamBloom 1250ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}
      >
        <defs>
          {/* Seamless edge-to-edge rice-flour Kolam pulli background grid */}
          <pattern id="kolam-full-bg" width="120" height="120" patternUnits="userSpaceOnUse">
            <g stroke="#FFFDF7" strokeOpacity="0.28" strokeWidth="1.8" fill="none">
              <path d="M60 12 C78 36 84 48 60 60 C36 48 42 36 60 12 Z" />
              <path d="M60 108 C78 84 84 72 60 60 C36 72 42 84 60 108 Z" />
              <path d="M12 60 C36 42 48 36 60 60 C48 84 36 78 12 60 Z" />
              <path d="M108 60 C84 42 72 36 60 60 C72 84 84 78 108 60 Z" />
              <circle cx="60" cy="60" r="46" strokeDasharray="5 7" strokeOpacity="0.22" />
            </g>
            <circle cx="60" cy="60" r="4" fill="#1CA9E6" fillOpacity="0.55" />
            <circle cx="0" cy="0" r="3" fill="#FFFDF7" fillOpacity="0.35" />
            <circle cx="120" cy="0" r="3" fill="#FFFDF7" fillOpacity="0.35" />
            <circle cx="0" cy="120" r="3" fill="#FFFDF7" fillOpacity="0.35" />
            <circle cx="120" cy="120" r="3" fill="#FFFDF7" fillOpacity="0.35" />
          </pattern>

          {/* Authentic rice-flour chalk grain + subtle shadow */}
          <filter id="kolam-chalk" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.16"
              numOctaves="3"
              seed="5"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="2.8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#050D09" floodOpacity="0.6" />
          </filter>

          {/* Finger-smudged white rice-flour gradient inside inner buds */}
          <linearGradient id="chalk-smudge" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF7" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#FFFDF7" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFDF7" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Full-screen chalk Kolam pattern covering 100% of the viewport */}
        <rect x="-120" y="-120" width="1200" height="840" fill="url(#kolam-full-bg)" />

        {/* Centered primary 6-fold Shatkona Kolam (translated to 480, 300 on 960x600 canvas) */}
        <g
          transform="translate(180 0)"
          filter="url(#kolam-chalk)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* 1. Center Turquoise Bindu + White Ring + 12 Pulli Dots + Outer Circle */}
          <circle cx="300" cy="300" r="10.5" fill="#1CA9E6" stroke="#FFFDF7" strokeWidth="3.2" />
          {centerRingDots.map((dot, i) => (
            <circle key={i} cx={dot.cx} cy={dot.cy} r="2.7" fill="#FFFDF7" />
          ))}
          <circle cx="300" cy="300" r="39" stroke="#FFFDF7" strokeWidth="3.5" />

          {/* 2. Shatkona 6-Pointed Star (2 Overlapping Triangles) + Hatched Tips */}
          <polygon
            points="300,192 394,354 206,354"
            stroke="#FFFDF7"
            strokeWidth="4.2"
            fill="none"
          />
          <polygon
            points="300,408 394,246 206,246"
            stroke="#FFFDF7"
            strokeWidth="4.2"
            fill="none"
          />

          {/* Horizontal chalk hatching inside all 6 star tips */}
          {angles6.map((deg) => (
            <g key={`hatch-${deg}`} transform={`rotate(${deg} 300 300)`} stroke="#FFFDF7">
              <line x1="292" y1="208" x2="308" y2="208" strokeWidth="2.4" />
              <line x1="286" y1="218" x2="314" y2="218" strokeWidth="2.4" />
              <line x1="280" y1="228" x2="320" y2="228" strokeWidth="2.4" />
              <line x1="274" y1="238" x2="326" y2="238" strokeWidth="2.4" />
            </g>
          ))}

          {/* 3. Six Rounded Arches Framing the Star + Inner Double Arcs + Small 3-Petal Buds */}
          {angles6.map((deg) => (
            <g key={`arch-${deg}`} transform={`rotate(${deg} 300 300)`}>
              {/* Rounded Kolam arch dome */}
              <path
                d="M242,216 C246,162 354,162 358,216"
                stroke="#FFFDF7"
                strokeWidth="4.2"
                fill="none"
              />
              {/* Two inner curved white accent strokes */}
              <path
                d="M266,192 C282,178 318,178 334,192"
                stroke="#FFFDF7"
                strokeWidth="2.6"
                fill="none"
              />
              <path
                d="M278,204 C290,194 310,194 322,204"
                stroke="#FFFDF7"
                strokeWidth="2.4"
                fill="none"
              />

              {/* Small 3-petal bud at each arch apex with turquoise dot */}
              <path
                d="M300,164 C288,128 294,104 300,96 C306,104 312,128 300,164 Z"
                fill="url(#chalk-smudge)"
                stroke="#FFFDF7"
                strokeWidth="3.2"
              />
              <path
                d="M294,165 C270,146 258,126 262,118 C272,122 286,140 294,165 Z"
                stroke="#FFFDF7"
                strokeWidth="3"
                fill="none"
              />
              <path
                d="M306,165 C330,146 342,126 338,118 C328,122 314,140 306,165 Z"
                stroke="#FFFDF7"
                strokeWidth="3"
                fill="none"
              />
              <circle cx="300" cy="171" r="6.5" fill="#1CA9E6" stroke="#FFFDF7" strokeWidth="1.6" />
            </g>
          ))}

          {/* 4. Six Large Ornate 3-Lobe Lotus Crowns with Smudged Buds & Dotted Tips */}
          {crownAngles.map((deg) => (
            <g key={`crown-${deg}`} transform={`rotate(${deg} 300 300)`}>
              {/* Turquoise dot at the inner valley */}
              <circle cx="300" cy="174" r="6.8" fill="#1CA9E6" stroke="#FFFDF7" strokeWidth="1.6" />

              {/* Outer 3-lobed lotus frame */}
              <path
                d="M300,164 C258,154 228,112 246,82 C258,64 278,74 282,92 C282,54 292,30 300,26 C308,30 318,54 318,92 C322,74 342,64 354,82 C372,112 342,154 300,164 Z"
                stroke="#FFFDF7"
                strokeWidth="4.2"
                fill="none"
              />

              {/* Inner left & right curved wing strokes */}
              <path
                d="M280,148 C262,130 256,104 266,92"
                stroke="#FFFDF7"
                strokeWidth="2.8"
                fill="none"
              />
              <path
                d="M320,148 C338,130 344,104 334,92"
                stroke="#FFFDF7"
                strokeWidth="2.8"
                fill="none"
              />

              {/* Inner smudged teardrop bud */}
              <path
                d="M300,162 C276,138 278,104 300,88 C322,104 324,138 300,162 Z"
                fill="url(#chalk-smudge)"
                stroke="#FFFDF7"
                strokeWidth="3.4"
              />

              {/* White rice-flour dot cluster inside upper crown tip */}
              <circle cx="300" cy="46" r="2.6" fill="#FFFDF7" />
              <circle cx="294" cy="56" r="2.4" fill="#FFFDF7" />
              <circle cx="306" cy="56" r="2.4" fill="#FFFDF7" />
              <circle cx="290" cy="67" r="2.4" fill="#FFFDF7" />
              <circle cx="300" cy="66" r="2.4" fill="#FFFDF7" />
              <circle cx="310" cy="67" r="2.4" fill="#FFFDF7" />
              <circle cx="295" cy="77" r="2.2" fill="#FFFDF7" />
              <circle cx="305" cy="77" r="2.2" fill="#FFFDF7" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
