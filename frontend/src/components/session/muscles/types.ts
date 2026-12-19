export type GymMuscleId =
  | 'abdominals'
  | 'back'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'forearms'
  | 'glutes'
  | 'hamstrings'
  | 'obliques'
  | 'quadriceps'
  | 'shoulders'
  | 'traps'
  | 'triceps';

export interface MuscleGroupProps {
  onToggleMuscle: (muscle: GymMuscleId) => void;
  getMuscleClasses: (muscle: GymMuscleId) => string;
}
