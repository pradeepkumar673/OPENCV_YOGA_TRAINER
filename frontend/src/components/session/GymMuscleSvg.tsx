import type { AnatomyView } from '@yoga/shared';
import { AbdominalsGroup } from './muscles/AbdominalsGroup';
import { BackGroup } from './muscles/BackGroup';
import { BicepsGroup } from './muscles/BicepsGroup';
import { CalvesGroup } from './muscles/CalvesGroup';
import { ChestGroup } from './muscles/ChestGroup';
import { ForearmsGroup } from './muscles/ForearmsGroup';
import { GlutesGroup } from './muscles/GlutesGroup';
import { HamstringsGroup } from './muscles/HamstringsGroup';
import { ObliquesGroup } from './muscles/ObliquesGroup';
import { QuadricepsGroup } from './muscles/QuadricepsGroup';
import { ShouldersGroup } from './muscles/ShouldersGroup';
import { TrapsGroup } from './muscles/TrapsGroup';
import { TricepsGroup } from './muscles/TricepsGroup';
import type { GymMuscleId } from './muscles/types';
import type { ActiveMuscleHighlight } from './AnatomySilhouetteSvg';

export type DualAnatomyView = AnatomyView | 'both';

const SANA_TO_GYM_MUSCLES: Readonly<Record<string, readonly GymMuscleId[]>> = {
  quadriceps: ['quadriceps'],
  hamstrings: ['hamstrings'],
  gluteus_maximus: ['glutes'],
  gluteus_medius: ['glutes'],
  calves_gastrocnemius: ['calves'],
  rectus_abdominis: ['abdominals'],
  core_transverse: ['abdominals'],
  diaphragm_respiratory: ['abdominals'],
  obliques: ['obliques'],
  erector_spinae: ['back'],
  latissimus_dorsi: ['back'],
  trapezius_upper: ['traps'],
  cervical_extensors: ['traps'],
  deltoids: ['shoulders'],
  serratus_anterior: ['chest'],
  hip_flexors: ['quadriceps', 'abdominals'],
};

const GYM_TO_PREFERRED_SANA: Readonly<Record<GymMuscleId, readonly string[]>> = {
  quadriceps: ['quadriceps', 'hip_flexors'],
  hamstrings: ['hamstrings'],
  glutes: ['gluteus_maximus', 'gluteus_medius'],
  calves: ['calves_gastrocnemius'],
  abdominals: ['core_transverse', 'rectus_abdominis', 'diaphragm_respiratory', 'hip_flexors'],
  obliques: ['obliques'],
  back: ['erector_spinae', 'latissimus_dorsi'],
  traps: ['trapezius_upper', 'cervical_extensors'],
  shoulders: ['deltoids'],
  chest: ['serratus_anterior'],
  biceps: ['deltoids'],
  triceps: ['deltoids'],
  forearms: ['deltoids'],
};

export interface GymMuscleSvgProps {
  view: DualAnatomyView;
  primaryView: AnatomyView;
  highlightsById: ReadonlyMap<string, ActiveMuscleHighlight>;
  selectedMuscleId: string | null;
  depthIntensity: number;
  liveActive: boolean;
  inTargetAlignment: boolean;
  reducedMotion: boolean;
  onSelectMuscle: (muscleId: string) => void;
}

