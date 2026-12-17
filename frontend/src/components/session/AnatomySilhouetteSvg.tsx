import type { KeyboardEvent } from 'react';
import { MUSCLE_CATALOG, type AnatomyView } from '@yoga/shared';

export interface ActiveMuscleHighlight {
  involvementRole: 'primary' | 'secondary';
}

export interface AnatomySilhouetteSvgProps {
  view: AnatomyView;
  highlightsById: ReadonlyMap<string, ActiveMuscleHighlight>;
  selectedMuscleId: string | null;
  onSelectMuscle: (muscleId: string) => void;
  depthIntensity: number; // 0.35 .. 1.0
  reducedMotion: boolean;
}

interface RegionShapeDef {
  id: string;
  paths: string[];
}

const FRONT_REGIONS: readonly RegionShapeDef[] = [
  {
    id: 'trapezius_upper',
    paths: ['M88,68 L62,78 L72,88 L95,78 Z', 'M132,68 L158,78 L148,88 L125,78 Z'],
  },
  {
    id: 'deltoids',
    paths: [
      'M54,82 C44,92 44,112 56,120 C65,112 68,94 65,80 Z',
      'M166,82 C176,92 176,112 164,120 C155,112 152,94 155,80 Z',
    ],
  },
  {
    id: 'serratus_anterior',
    paths: ['M69,122 L77,154 L86,148 L80,118 Z', 'M151,122 L143,154 L134,148 L140,118 Z'],
  },
  {
    id: 'diaphragm_respiratory',
    paths: ['M82,118 C96,108 124,108 138,118 C134,132 124,138 110,138 C96,138 86,132 82,118 Z'],
  },
  {
    id: 'rectus_abdominis',
    paths: ['M95,134 L125,134 L123,196 L97,196 Z'],
  },
  {
    id: 'core_transverse',
    paths: ['M84,154 L95,154 L95,192 L84,186 Z', 'M125,154 L136,154 L136,186 L125,192 Z'],
  },
  {
    id: 'obliques',
    paths: ['M74,150 L84,156 L84,196 L73,188 Z', 'M146,150 L136,156 L136,196 L147,188 Z'],
  },
  {
    id: 'hip_flexors',
    paths: ['M77,196 L98,200 L94,226 L75,216 Z', 'M143,196 L122,200 L126,226 L145,216 Z'],
  },
  {
    id: 'quadriceps',
    paths: ['M74,224 L103,228 L100,302 L77,298 Z', 'M146,224 L117,228 L120,302 L143,298 Z'],
  },
];

const BACK_REGIONS: readonly RegionShapeDef[] = [
  {
    id: 'cervical_extensors',
    paths: ['M102,52 L118,52 L120,76 L100,76 Z'],
  },
  {
    id: 'trapezius_upper',
    paths: ['M70,80 L100,74 L120,74 L150,80 L128,108 L92,108 Z'],
  },
  {
    id: 'deltoids',
    paths: [
      'M54,82 C44,92 44,112 56,120 C65,112 68,94 65,80 Z',
      'M166,82 C176,92 176,112 164,120 C155,112 152,94 155,80 Z',
    ],
  },
  {
    id: 'erector_spinae',
    paths: ['M99,108 L121,108 L119,192 L101,192 Z'],
  },
  {
    id: 'latissimus_dorsi',
    paths: ['M72,110 L98,112 L98,176 L76,158 Z', 'M148,110 L122,112 L122,176 L144,158 Z'],
  },
  {
    id: 'gluteus_medius',
    paths: ['M74,188 L92,190 L86,214 L72,208 Z', 'M146,188 L128,190 L134,214 L148,208 Z'],
  },
  {
    id: 'gluteus_maximus',
    paths: [
      'M78,196 C92,194 106,198 108,214 C108,232 94,238 76,228 Z',
      'M142,196 C128,194 114,198 112,214 C112,232 126,238 144,228 Z',
    ],
  },
  {
    id: 'hamstrings',
    paths: ['M76,232 L104,232 L101,302 L79,298 Z', 'M144,232 L116,232 L119,302 L141,298 Z'],
  },
  {
    id: 'calves_gastrocnemius',
    paths: ['M80,316 L101,316 L97,366 L83,366 Z', 'M140,316 L119,316 L123,366 L137,366 Z'],
  },
];

