/**
 * Refined anime key-art vector layers matching e:\Downloads\intro.mp4.
 * Features the mirrored soundwave/mountain horizon, glowing crimson Torii eaves & rails,
 * and continuous sakura-kimono flute maiden without harsh boxy cutouts.
 */

/**
 * Preserved export kept for structural harmony; primary dynamic mirrored hills are painted
 * at 60fps on the ambient canvas layer behind the moon & temple courtyard.
 */
export function MirroredHorizonCurves({ svgRef }) {
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1440 240"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] h-[18vh] w-full opacity-0 will-change-transform"
      style={{ transform: 'translate3d(0, -50%, 0)' }}
    />
  );
}

const GOPURAM_TIERS = [
  { y: 274, h: 48, w: 468, niches: 11 },
  { y: 226, h: 46, w: 410, niches: 9 },
  { y: 180, h: 44, w: 354, niches: 9 },
  { y: 138, h: 40, w: 300, niches: 7 },
  { y: 100, h: 36, w: 248, niches: 5 },
  { y: 66, h: 32, w: 198, niches: 5 },
];

/**
 * Monumental Traditional Tamil Nadu Dravidian Rajagopuram Temple Architecture
 * rising majestically behind the central maiden with 6 carved pyramid talas,
 * crowning Sala-Shikhara roof, 7 Antique Gold Kalasams, prakara mandapams,
 * and delicate shimmering temple-tank reflection.
 */
