import type { CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface LeafSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  drift: string;
  opacity: number;
  color: string;
  vein: string;
}

const FALLING_LEAVES: LeafSpec[] = [
  {
    left: '6%',
    size: 18,
    duration: '15s',
    delay: '0s',
    sway: '30px',
    drift: '16px',
    opacity: 0.72,
    color: '#467D49',
    vein: '#8A9C79',
  },
  {
    left: '16%',
    size: 14,
    duration: '19s',
    delay: '3.2s',
    sway: '-24px',
    drift: '-12px',
    opacity: 0.6,
    color: '#78A364',
    vein: '#DCE7D2',
  },
  {
    left: '27%',
    size: 16,
    duration: '17s',
    delay: '6.5s',
    sway: '26px',
    drift: '20px',
    opacity: 0.65,
    color: '#2C5C36',
    vein: '#8A9C79',
  },
  {
    left: '41%',
    size: 13,
    duration: '21s',
    delay: '1.8s',
    sway: '-32px',
    drift: '-18px',
    opacity: 0.55,
    color: '#8A9C79',
    vein: '#FAF7EF',
  },
  {
    left: '56%',
    size: 17,
    duration: '16s',
    delay: '4.4s',
    sway: '22px',
    drift: '10px',
    opacity: 0.68,
    color: '#467D49',
    vein: '#B9A16A',
  },
  {
    left: '69%',
    size: 15,
    duration: '18s',
    delay: '8.1s',
    sway: '-26px',
    drift: '-14px',
    opacity: 0.62,
    color: '#78A364',
    vein: '#DCE7D2',
  },
  {
    left: '82%',
    size: 19,
    duration: '14.5s',
    delay: '2.4s',
    sway: '34px',
    drift: '18px',
    opacity: 0.7,
    color: '#2C5C36',
    vein: '#8A9C79',
  },
  {
    left: '93%',
    size: 14,
    duration: '20s',
    delay: '5.7s',
    sway: '-22px',
    drift: '-10px',
    opacity: 0.58,
    color: '#467D49',
    vein: '#B9A16A',
  },
];

/**
 * Gentle falling green forest leaves drifting from the top of the screen down.
 * Strictly pointer-events-none and disabled under prefers-reduced-motion.
 */
export function FallingLeaves() {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
    >
      {FALLING_LEAVES.map((leaf, idx) => {
        const style = {
          left: leaf.left,
          top: '-32px',
          width: `${leaf.size}px`,
          height: `${leaf.size * 1.2}px`,
          '--leaf-duration': leaf.duration,
          '--leaf-delay': leaf.delay,
          '--leaf-sway': leaf.sway,
          '--leaf-drift': leaf.drift,
          '--leaf-opacity': String(leaf.opacity),
        } as CSSProperties;

        return (
          <svg
            key={idx}
            viewBox="0 0 24 30"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="falling-leaf absolute drop-shadow-[0_4px_6px_rgba(16,39,29,0.22)]"
            style={style}
          >
            <path
              d="M12 2 C18 7, 21 15, 16 23 C14 26, 12 28, 12 28 C12 28, 10 26, 8 23 C3 15, 6 7, 12 2 Z"
              fill={leaf.color}
            />
            <path
              d="M12 5 L12 26 M12 12 L16 9 M12 17 L8 14 M12 20 L15.5 18"
              stroke={leaf.vein}
              strokeWidth="1"
              strokeLinecap="round"
              strokeOpacity="0.7"
            />
          </svg>
        );
      })}
    </div>
  );
}
