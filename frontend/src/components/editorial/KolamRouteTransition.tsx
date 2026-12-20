import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

function drawStyle(len: number, delayMs: number, durMs = 420): CSSProperties {
  return {
    '--kolam-len': String(len),
    '--kolam-delay': `${Math.round(delayMs * 0.72)}ms`,
    '--kolam-dur': `${Math.round(durMs * 0.78)}ms`,
  } as CSSProperties;
}

function dotStyle(delayMs: number): CSSProperties {
  return {
    '--kolam-delay': `${Math.round(delayMs * 0.72)}ms`,
  } as CSSProperties;
}

/**
 * Full-screen progressive stroke-by-stroke Tamil Kolam route transition
 * that draws itself like hand-drawn rice-flour chalk across the viewport.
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
    }, 1180);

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

  const woodyLeafPalette = ['#8A9C79', '#6E8C58', '#C68B59', '#B9A16A', '#A65E38', '#D4A373'];
  const fallingLeaves = Array.from({ length: 24 }, (_, idx) => {
    const leftPct = (idx * 4.2 + (idx % 3) * 1.4) % 98;
    const sizePx = 14 + (idx % 4) * 4;
    const delayMs = (idx % 7) * 42;
    const durMs = 880 + (idx % 4) * 65;
    const driftPx = ((idx % 2 === 0 ? 1 : -1) * (24 + (idx % 4) * 16)).toFixed(0);
    const rotStart = -35 + (idx % 5) * 16;
    const rotEnd = rotStart + (idx % 2 === 0 ? 140 : -140);
    return {
      idx,
      leftPct,
      sizePx,
      color: woodyLeafPalette[idx % woodyLeafPalette.length]!,
      style: {
        left: `${leftPct}%`,
        top: '-6vh',
        '--leaf-delay': `${delayMs}ms`,
        '--leaf-dur': `${durMs}ms`,
        '--leaf-drift': `${driftPx}px`,
        '--leaf-rot-start': `${rotStart}deg`,
        '--leaf-rot-end': `${rotEnd}deg`,
      } as CSSProperties,
    };
  });

  return (
    <div
      key={transitionKey}
      aria-hidden="true"
      data-testid="kolam-route-transition"
      className="no-print pointer-events-none fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[#2B1B12]/94 backdrop-blur-[3px] select-none"
      style={{
        animation: 'kolamVeilFade 1150ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      }}
    >
      <svg
        viewBox="0 0 960 600"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-full w-full"
      >
        <defs>
          {/* Seamless edge-to-edge rice-flour Kolam pulli background grid */}
          <pattern id="kolam-full-bg" width="120" height="120" patternUnits="userSpaceOnUse">
            <g stroke="#F3E2C7" strokeOpacity="0.26" strokeWidth="1.8" fill="none">
              <path
                d="M60 12 C78 36 84 48 60 60 C36 48 42 36 60 12 Z"
                className="kolam-stroke"
                style={drawStyle(140, 240, 620)}
              />
              <path
                d="M60 108 C78 84 84 72 60 60 C36 72 42 84 60 108 Z"
                className="kolam-stroke"
                style={drawStyle(140, 300, 620)}
              />
              <path
                d="M12 60 C36 42 48 36 60 60 C48 84 36 78 12 60 Z"
                className="kolam-stroke"
                style={drawStyle(140, 360, 620)}
              />
              <path
                d="M108 60 C84 42 72 36 60 60 C72 84 84 78 108 60 Z"
                className="kolam-stroke"
                style={drawStyle(140, 420, 620)}
              />
            </g>
            <circle
              cx="60"
              cy="60"
              r="4"
              fill="#C68B59"
              fillOpacity="0.55"
              className="kolam-dot"
              style={dotStyle(160)}
            />
            <circle
              cx="0"
              cy="0"
              r="3"
              fill="#F3E2C7"
              fillOpacity="0.35"
              className="kolam-dot"
              style={dotStyle(200)}
            />
            <circle
              cx="120"
              cy="0"
              r="3"
              fill="#F3E2C7"
              fillOpacity="0.35"
              className="kolam-dot"
              style={dotStyle(200)}
            />
            <circle
              cx="0"
              cy="120"
              r="3"
              fill="#F3E2C7"
              fillOpacity="0.35"
              className="kolam-dot"
              style={dotStyle(200)}
            />
            <circle
              cx="120"
              cy="120"
              r="3"
              fill="#F3E2C7"
              fillOpacity="0.35"
              className="kolam-dot"
              style={dotStyle(200)}
            />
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
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1B100A" floodOpacity="0.6" />
          </filter>

          {/* Finger-smudged white rice-flour gradient inside inner buds */}
          <linearGradient id="chalk-smudge" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F3E2C7" stopOpacity="0.68" />
            <stop offset="55%" stopColor="#F3E2C7" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#F3E2C7" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Full-screen chalk Kolam pattern covering 100% of the viewport */}
        <rect x="-120" y="-120" width="1200" height="840" fill="url(#kolam-full-bg)" />

        {/* Centered primary 6-fold Shatkona Kolam drawn stroke by stroke */}
        <g
          transform="translate(180 0)"
          filter="url(#kolam-chalk)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Stage 1 (0–250ms): Center Turquoise Bindu + 12 Pulli Dots + Ring */}
          <circle
            cx="300"
            cy="300"
            r="10.5"
            fill="#C68B59"
            stroke="#F3E2C7"
            strokeWidth="3.2"
            className="kolam-dot"
            style={dotStyle(40)}
          />
          {centerRingDots.map((dot, i) => (
            <circle
              key={i}
              cx={dot.cx}
              cy={dot.cy}
              r="2.7"
              fill="#F3E2C7"
              className="kolam-dot"
              style={dotStyle(80 + i * 14)}
            />
          ))}
          <circle
            cx="300"
            cy="300"
            r="39"
            stroke="#F3E2C7"
            strokeWidth="3.5"
            className="kolam-stroke"
            style={drawStyle(250, 90, 320)}
          />

          {/* Stage 2 (180–580ms): Shatkona 6-Pointed Star Triangles + Hatched Tips */}
          <polygon
            points="300,192 394,354 206,354"
            stroke="#F3E2C7"
            strokeWidth="4.2"
            fill="none"
            className="kolam-stroke"
            style={drawStyle(580, 180, 420)}
          />
          <polygon
            points="300,408 394,246 206,246"
            stroke="#F3E2C7"
            strokeWidth="4.2"
            fill="none"
            className="kolam-stroke"
            style={drawStyle(580, 260, 420)}
          />

          {angles6.map((deg, idx) => (
            <g key={`hatch-${deg}`} transform={`rotate(${deg} 300 300)`} stroke="#F3E2C7">
              <line
                x1="292"
                y1="208"
                x2="308"
                y2="208"
                strokeWidth="2.4"
                className="kolam-stroke"
                style={drawStyle(24, 420 + idx * 25, 160)}
              />
              <line
                x1="286"
                y1="218"
                x2="314"
                y2="218"
                strokeWidth="2.4"
                className="kolam-stroke"
                style={drawStyle(32, 445 + idx * 25, 160)}
              />
              <line
                x1="280"
                y1="228"
                x2="320"
                y2="228"
                strokeWidth="2.4"
                className="kolam-stroke"
                style={drawStyle(44, 470 + idx * 25, 160)}
              />
              <line
                x1="274"
                y1="238"
                x2="326"
                y2="238"
                strokeWidth="2.4"
                className="kolam-stroke"
                style={drawStyle(56, 495 + idx * 25, 160)}
              />
            </g>
          ))}

          {/* Stage 3 (420–860ms): Six Rounded Arches + Inner Accents + 3-Petal Buds */}
          {angles6.map((deg, idx) => {
            const baseDelay = 420 + idx * 35;
            return (
              <g key={`arch-${deg}`} transform={`rotate(${deg} 300 300)`}>
                <path
                  d="M242,216 C246,162 354,162 358,216"
                  stroke="#F3E2C7"
                  strokeWidth="4.2"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(180, baseDelay, 340)}
                />
                <path
                  d="M266,192 C282,178 318,178 334,192"
                  stroke="#F3E2C7"
                  strokeWidth="2.6"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(80, baseDelay + 120, 220)}
                />
                <path
                  d="M278,204 C290,194 310,194 322,204"
                  stroke="#F3E2C7"
                  strokeWidth="2.4"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(56, baseDelay + 160, 220)}
                />
                <path
                  d="M300,164 C288,128 294,104 300,96 C306,104 312,128 300,164 Z"
                  fill="url(#chalk-smudge)"
                  stroke="#F3E2C7"
                  strokeWidth="3.2"
                  className="kolam-stroke"
                  style={drawStyle(150, baseDelay + 200, 280)}
                />
                <path
                  d="M294,165 C270,146 258,126 262,118 C272,122 286,140 294,165 Z"
                  stroke="#F3E2C7"
                  strokeWidth="3"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(125, baseDelay + 240, 260)}
                />
                <path
                  d="M306,165 C330,146 342,126 338,118 C328,122 314,140 306,165 Z"
                  stroke="#F3E2C7"
                  strokeWidth="3"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(125, baseDelay + 240, 260)}
                />
                <circle
                  cx="300"
                  cy="171"
                  r="6.5"
                  fill="#C68B59"
                  stroke="#F3E2C7"
                  strokeWidth="1.6"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 180)}
                />
              </g>
            );
          })}

          {/* Stage 4 (620–1120ms): Six Large 3-Lobe Lotus Crowns + Dotted Tips */}
          {crownAngles.map((deg, idx) => {
            const baseDelay = 620 + idx * 35;
            return (
              <g key={`crown-${deg}`} transform={`rotate(${deg} 300 300)`}>
                <circle
                  cx="300"
                  cy="174"
                  r="6.8"
                  fill="#C68B59"
                  stroke="#F3E2C7"
                  strokeWidth="1.6"
                  className="kolam-dot"
                  style={dotStyle(baseDelay)}
                />
                <path
                  d="M300,164 C258,154 228,112 246,82 C258,64 278,74 282,92 C282,54 292,30 300,26 C308,30 318,54 318,92 C322,74 342,64 354,82 C372,112 342,154 300,164 Z"
                  stroke="#F3E2C7"
                  strokeWidth="4.2"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(480, baseDelay + 40, 420)}
                />
                <path
                  d="M280,148 C262,130 256,104 266,92"
                  stroke="#F3E2C7"
                  strokeWidth="2.8"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(70, baseDelay + 200, 220)}
                />
                <path
                  d="M320,148 C338,130 344,104 334,92"
                  stroke="#F3E2C7"
                  strokeWidth="2.8"
                  fill="none"
                  className="kolam-stroke"
                  style={drawStyle(70, baseDelay + 200, 220)}
                />
                <path
                  d="M300,162 C276,138 278,104 300,88 C322,104 324,138 300,162 Z"
                  fill="url(#chalk-smudge)"
                  stroke="#F3E2C7"
                  strokeWidth="3.4"
                  className="kolam-stroke"
                  style={drawStyle(180, baseDelay + 140, 300)}
                />
                <circle
                  cx="300"
                  cy="46"
                  r="2.6"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 280)}
                />
                <circle
                  cx="294"
                  cy="56"
                  r="2.4"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 300)}
                />
                <circle
                  cx="306"
                  cy="56"
                  r="2.4"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 300)}
                />
                <circle
                  cx="290"
                  cy="67"
                  r="2.4"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 320)}
                />
                <circle
                  cx="300"
                  cy="66"
                  r="2.4"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 320)}
                />
                <circle
                  cx="310"
                  cy="67"
                  r="2.4"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 320)}
                />
                <circle
                  cx="295"
                  cy="77"
                  r="2.2"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 340)}
                />
                <circle
                  cx="305"
                  cy="77"
                  r="2.2"
                  fill="#F3E2C7"
                  className="kolam-dot"
                  style={dotStyle(baseDelay + 340)}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {/* Falling tree leaves drifting across the woody Kolam backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {fallingLeaves.map((leaf) => (
          <svg
            key={leaf.idx}
            viewBox="0 0 24 28"
            width={leaf.sizePx}
            height={Math.round(leaf.sizePx * 1.15)}
            className="kolam-leaf absolute"
            style={leaf.style}
          >
            <path
              d="M12 2 C19 8 18 19 12 26 C6 19 5 8 12 2 Z"
              fill={leaf.color}
              fillOpacity="0.88"
            />
            <path
              d="M12 4 L12 24"
              stroke="#F3E2C7"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </svg>
        ))}
      </div>
    </div>
  );
}