export function MonumentalToriiTemple({ gridRef, actNumber = 1 }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Act 3 Sacred Geometric Warm-Ivory Framing Cage */}
      <div
        ref={gridRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-[opacity]"
        style={{ opacity: 0 }}
      >
        <svg
          viewBox="0 0 1200 900"
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="railFadeV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FAF6EC" stopOpacity="0" />
              <stop offset="16%" stopColor="#FAF6EC" stopOpacity="0.92" />
              <stop offset="84%" stopColor="#FAF6EC" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#FAF6EC" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="barFadeH" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FAF6EC" stopOpacity="0" />
              <stop offset="12%" stopColor="#FAF6EC" stopOpacity="0.92" />
              <stop offset="88%" stopColor="#FAF6EC" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#FAF6EC" stopOpacity="0" />
            </linearGradient>
            <filter id="neonLineGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="4"
                floodColor="#E9A6B7"
                floodOpacity="0.88"
              />
            </filter>
          </defs>

          <g filter="url(#neonLineGlow)">
            {[86, 114, 142, 170].map((y, idx) => (
              <rect
                key={y}
                x={120 + idx * 42}
                y={y}
                width={960 - idx * 84}
                height="2"
                fill="url(#barFadeH)"
              />
            ))}
            {[312, 328, 344].map((x) => (
              <rect key={`l-${x}`} x={x} y="140" width="2" height="720" fill="url(#railFadeV)" />
            ))}
            {[856, 872, 888].map((x) => (
              <rect key={`r-${x}`} x={x} y="140" width="2" height="720" fill="url(#railFadeV)" />
            ))}
          </g>
        </svg>
      </div>

      {/* Monumental Tamil Nadu Rajagopuram Temple Silhouette (large scale integrated cleanly into scene) */}
      <svg
        viewBox="0 0 900 900"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full max-w-[92vw] overflow-visible sm:w-auto sm:max-w-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gopuramGraniteBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E3026" stopOpacity="1" />
            <stop offset="52%" stopColor="#14231B" stopOpacity="1" />
            <stop offset="100%" stopColor="#0D1712" stopOpacity="1" />
          </linearGradient>

          <linearGradient id="gopuramWingFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B2A22" stopOpacity="0.92" />
            <stop offset="75%" stopColor="#14231B" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#14231B" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id="gopuramTierSheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#AA8950" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#E5D7B9" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#AA8950" stopOpacity="0.14" />
          </linearGradient>

          <linearGradient id="kalasamGoldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FAF6EC" />
            <stop offset="45%" stopColor="#AA8950" />
            <stop offset="100%" stopColor="#A94C36" />
          </linearGradient>

          <radialGradient id="sanctumInnerLight" cx="50%" cy="56%" r="54%">
            <stop offset="0%" stopColor="#FAF6EC" stopOpacity="0.4" />
            <stop offset="45%" stopColor="#AA8950" stopOpacity="0.25" />
            <stop offset="78%" stopColor="#A94C36" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#14231B" stopOpacity="0" />
          </radialGradient>

          {/* Natural tapering mirror silhouette reflecting into the temple tank (Kulam) */}
          <linearGradient id="tankReflectionFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#121E18" stopOpacity="0.42" />
            <stop offset="45%" stopColor="#14231B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#14231B" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="templeBaseMistFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14231B" stopOpacity="0" />
            <stop offset="50%" stopColor="#1C3125" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#14231B" stopOpacity="0" />
          </linearGradient>

          <filter id="kalasamSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#AA8950" floodOpacity="0.88" />
          </filter>
        </defs>

        {/* Wide Prakara Compound Walls & Outer Flanking Mandapams */}
        <g opacity={actNumber >= 3 ? 0.62 : 0.76}>
          <path
            d="M16,456 L16,386 L62,386 L62,366 L132,366 L132,386 L192,386 L192,456 Z"
            fill="url(#gopuramWingFade)"
          />
          <path
            d="M708,456 L708,386 L768,386 L768,366 L838,366 L838,386 L884,386 L884,456 Z"
            fill="url(#gopuramWingFade)"
          />
          <line
            x1="12"
            y1="398"
            x2="215"
            y2="398"
            stroke="#AA8950"
            strokeWidth="1"
            opacity="0.28"
          />
          <line
            x1="685"
            y1="398"
            x2="888"
            y2="398"
            stroke="#AA8950"
            strokeWidth="1"
            opacity="0.28"
          />
        </g>

        {/* Soft Inverted Pyramid Reflection in Lower Lake Water */}
        <g opacity={actNumber >= 3 ? 0.34 : 0.36}>
          <path
            d="M196,458 L704,458 L640,564 L548,735 L495,735 L495,468 L405,468 L405,735 L352,735 L260,564 Z"
            fill="url(#tankReflectionFade)"
          />
        </g>

        {/* Sanctum Inner Lamp Radiance Behind Open Archway */}
        <ellipse cx="450" cy="396" rx="175" ry="190" fill="url(#sanctumInnerLight)" />

        {/* Massive Carved Granite Adhisthana Base Flanking Wide Sanctum Doorway */}
        <g>
          <path
            d="M192,458 L206,416 L206,330 L220,316 L372,316 L372,458 Z"
            fill="url(#gopuramGraniteBody)"
          />
          <path
            d="M528,458 L528,316 L680,316 L694,330 L694,416 L708,458 Z"
            fill="url(#gopuramGraniteBody)"
          />
          {/* Carved Architrave & Gateway Corbel Lintels Framing Open Sanctum */}
          <path
            d="M214,316 L686,316 L678,342 L542,342 C522,366 496,376 450,376 C404,376 378,366 358,342 L222,342 Z"
            fill="url(#gopuramGraniteBody)"
          />
          {/* Sanctum Doorway Carved Pillars */}
          <rect
            x="354"
            y="338"
            width="22"
            height="122"
            fill="#101B15"
            stroke="#AA8950"
            strokeWidth="1"
            strokeOpacity="0.4"
          />
          <rect
            x="524"
            y="338"
            width="22"
            height="122"
            fill="#101B15"
            stroke="#AA8950"
            strokeWidth="1"
            strokeOpacity="0.4"
          />
          {[318, 342, 408].map((bandY) => (
            <line
              key={bandY}
              x1="212"
              y1={bandY}
              x2="688"
              y2={bandY}
              stroke="url(#gopuramTierSheen)"
              strokeWidth="1.4"
            />
          ))}
        </g>

        {/* 6 Grand Tapering Dravidian Talas With Corner Kutas, Central Sala & Kudu Arches */}
        <g>
          {GOPURAM_TIERS.map((tier, idx) => {
            const cx = 450;
            const left = cx - tier.w / 2;
            const right = cx + tier.w / 2;
            const inset = 12 + idx * 0.5;
            const bayCount = tier.niches;
            const baySpan = tier.w / (bayCount + 1);

            return (
              <g key={tier.y}>
                <path
                  d={`M${left - 8},${tier.y + tier.h} L${left + inset},${tier.y} L${right - inset},${tier.y} L${right + 8},${tier.y + tier.h} Z`}
                  fill="url(#gopuramGraniteBody)"
                />

                {/* Corner Kuta Dome Finials */}
                <path
                  d={`M${left + inset - 4},${tier.y + 4} Q${left + inset + 8},${tier.y - 13} ${left + inset + 20},${tier.y + 4} Z`}
                  fill="#17281F"
                  stroke="#AA8950"
                  strokeWidth="0.8"
                  strokeOpacity="0.42"
                />
                <path
                  d={`M${right - inset - 20},${tier.y + 4} Q${right - inset - 8},${tier.y - 13} ${right - inset + 4},${tier.y + 4} Z`}
                  fill="#17281F"
                  stroke="#AA8950"
                  strokeWidth="0.8"
                  strokeOpacity="0.42"
                />

                {/* Central Vertical Sala Projection */}
                <path
                  d={`M${cx - 28 + idx * 2},${tier.y + tier.h} L${cx - 23 + idx * 1.6},${tier.y - 6} L${cx + 23 - idx * 1.6},${tier.y - 6} L${cx + 28 - idx * 2},${tier.y + tier.h} Z`}
                  fill="#111E17"
                  stroke="#AA8950"
                  strokeWidth="0.9"
                  strokeOpacity="0.46"
                />
                <path
                  d={`M${cx - 10},${tier.y + tier.h - 4} L${cx - 10},${tier.y + 12} A10,11 0 0 1 ${cx + 10},${tier.y + 12} L${cx + 10},${tier.y + tier.h - 4} Z`}
                  fill="#0B130F"
                  stroke="#A94C36"
                  strokeWidth="0.85"
                  strokeOpacity="0.54"
                />

                {/* Rhythmic Sculpted Pavilion Pilaster Arches */}
                {Array.from({ length: bayCount }).map((_, bIdx) => {
                  const nx = left + baySpan * (bIdx + 1);
                  if (Math.abs(nx - cx) < 34) return null;
                  return (
                    <g key={bIdx} opacity="0.68">
                      <rect
                        x={nx - 6}
                        y={tier.y + 8}
                        width="12"
                        height={tier.h - 12}
                        rx="4.5"
                        fill="#0C1510"
                        stroke="#AA8950"
                        strokeWidth="0.65"
                        strokeOpacity="0.34"
                      />
                    </g>
                  );
                })}

                <line
                  x1={left - 10}
                  y1={tier.y + tier.h}
                  x2={right + 10}
                  y2={tier.y + tier.h}
                  stroke="url(#gopuramTierSheen)"
                  strokeWidth="1.6"
                />
                <line
                  x1={left + inset}
                  y1={tier.y}
                  x2={right - inset}
                  y2={tier.y}
                  stroke="#AA8950"
                  strokeWidth="0.75"
                  strokeOpacity="0.3"
                />
              </g>
            );
          })}
        </g>

        {/* Crowning Barrel-Vaulted Sala-Shikhara Roof & 7 Golden Kalasams */}
        <g>
          <rect
            x="372"
            y="54"
            width="156"
            height="15"
            fill="#14231B"
            stroke="#AA8950"
            strokeWidth="1"
            strokeOpacity="0.5"
          />
          <path
            d="M354,56 C352,26 382,12 450,12 C518,12 548,26 546,56 C520,61 380,61 354,56 Z"
            fill="#172A20"
            stroke="#AA8950"
            strokeWidth="1.5"
            strokeOpacity="0.74"
          />
          <path
            d="M342,58 C349,38 358,25 366,17 C366,32 370,45 368,58 Z"
            fill="#1A2E23"
            stroke="#AA8950"
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />
          <path
            d="M558,58 C551,38 542,25 534,17 C534,32 530,45 532,58 Z"
            fill="#1A2E23"
            stroke="#AA8950"
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />

          <g filter="url(#kalasamSoftGlow)">
            {[382, 404, 427, 450, 473, 496, 518].map((kx, i) => {
              const isCenter = i === 3;
              const topY = isCenter ? -10 : -2;
              const baseR = isCenter ? 4.8 : 3.6;
              return (
                <g key={kx}>
                  <ellipse
                    cx={kx}
                    cy={10}
                    rx={baseR * 1.15}
                    ry="3.2"
                    fill="url(#kalasamGoldGrad)"
                  />
                  <path
                    d={`M${kx - baseR * 0.72},9 Q${kx},${(9 + topY) / 2} ${kx},${topY} Q${kx},${(9 + topY) / 2} ${kx + baseR * 0.72},9 Z`}
                    fill="url(#kalasamGoldGrad)"
                  />
                  <circle cx={kx} cy={topY} r={isCenter ? 2 : 1.5} fill="#FAF6EC" />
                </g>
              );
            })}
          </g>
        </g>

        <ellipse cx="450" cy="456" rx="390" ry="40" fill="url(#templeBaseMistFade)" />
      </svg>
    </div>
  );
}