function handleRegionKeyDown(
  event: KeyboardEvent<SVGGElement>,
  muscleId: string,
  onSelect: (id: string) => void
) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onSelect(muscleId);
  }
}

/**
 * Original project-owned front/back anatomical vector diagram authored for AI Yoga Therapy Coach.
 * License: Repository MIT/Project License (no external unlicensed imagery).
 */
export function AnatomySilhouetteSvg({
  view,
  highlightsById,
  selectedMuscleId,
  onSelectMuscle,
  depthIntensity,
  reducedMotion,
}: AnatomySilhouetteSvgProps) {
  const regions = view === 'front' ? FRONT_REGIONS : BACK_REGIONS;
  const clampedOpacity = reducedMotion ? 0.88 : Math.max(0.42, Math.min(1, depthIntensity));

  return (
    <svg
      viewBox="0 0 220 420"
      role="img"
      aria-label={`Human muscle anatomy map (${view} view)`}
      className="mx-auto h-auto max-h-[340px] w-full max-w-[230px] select-none"
    >
      <title>Human Muscle Anatomy Map ({view === 'front' ? 'Front View' : 'Back View'})</title>

      {/* Neutral sanctuary silhouette outline */}
      <g fill="#192D21" stroke="#AA8950" strokeWidth="1.4" strokeOpacity="0.65">
        {/* Head & Neck */}
        <circle cx="110" cy="34" r="19" />
        <path d="M101,51 L119,51 L122,70 L98,70 Z" />
        {/* Torso & Pelvis */}
        <path d="M68,74 L152,74 L147,198 L145,232 L75,232 L73,198 Z" />
        {/* Left & Right Arms */}
        <path d="M64,78 L46,120 L38,176 L49,178 L60,126 L69,92 Z" />
        <path d="M156,78 L174,120 L182,176 L171,178 L160,126 L151,92 Z" />
        {/* Left & Right Legs */}
        <path d="M75,232 L105,232 L99,392 L82,392 Z" />
        <path d="M145,232 L115,232 L121,392 L138,392 Z" />
      </g>

      {/* Clickable & keyboard-navigable anatomical muscle regions */}
      {regions.map((region) => {
        const meta = MUSCLE_CATALOG[region.id];
        if (!meta) return null;

        const active = highlightsById.get(region.id);
        const isSelected = selectedMuscleId === region.id;

        const fillColor = active
          ? active.involvementRole === 'primary'
            ? '#E06D53'
            : '#E5C98F'
          : '#294C36';

        const fillOpacity = active ? clampedOpacity : 0.42;
        const strokeColor = isSelected ? '#FAF6EC' : active ? '#FAF6EC' : '#8F9B8A';
        const strokeWidth = isSelected ? 2.2 : active ? 1.4 : 0.8;
        const roleSummary = active ? ` — ${active.involvementRole} intended focus` : ' — inactive';

        return (
          <g
            key={`${view}-${region.id}`}
            id={`muscle-region-${view}-${region.id}`}
            data-muscle-id={region.id}
            data-role={active?.involvementRole ?? 'inactive'}
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            aria-label={`${meta.nameEn} (${meta.nameTa})${roleSummary}`}
            onClick={() => onSelectMuscle(region.id)}
            onKeyDown={(e) => handleRegionKeyDown(e, region.id, onSelectMuscle)}
            className="cursor-pointer outline-none focus-visible:stroke-[#E9A6B7]"
          >
            {region.paths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill={fillColor}
                fillOpacity={fillOpacity}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                className={reducedMotion ? '' : 'transition-all duration-200'}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