export function GymMuscleSvg({
  view,
  primaryView,
  highlightsById,
  selectedMuscleId,
  depthIntensity,
  liveActive,
  inTargetAlignment,
  reducedMotion,
  onSelectMuscle,
}: GymMuscleSvgProps) {
  const gymRoleMap = new Map<GymMuscleId, 'primary' | 'secondary'>();
  for (const [sanaId, info] of highlightsById.entries()) {
    const mapped = SANA_TO_GYM_MUSCLES[sanaId] ?? [];
    for (const gymId of mapped) {
      const existing = gymRoleMap.get(gymId);
      if (!existing || info.involvementRole === 'primary') {
        gymRoleMap.set(gymId, info.involvementRole);
      }
    }
  }

  const selectedGymIds = new Set<GymMuscleId>(
    selectedMuscleId ? (SANA_TO_GYM_MUSCLES[selectedMuscleId] ?? []) : []
  );

  const getMuscleClasses = (muscle: GymMuscleId): string => {
    const role = gymRoleMap.get(muscle);
    const isSelected = selectedGymIds.has(muscle);
    const transition = reducedMotion ? '' : 'transition-all duration-300';

    if (role === 'primary') {
      const activeColor = liveActive
        ? inTargetAlignment
          ? 'fill-[#C96D61] stroke-[#7B2D24]'
          : 'fill-[#B9A16A] stroke-[#6B5728]'
        : 'fill-[#C96D61]/85 stroke-[#7B2D24]';
      return `${transition} ${activeColor} ${isSelected ? 'stroke-[1.6]' : 'stroke-[0.9]'} ${
        liveActive && !reducedMotion ? 'animate-pulse' : ''
      }`;
    }

    if (role === 'secondary') {
      return `${transition} fill-[#8A9C79] stroke-[#183629] ${
        isSelected ? 'stroke-[1.5]' : 'stroke-[0.8]'
      }`;
    }

    return `${transition} fill-[#284234]/45 stroke-[#10271D]/35 hover:fill-[#8A9C79]/55`;
  };

  const handleToggleMuscle = (gymMuscle: GymMuscleId) => {
    const candidates = GYM_TO_PREFERRED_SANA[gymMuscle] ?? [];
    const activeCandidate = candidates.find((id) => highlightsById.has(id)) ?? candidates[0];
    if (activeCandidate) {
      onSelectMuscle(activeCandidate);
    }
  };

  const viewBox =
    view === 'front' ? '0 0 256 512' : view === 'back' ? '256 0 256 512' : '0 0 512 512';
  const ariaLabel =
    view === 'front'
      ? 'Human muscle anatomy map (front view)'
      : view === 'back'
        ? 'Human muscle anatomy map (back view)'
        : 'Human muscle anatomy map (front view) & (back view)';

  // Preserve accessible keyboard-focusable region targets for screen readers & integration tests
  const accessibleRegions: Array<{ id: string; view: 'front' | 'back'; label: string }> = [
    { id: 'quadriceps', view: 'front', label: 'Quadriceps (Front Thigh)' },
    { id: 'core_transverse', view: 'front', label: 'Deep Postural Core' },
    { id: 'obliques', view: 'front', label: 'Obliques (Side Waist)' },
    { id: 'deltoids', view: 'front', label: 'Deltoids (Shoulders)' },
    { id: 'hamstrings', view: 'back', label: 'Hamstrings (Back Thigh)' },
    { id: 'gluteus_maximus', view: 'back', label: 'Gluteus Maximus' },
    { id: 'erector_spinae', view: 'back', label: 'Spinal Extensors' },
    { id: 'calves_gastrocnemius', view: 'back', label: 'Calves & Ankle Stabilizers' },
  ];

  const stretchOpacity = liveActive
    ? Math.max(0.75, Math.min(1, 0.65 + depthIntensity * 0.35))
    : 0.92;

  return (
    <div className="w-full">
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox={viewBox}
        className="mx-auto h-auto max-h-[340px] w-full select-none"
        style={{ opacity: stretchOpacity }}
      >
        <AbdominalsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <BackGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <BicepsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <CalvesGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <ChestGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <ForearmsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <GlutesGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <HamstringsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <ObliquesGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <QuadricepsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <ShouldersGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <TrapsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />
        <TricepsGroup onToggleMuscle={handleToggleMuscle} getMuscleClasses={getMuscleClasses} />

        {(view === 'both' || view === 'front') && (
          <text
            x="114"
            y="498"
            textAnchor="middle"
            className="fill-[#242923]/70 text-[13px] font-semibold tracking-[0.18em] uppercase"
          >
            FRONT
          </text>
        )}
        {(view === 'both' || view === 'back') && (
          <text
            x="398"
            y="498"
            textAnchor="middle"
            className="fill-[#242923]/70 text-[13px] font-semibold tracking-[0.18em] uppercase"
          >
            BACK
          </text>
        )}

        {/* Accessible keyboard-navigable anchors mapped to SanaMotion muscle IDs */}
        {accessibleRegions
          .filter((region) => region.view === (view === 'both' ? primaryView : view))
          .map((region) => {
            const role = highlightsById.get(region.id)?.involvementRole ?? 'inactive';
            return (
              <g
                key={`${region.view}-${region.id}`}
                id={`muscle-region-${region.view}-${region.id}`}
                role="button"
                tabIndex={0}
                aria-label={region.label}
                data-role={role}
                onClick={() => onSelectMuscle(region.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMuscle(region.id);
                  }
                }}
              >
                <rect x="0" y="0" width="1" height="1" fill="transparent" />
              </g>
            );
          })}
      </svg>
    </div>
  );
}