/**
 * Graceful Traditional Tamil Woman standing before the Gopuram playing the Saraswati Veena:
 * Dressed in a rich Maroon Kanchipuram Pattu Saree with woven Antique-Gold Zari borders,
 * vertical Kosuvam pleats, silver Kolusu anklets, glossy dark hair with a white Mallipoo garland,
 * delicate gold Jimikki earrings, red pottu, and a luminous Saraswati Veena.
 */
export function ShrineMaidenHero() {
  return (
    <svg
      viewBox="0 0 360 440"
      className="h-full w-full overflow-visible drop-shadow-[0_14px_34px_rgba(0,0,0,0.94)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="maidenHalo" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FAF6EC" stopOpacity="0.46" />
          <stop offset="48%" stopColor="#AA8950" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7C1D24" stopOpacity="0" />
        </radialGradient>

        {/* Rich Maroon Kanchipuram Pattu Silk Gradients */}
        <linearGradient id="pattuMaroonBody" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#94222E" />
          <stop offset="52%" stopColor="#731620" />
          <stop offset="100%" stopColor="#4A0B12" />
        </linearGradient>
        <linearGradient id="pattuPalluSilk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A62A38" />
          <stop offset="55%" stopColor="#7C1A25" />
          <stop offset="100%" stopColor="#560E16" />
        </linearGradient>

        {/* Woven Pure Gold Kanchipuram Zari */}
        <linearGradient id="zariGoldWeave" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#B88E46" />
          <stop offset="45%" stopColor="#F5DCA0" />
          <stop offset="75%" stopColor="#D6AE60" />
          <stop offset="100%" stopColor="#987032" />
        </linearGradient>

        {/* Carved Polished Jackfruit/Rosewood Saraswati Veena Wood */}
        <linearGradient id="veenaRosewood" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#B85C32" />
          <stop offset="45%" stopColor="#7D2D1B" />
          <stop offset="100%" stopColor="#3F120A" />
        </linearGradient>
        <radialGradient id="veenaKudamBowl" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#D68652" />
          <stop offset="45%" stopColor="#8E361E" />
          <stop offset="85%" stopColor="#4B160C" />
          <stop offset="100%" stopColor="#2E0B06" />
        </radialGradient>

        {/* Warm South-Indian Wheatish Skin */}
        <linearGradient id="tamilSkinTone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EDC3A6" />
          <stop offset="100%" stopColor="#D6A182" />
        </linearGradient>

        {/* Subtle Luminous Gold Bloom Along Veena Strings */}
        <filter id="veenaStringsGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#FAF6EC" floodOpacity="0.9" />
          <feDropShadow dx="0" dy="0" stdDeviation="11" floodColor="#AA8950" floodOpacity="0.72" />
        </filter>
      </defs>

      <ellipse cx="182" cy="224" rx="136" ry="164" fill="url(#maidenHalo)" />

      {/* Ground Contact Shadow Beneath Her Standing Feet */}
      <ellipse cx="182" cy="404" rx="58" ry="9" fill="#0B130E" opacity="0.5" />

      {/* Grounded Steady Lower Body & Standing Feet Planted Firmly on Courtyard Floor */}
      <g>
        {/* Standing Bare Feet & Delicate Silver Kolusu Anklets Beneath Saree Hem */}
        <g>
          {/* Left Foot */}
          <path
            d="M158,383 L169,383 L167,399 C163,403 151,403 148,399 C147,395 154,390 158,383 Z"
            fill="url(#tamilSkinTone)"
          />
          <path
            d="M156,389 Q162,392 168,389"
            stroke="#FAF6EC"
            strokeWidth="1.4"
            fill="none"
            opacity="0.88"
          />
          {/* Right Foot */}
          <path
            d="M192,383 L203,383 C206,390 212,395 211,399 C208,403 196,403 192,399 Z"
            fill="url(#tamilSkinTone)"
          />
          <path
            d="M192,389 Q198,392 204,389"
            stroke="#FAF6EC"
            strokeWidth="1.4"
            fill="none"
            opacity="0.88"
          />
        </g>

        {/* Standing Maroon Kanchipuram Pattu Saree Lower Skirt (Hips Down to Ankles, Steady Pose) */}
        <path
          d="M148,214 C138,246 135,310 130,384 C156,391 206,391 232,384 C228,312 224,246 214,214 Z"
          fill="url(#pattuMaroonBody)"
        />
        {/* Graceful Center Kosuvam Pleats Flowing Vertically Down to the Ankle Hem */}
        <path
          d="M172,218 C169,272 167,330 166,384 M180,218 C180,274 180,330 180,386 M189,218 C192,272 194,330 196,384 M152,248 C147,294 143,340 140,382 M210,248 C215,294 218,340 222,382"
          stroke="#3E080E"
          strokeWidth="1.7"
          fill="none"
          opacity="0.72"
        />
        {/* Crisp Vertical Gold Zari Edge Running Along Inner Saree Pleats */}
        <path
          d="M175,220 C174,274 173,328 172,380"
          stroke="url(#zariGoldWeave)"
          strokeWidth="2.1"
          fill="none"
          opacity="0.75"
        />
        {/* Sweeping Lower Gold Zari Saree Border Just Above Ankles */}
        <path
          d="M130,368 C160,375 202,375 232,368 L233,384 C203,391 159,391 129,384 Z"
          fill="url(#zariGoldWeave)"
        />
        <path d="M130,376 C160,383 202,383 232,376" stroke="#731620" strokeWidth="2" fill="none" />
        {/* Lower Skirt Gold Saree Buttas (stationary with lower saree) */}
        <g fill="#F5DCA0" opacity="0.82">
          {[
            [154, 268],
            [180, 294],
            [148, 326],
            [206, 328],
            [162, 348],
            [196, 350],
          ].map(([bx, by], idx) => (
            <g key={`skirt-butta-${idx}`} transform={`translate(${bx}, ${by}) rotate(20)`}>
              <ellipse cx="0" cy="0" rx="2.3" ry="1.4" />
              <circle cx="0" cy="-2.1" r="0.9" />
            </g>
          ))}
        </g>
      </g>

      {/* Natural Human Upper-Body Sway From the Waist While Lower Body Remains Stationary */}
      <g className="veena-body-sway" style={{ transformOrigin: '182px 214px' }}>
        {/* Long Glossy Raven Braided Hair Draped Gracefully Down Her Left Side */}
        <path
          d="M170,86 C148,100 136,136 128,180 C122,216 116,256 110,294 C124,284 134,258 142,226 C140,256 134,286 124,312 C138,298 148,266 154,228 L192,204 C200,162 196,104 178,86 Z"
          fill="#120E14"
        />

        {/* Seamless Waist Silk Overlap So Torso Sway Never Opens a Gap at the Waist */}
        <path
          d="M148,210 Q181,220 214,210 L216,225 Q181,231 146,225 Z"
          fill="url(#pattuMaroonBody)"
        />

        {/* Fitted Deep Maroon Pattu Silk Blouse & Zari Sleeve Trim */}
        <path
          d="M156,144 C142,152 134,170 134,194 L152,208 L206,208 C208,184 204,154 188,144 C178,140 166,140 156,144 Z"
          fill="#66111B"
        />
        <path
          d="M134,182 Q146,188 156,183"
          stroke="url(#zariGoldWeave)"
          strokeWidth="3.2"
          fill="none"
        />

        {/* Draped Maroon Pattu Pallu (Mundhanai) Flowing Over Left Shoulder Across Torso */}
        <path
          d="M158,144 C146,168 150,198 164,224 C186,260 210,294 226,330 C238,314 246,282 246,246 C244,212 230,178 214,152 C198,142 178,140 158,144 Z"
          fill="url(#pattuPalluSilk)"
        />
        <path
          d="M162,160 C186,194 210,234 232,276 M156,190 C180,226 204,264 224,306"
          stroke="#420910"
          strokeWidth="1.3"
          fill="none"
          opacity="0.65"
        />
        {/* Gold Zari Framing Pallu */}
        <path
          d="M160,144 C188,162 222,196 244,234 L240,248 C218,210 184,174 154,156 Z"
          fill="url(#zariGoldWeave)"
        />
        <path
          d="M158,214 C184,252 206,288 223,328 L232,320 C214,280 192,244 166,204 Z"
          fill="url(#zariGoldWeave)"
        />

        {/* Golden Oddiyanam Waistband & Upper-Torso Pallu Buttas */}
        <path
          d="M148,214 C170,223 196,222 214,212"
          stroke="url(#zariGoldWeave)"
          strokeWidth="3"
          fill="none"
        />
        <g fill="#F5DCA0" opacity="0.82">
          {[
            [194, 186],
            [212, 206],
            [222, 232],
          ].map(([bx, by], idx) => (
            <g key={`pallu-butta-${idx}`} transform={`translate(${bx}, ${by}) rotate(20)`}>
              <ellipse cx="0" cy="0" rx="2.3" ry="1.4" />
              <circle cx="0" cy="-2.1" r="0.9" />
            </g>
          ))}
        </g>

        {/* Neck & Serene Face Tilted Gently Downward Toward the Saraswati Veena Strings */}
        <path d="M172,124 L184,126 L184,146 L171,146 Z" fill="url(#tamilSkinTone)" />
        <path
          d="M161,102 C159,113 161,122 168,128 C173,131 180,129 186,122 C190,114 189,98 180,93 C171,89 163,94 161,102 Z"
          fill="url(#tamilSkinTone)"
        />
        <path d="M163.5,110 Q167.5,112 172,109.5" stroke="#231218" strokeWidth="1.25" fill="none" />
        <circle cx="162.5" cy="102.5" r="1.4" fill="#9E1C28" />

        {/* Antique Gold Jimikki Bell Earring & Drop Pearl */}
        <g>
          <circle cx="181" cy="113" r="1.8" fill="#F5DCA0" />
          <path d="M178,116 L184,116 L186,122 L176,122 Z" fill="url(#zariGoldWeave)" />
          <circle cx="181" cy="123.2" r="1.3" fill="#FAF6EC" />
        </g>

        {/* Glossy Hair & Low Kondai Chignon Wrapped with Fresh White Mallipoo Jasmine Garland */}
        <path
          d="M159,106 C159,82 180,76 196,88 C204,98 200,118 188,126 C189,108 180,96 165,102 Z"
          fill="#120E14"
        />
        <path d="M162,102 C156,112 157,120 162,126" stroke="#120E14" strokeWidth="2" fill="none" />
        <ellipse cx="193" cy="94" rx="11" ry="11.5" fill="#120E14" />
        <g>
          <path
            d="M172,81 C188,76 203,83 205,99 C205,110 196,120 185,124"
            stroke="#718A5D"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
            opacity="0.88"
          />
          {[
            [173, 81, 3.6],
            [179, 79, 4.1],
            [186, 78.5, 4.4],
            [192.5, 80.5, 4.3],
            [198, 84.5, 4.4],
            [202.5, 90.5, 4.3],
            [204.5, 97, 4.2],
            [203.5, 103.5, 4.0],
            [200.5, 109.5, 3.8],
            [196, 115, 3.6],
            [190.5, 119.5, 3.4],
            [185, 123.5, 3.1],
          ].map(([mx, my, r], idx) => (
            <g key={idx} transform={`translate(${mx}, ${my}) rotate(${idx * 18})`}>
              <circle cx={-r * 0.45} cy={-r * 0.25} r={r * 0.56} fill="#FAF6EC" />
              <circle cx={r * 0.45} cy={-r * 0.2} r={r * 0.56} fill="#FFFFFF" />
              <circle cx="0" cy={r * 0.44} r={r * 0.58} fill="#F3EFE4" />
              <circle cx="0" cy="0" r={r * 0.62} fill="#FFFFFF" />
              <circle cx="0" cy="0" r={r * 0.22} fill="#718A5D" opacity="0.55" />
            </g>
          ))}
        </g>

        {/* Heroic Saraswati Veena Held Diagonally Across Her Torso While Standing */}
        <g>
          {/* Secondary Resonator Gourd (Surakaya) Beneath Upper Neck */}
          <circle
            cx="122"
            cy="172"
            r="15.5"
            fill="url(#veenaKudamBowl)"
            stroke="#AA8950"
            strokeWidth="1.2"
          />
          <ellipse
            cx="117"
            cy="166"
            rx="5.5"
            ry="3.2"
            fill="#F5DCA0"
            opacity="0.3"
            transform="rotate(-35 117 166)"
          />

          {/* Carved Dandi Fretboard Extending From Kudam Up To Yali Scroll */}
          <path
            d="M104,132 L226,238 L216,249 L95,143 Z"
            fill="url(#veenaRosewood)"
            stroke="#AA8950"
            strokeWidth="1.1"
          />

          {/* Iconic Curved Yali Head Scroll & Gold Pegs At Upper Tip */}
          <path
            d="M99,138 C86,126 78,108 86,96 C94,85 110,90 107,104 C105,112 97,114 94,108"
            stroke="#D6AE60"
            strokeWidth="6.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M99,138 C86,126 78,108 86,96 C94,85 110,90 107,104"
            stroke="#6A2013"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Golden Birudai Tuning Pegs */}
          {[
            [92, 124],
            [98, 129],
            [104, 134],
          ].map(([px, py], idx) => (
            <g key={`peg-${idx}`}>
              <line x1={px} y1={py} x2={px - 7} y2={py + 6} stroke="#F5DCA0" strokeWidth="1.6" />
              <circle cx={px - 8} cy={py + 7} r="2.2" fill="#F5DCA0" />
            </g>
          ))}

          {/* Grand Polished Jackfruit Kudam Resonator Poised Beside Her Right Hip */}
          <ellipse
            cx="236"
            cy="252"
            rx="35"
            ry="28"
            transform="rotate(24 236 252)"
            fill="url(#veenaKudamBowl)"
            stroke="url(#zariGoldWeave)"
            strokeWidth="2.2"
          />
          {/* Intricate Gold Soundboard Floral Inlay Ring & Langar Bridge */}
          <ellipse
            cx="237"
            cy="252"
            rx="26"
            ry="19"
            transform="rotate(24 237 252)"
            fill="none"
            stroke="#E5C37A"
            strokeWidth="1.2"
            strokeDasharray="3 2.5"
            opacity="0.72"
          />
          <rect
            x="229"
            y="246"
            width="14"
            height="5"
            rx="1.8"
            transform="rotate(-48 236 248)"
            fill="url(#zariGoldWeave)"
          />

          {/* Brass Melam Frets Along the Dandi */}
          {Array.from({ length: 13 }, (_, idx) => {
            const t = (idx + 1) / 14;
            const fx = 104 + (208 - 104) * t;
            const fy = 139 + (230 - 139) * t;
            return (
              <line
                key={`fret-${idx}`}
                x1={fx - 3.5}
                y1={fy + 4}
                x2={fx + 3.5}
                y2={fy - 4}
                stroke="#F5DCA0"
                strokeWidth="1.2"
                opacity="0.88"
              />
            );
          })}

          {/* Four Luminous Golden Saraswati Veena Strings (gently vibrating as she plays) */}
          <g filter="url(#veenaStringsGlow)" className="veena-strings-play">
            {[-2.2, -0.7, 0.8, 2.3].map((off, idx) => (
              <line
                key={`str-${idx}`}
                x1={99 + off}
                y1={137 - off}
                x2={233 + off}
                y2={252 - off}
                stroke="#FFF8E2"
                strokeWidth="0.95"
                opacity="0.95"
              />
            ))}
          </g>
        </g>
      </g>

      <style>{`
        @keyframes veenaBodySway {
          0%, 100% { transform: rotate(-1.55deg); }
          50% { transform: rotate(1.55deg); }
        }
        @keyframes veenaStringVibration {
          0%, 100% { opacity: 0.92; transform: translate(0px, 0px); }
          50% { opacity: 1; transform: translate(0.5px, -0.5px); }
        }
        .veena-body-sway {
          animation: veenaBodySway 3.8s ease-in-out infinite;
        }
        .veena-strings-play {
          animation: veenaStringVibration 0.16s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .veena-body-sway,
          .veena-strings-play {
            animation: none !important;
          }
        }
      `}</style>
    </svg>
  );
}
