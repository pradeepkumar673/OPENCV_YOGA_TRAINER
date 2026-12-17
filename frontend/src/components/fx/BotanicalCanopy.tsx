export function BotanicalCanopy({ variant = 'hero' }: { variant?: 'hero' | 'footer' }) {
  const isHero = variant === 'hero';
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 360 220"
        className={`absolute ${isHero ? '-top-3 -left-6 w-64 sm:w-80 opacity-80' : 'bottom-0 -left-4 w-56 opacity-60'}`}
        fill="none"
      >
        <path
          d="M-10 30 Q95 55 180 120 Q235 155 310 162"
          stroke="#294C36"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M80 64 Q145 36 215 48" stroke="#718A5D" strokeWidth="3" strokeLinecap="round" />
        <circle cx="152" cy="48" r="7" fill="#E9A6B7" fillOpacity="0.85" />
        <circle cx="205" cy="47" r="5.5" fill="#F4C8D2" fillOpacity="0.85" />
        <circle cx="248" cy="144" r="6" fill="#E9A6B7" fillOpacity="0.75" />
        <circle cx="295" cy="158" r="4.5" fill="#AA8950" fillOpacity="0.75" />
      </svg>

      <svg
        viewBox="0 0 360 220"
        className={`absolute ${isHero ? '-top-3 -right-6 w-64 sm:w-80 opacity-75' : 'bottom-0 -right-4 w-56 opacity-60'}`}
        fill="none"
      >
        <path
          d="M370 28 Q265 55 180 118 Q125 152 54 160"
          stroke="#294C36"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M272 62 Q212 36 144 50" stroke="#718A5D" strokeWidth="3" strokeLinecap="round" />
        <circle cx="202" cy="48" r="7" fill="#E9A6B7" fillOpacity="0.85" />
        <circle cx="148" cy="51" r="5.5" fill="#F4C8D2" fillOpacity="0.85" />
        <circle cx="108" cy="142" r="6" fill="#E9A6B7" fillOpacity="0.75" />
      </svg>
    </div>
  );
}
