import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

const PETALS = [
  { left: '14%', top: '12%', delay: '0s', size: 10 },
  { left: '34%', top: '20%', delay: '1.4s', size: 8 },
  { left: '62%', top: '10%', delay: '2.6s', size: 11 },
  { left: '78%', top: '18%', delay: '0.8s', size: 9 },
  { left: '88%', top: '28%', delay: '3.2s', size: 8 },
];

export function MoonlitPetals() {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {PETALS.map((petal, idx) => (
        <span
          key={idx}
          className={
            reducedMotion
              ? 'absolute rounded-full bg-[#F4C8D2]/40'
              : 'sanctuary-petal absolute rounded-full bg-[#E9A6B7]/70'
          }
          style={{
            left: petal.left,
            top: petal.top,
            width: `${petal.size}px`,
            height: `${petal.size * 0.65}px`,
            animationDelay: petal.delay,
          }}
        />
      ))}
    </div>
  );
}
