import { cn } from '../../lib/utils';

export interface PoseReferenceIllustrationProps {
  poseSlug: string;
  title?: string;
  className?: string;
}

/**
 * Pose-accurate editorial reference illustration for each of the 24 SanaMotion poses.
 * Shows practitioner posture, prop/wall/chair support, and gold alignment guide arcs
 * against a deep forest-green sanctuary studio backdrop.
 */
function renderPoseFigure(slug: string) {
  switch (slug) {
    case 'sukhasana-neck-shoulder-release':
      return (
        <g>
          {/* Seated cross-legged meditation with gentle head tilt */}
          <ellipse cx="140" cy="128" rx="44" ry="8" fill="#8A9C79" fillOpacity="0.25" />
          <path d="M104 126 C118 118 162 118 176 126 C168 134 112 134 104 126 Z" fill="#FAF7EF" />
          <path d="M126 78 L154 78 L158 118 L122 118 Z" fill="#FAF7EF" />
          <path
            d="M126 82 L110 110 L122 118"
            stroke="#FAF7EF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M154 82 L170 110 L158 118"
            stroke="#FAF7EF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="144" cy="58" r="12" fill="#FAF7EF" />
          <path
            d="M124 54 C128 42 146 40 156 46"
            stroke="#B9A16A"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'marjaryasana-cat-cow':
      return (
        <g>
          {/* Tabletop arched spine (Cat-Cow) */}
          <line
            x1="72"
            y1="132"
            x2="208"
            y2="132"
            stroke="#8A9C79"
            strokeWidth="2"
            strokeOpacity="0.4"
          />
          <path
            d="M102 130 L102 92 C122 68 162 68 182 92 L182 130"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M102 92 L98 130" stroke="#FAF7EF" strokeWidth="8" strokeLinecap="round" />
          <path d="M182 92 L186 130" stroke="#FAF7EF" strokeWidth="8" strokeLinecap="round" />
          <circle cx="88" cy="88" r="11" fill="#FAF7EF" />
          <path d="M122 66 Q142 54 162 66" stroke="#B9A16A" strokeWidth="2" strokeDasharray="3 3" />
        </g>
      );

    case 'urdhva-hastasana-gentle':
      return (
        <g>
          {/* Standing overhead reach */}
          <path d="M132 72 L148 72 L150 104 L130 104 Z" fill="#FAF7EF" />
          <path
            d="M134 104 L132 142 M146 104 L148 142"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M132 74 L120 30 M148 74 L160 30"
            stroke="#FAF7EF"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="140" cy="54" r="11" fill="#FAF7EF" />
          <path d="M120 28 Q140 16 160 28" stroke="#B9A16A" strokeWidth="2" strokeDasharray="3 3" />
        </g>
      );

    case 'tadasana-mountain':
      return (
        <g>
          {/* Balanced Mountain pose with plumb line */}
          <line
            x1="140"
            y1="26"
            x2="140"
            y2="144"
            stroke="#B9A16A"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeOpacity="0.8"
          />
          <path d="M129 66 L151 66 L149 102 L131 102 Z" fill="#FAF7EF" />
          <path
            d="M133 102 L133 142 M147 102 L147 142"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M129 68 L120 104 M151 68 L160 104"
            stroke="#FAF7EF"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="140" cy="48" r="11" fill="#FAF7EF" />
        </g>
      );

    case 'ardha-uttanasana-wall':
      return (
        <g>
          {/* Wall-supported half forward fold */}
          <line
            x1="204"
            y1="24"
            x2="204"
            y2="142"
            stroke="#B9A16A"
            strokeWidth="3"
            strokeOpacity="0.7"
          />
          <path
            d="M108 142 L114 90 L164 86 L200 84"
            stroke="#FAF7EF"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="168" cy="72" r="10.5" fill="#FAF7EF" />
          <path d="M114 90 A16 16 0 0 1 130 88" stroke="#B9A16A" strokeWidth="2" />
        </g>
      );

    case 'seated-spinal-twist-gentle':
      return (
        <g>
          {/* Chair / seated gentle twist */}
          <path
            d="M98 104 L132 104 L132 140 M102 104 L102 140 M98 62 L98 104"
            stroke="#8A9C79"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path d="M114 66 L130 66 L128 102 L112 102 Z" fill="#FAF7EF" />
          <path
            d="M120 102 L144 104 L144 138"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M124 72 L144 84 L132 98"
            stroke="#FAF7EF"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="124" cy="48" r="10.5" fill="#FAF7EF" />
          <path
            d="M108 76 C124 72 138 74 148 80"
            stroke="#B9A16A"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'virabhadrasana-1-supported':
      return (
        <g>
          {/* Warrior I supported lunge */}
          <path
            d="M102 140 L128 104 L154 104 L172 140"
            stroke="#FAF7EF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M134 68 L148 68 L148 104 L132 104 Z" fill="#FAF7EF" />
          <path
            d="M134 70 L124 32 M148 70 L158 32"
            stroke="#FAF7EF"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="141" cy="50" r="10.5" fill="#FAF7EF" />
          <line
            x1="88"
            y1="142"
            x2="192"
            y2="142"
            stroke="#8A9C79"
            strokeWidth="2"
            strokeOpacity="0.45"
          />
        </g>
      );

    case 'vrikshasana-wall-balance':
      return (
        <g>
          {/* Tree pose next to wall */}
          <line
            x1="86"
            y1="24"
            x2="86"
            y2="142"
            stroke="#B9A16A"
            strokeWidth="3"
            strokeOpacity="0.65"
          />
          <path d="M134 66 L152 66 L150 102 L136 102 Z" fill="#FAF7EF" />
          <path d="M142 102 L142 142" stroke="#FAF7EF" strokeWidth="8" strokeLinecap="round" />
          <path
            d="M144 102 L168 114 L146 124"
            stroke="#FAF7EF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M134 70 L92 84 M152 70 L146 56"
            stroke="#FAF7EF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="143" cy="48" r="10.5" fill="#FAF7EF" />
        </g>
      );

    case 'setu-bandha-bridge-gentle':
      return (
        <g>
          {/* Supine Bridge Pose */}
          <line
            x1="66"
            y1="136"
            x2="214"
            y2="136"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M88 132 L116 124 L162 96 L186 132"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="126" r="10" fill="#FAF7EF" />
          <path d="M136 96 Q156 80 174 96" stroke="#B9A16A" strokeWidth="2" strokeDasharray="3 3" />
        </g>
      );

    case 'seated-march-hip-mobility':
      return (
        <g>
          {/* Seated chair knee lift */}
          <path
            d="M96 104 L132 104 L132 140 M100 104 L100 140 M96 60 L96 104"
            stroke="#8A9C79"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path d="M112 66 L128 66 L128 102 L112 102 Z" fill="#FAF7EF" />
          <path
            d="M124 102 L148 104 L148 138"
            stroke="#FAF7EF"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M124 100 L154 88 L156 120"
            stroke="#B9A16A"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="122" cy="48" r="10.5" fill="#FAF7EF" />
        </g>
      );

    case 'balasana-childs-pose':
      return (
        <g>
          {/* Child's Pose */}
          <line
            x1="64"
            y1="136"
            x2="216"
            y2="136"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M88 132 L118 128 L108 112 C126 94 156 96 172 126 L202 132"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="176" cy="122" r="10" fill="#FAF7EF" />
        </g>
      );

    case 'shavasana-breath-awareness':
      return (
        <g>
          {/* Supine Shavasana */}
          <line
            x1="58"
            y1="134"
            x2="222"
            y2="134"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path d="M90 126 L204 128" stroke="#FAF7EF" strokeWidth="10" strokeLinecap="round" />
          <circle cx="74" cy="122" r="10.5" fill="#FAF7EF" />
          <path
            d="M118 110 Q134 98 150 110"
            stroke="#B9A16A"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'baddha-konasana-supported':
      return (
        <g>
          {/* Bound Angle butterfly */}
          <path d="M128 74 L152 74 L154 114 L126 114 Z" fill="#FAF7EF" />
          <path
            d="M126 114 L96 124 L140 132 L184 124 L154 114"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="140" cy="54" r="11" fill="#FAF7EF" />
        </g>
      );

    case 'apanasana-knees-to-chest':
      return (
        <g>
          {/* Knees-to-chest supine hug */}
          <line
            x1="64"
            y1="134"
            x2="216"
            y2="134"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M94 126 L144 126 L160 94 L132 104"
            stroke="#FAF7EF"
            strokeWidth="9.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="120" r="10" fill="#FAF7EF" />
        </g>
      );

    case 'virabhadrasana-2-supported':
      return (
        <g>
          {/* Warrior II wide stance */}
          <path
            d="M96 140 L124 102 L156 102 L184 140"
            stroke="#FAF7EF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M130 68 L150 68 L150 102 L130 102 Z" fill="#FAF7EF" />
          <line
            x1="84"
            y1="72"
            x2="196"
            y2="72"
            stroke="#FAF7EF"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <circle cx="140" cy="50" r="10.5" fill="#FAF7EF" />
          <line
            x1="84"
            y1="72"
            x2="196"
            y2="72"
            stroke="#B9A16A"
            strokeWidth="1.8"
            strokeDasharray="4 4"
          />
        </g>
      );

    case 'utkatasana-chair-supported':
      return (
        <g>
          {/* Supported chair squat */}
          <path d="M110 66 L130 66 L128 100 L110 100 Z" fill="#FAF7EF" />
          <path
            d="M118 100 L146 108 L142 142"
            stroke="#FAF7EF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M126 70 L166 54" stroke="#FAF7EF" strokeWidth="6" strokeLinecap="round" />
          <circle cx="122" cy="48" r="10.5" fill="#FAF7EF" />
          <path d="M168 104 L168 142" stroke="#B9A16A" strokeWidth="3" strokeOpacity="0.65" />
        </g>
      );

    case 'bhujangasana-gentle-sphinx':
      return (
        <g>
          {/* Gentle Sphinx / Cobra lift */}
          <line
            x1="60"
            y1="134"
            x2="220"
            y2="134"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M84 130 L148 128 C164 114 174 96 178 86"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M174 92 L176 130 L198 130"
            stroke="#FAF7EF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="182" cy="70" r="10.5" fill="#FAF7EF" />
        </g>
      );

    case 'paschimottanasana-seated-strap':
      return (
        <g>
          {/* Seated forward fold with strap */}
          <line
            x1="64"
            y1="134"
            x2="216"
            y2="134"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path d="M96 128 L184 128" stroke="#FAF7EF" strokeWidth="9" strokeLinecap="round" />
          <path
            d="M98 126 L128 92 L168 112"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="166" y1="112" x2="184" y2="126" stroke="#B9A16A" strokeWidth="2.5" />
          <circle cx="136" cy="78" r="10" fill="#FAF7EF" />
        </g>
      );

    case 'supta-baddha-konasana-bolster':
      return (
        <g>
          {/* Reclined bolster restorative */}
          <path d="M74 130 L128 110 L128 130 Z" fill="#B9A16A" fillOpacity="0.45" />
          <path
            d="M92 114 L144 124 L196 128"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="102" r="10" fill="#FAF7EF" />
        </g>
      );

    case 'garudasana-arms-seated':
      return (
        <g>
          {/* Seated Eagle arms */}
          <path d="M126 76 L154 76 L156 120 L124 120 Z" fill="#FAF7EF" />
          <path
            d="M126 84 C140 84 146 66 138 56"
            stroke="#B9A16A"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M154 84 C140 84 134 66 142 56"
            stroke="#FAF7EF"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="140" cy="48" r="10.5" fill="#FAF7EF" />
        </g>
      );

    case 'trikonasana-wall-triangle':
      return (
        <g>
          {/* Triangle Pose */}
          <path
            d="M104 140 L140 94 L176 140"
            stroke="#FAF7EF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M140 94 L168 74" stroke="#FAF7EF" strokeWidth="9" strokeLinecap="round" />
          <line
            x1="162"
            y1="34"
            x2="162"
            y2="128"
            stroke="#B9A16A"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <circle cx="176" cy="64" r="10" fill="#FAF7EF" />
        </g>
      );

    case 'supta-matsyendrasana-gentle':
      return (
        <g>
          {/* Supine gentle twist */}
          <line
            x1="60"
            y1="134"
            x2="220"
            y2="134"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M88 124 L144 126 L170 108 L186 128"
            stroke="#FAF7EF"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="76" cy="118" r="10" fill="#FAF7EF" />
          <path
            d="M144 114 Q162 94 182 114"
            stroke="#B9A16A"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
        </g>
      );

    case 'anjaneyasana-chair-lunge':
      return (
        <g>
          {/* Chair-supported low lunge */}
          <path
            d="M96 106 L132 106 L132 140 M100 106 L100 140 M96 64 L96 106"
            stroke="#8A9C79"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path d="M114 68 L130 68 L128 104 L112 104 Z" fill="#FAF7EF" />
          <path
            d="M124 104 L154 108 L154 140"
            stroke="#FAF7EF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M116 104 L92 138" stroke="#B9A16A" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx="122" cy="50" r="10.5" fill="#FAF7EF" />
        </g>
      );

    case 'viparita-karani-legs-wall':
    default:
      return (
        <g>
          {/* Legs-up-the-wall restorative */}
          <line
            x1="184"
            y1="26"
            x2="184"
            y2="140"
            stroke="#B9A16A"
            strokeWidth="3"
            strokeOpacity="0.7"
          />
          <line
            x1="66"
            y1="136"
            x2="186"
            y2="136"
            stroke="#8A9C79"
            strokeWidth="2.5"
            strokeOpacity="0.5"
          />
          <path
            d="M96 128 L174 128 L176 42"
            stroke="#FAF7EF"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="82" cy="122" r="10" fill="#FAF7EF" />
        </g>
      );
  }
}

export function PoseReferenceIllustration({
  poseSlug,
  title,
  className = '',
}: PoseReferenceIllustrationProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border border-[#B9A16A]/25 bg-gradient-to-br from-[#10271D] via-[#183629] to-[#10271D]',
        className
      )}
    >
      {/* Subtle botanical leaf corner accent */}
      <svg
        viewBox="0 0 280 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={title ? `${title} posture reference illustration` : 'Yoga posture reference'}
        className="h-auto w-full select-none"
      >
        {/* Soft studio floor mat & sacred aura */}
        <circle cx="140" cy="84" r="62" fill="#B9A16A" fillOpacity="0.07" />
        <ellipse cx="140" cy="144" rx="88" ry="6" fill="#B9A16A" fillOpacity="0.16" />

        {/* Subtle botanical corner accent */}
        <path
          d="M14 148 C26 124 44 114 58 112 C48 128 32 142 14 148 Z"
          fill="#8A9C79"
          fillOpacity="0.28"
        />
        <path
          d="M266 18 C252 38 238 46 224 48 C234 32 250 22 266 18 Z"
          fill="#B9A16A"
          fillOpacity="0.25"
        />

        {renderPoseFigure(poseSlug)}
      </svg>
    </div>
  );
}
