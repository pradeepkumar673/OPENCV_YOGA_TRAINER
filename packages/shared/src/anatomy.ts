import type { JointRuleEvaluation } from './biomechanics.js';
import type { PoseDto } from './poses.js';

export type AnatomyView = 'front' | 'back';

export interface MuscleRegionMetadata {
  id: string;
  nameEn: string;
  nameTa: string;
  views: readonly AnatomyView[];
  regionGroup: 'neck_shoulders' | 'spine_back' | 'core_abdomen' | 'hips_glutes' | 'legs';
  plainExplanationEn: string;
  plainExplanationTa: string;
  provenanceNote: string;
}

export const ANATOMY_EMG_LIMITATION_NOTICE =
  'Visual highlights indicate intended muscle focus from posture geometry only. Webcam landmarks cannot measure actual muscle activation (EMG) or internal joint force.';

export const DEPTH_PROXY_LABEL =
  'Estimated Position / Target-Range Proximity (Visual Geometry Proxy — Not EMG Activation)';

export const MUSCLE_CATALOG: Readonly<Record<string, MuscleRegionMetadata>> = {
  trapezius_upper: {
    id: 'trapezius_upper',
    nameEn: 'Upper Trapezius',
    nameTa: 'மேல் தோள் தசை',
    views: ['back', 'front'],
    regionGroup: 'neck_shoulders',
    plainExplanationEn: 'Helps soften and support upper shoulder elevation and neck posture.',
    plainExplanationTa: 'மேல் தோள் மற்றும் கழுத்துப் பகுதியைத் தளர்த்தவும் தாங்கவும் உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  cervical_extensors: {
    id: 'cervical_extensors',
    nameEn: 'Neck Stabilizers',
    nameTa: 'கழுத்து தசைகள்',
    views: ['back'],
    regionGroup: 'neck_shoulders',
    plainExplanationEn: 'Supports gentle upright head alignment during breath and neck releases.',
    plainExplanationTa: 'மென்மையான கழுத்து அசைவின்போது தலையை நேராகத் தாங்க உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  deltoids: {
    id: 'deltoids',
    nameEn: 'Deltoids (Shoulders)',
    nameTa: 'தோள் தசைகள்',
    views: ['front', 'back'],
    regionGroup: 'neck_shoulders',
    plainExplanationEn: 'Guides comfortable arm elevation without shoulder shrugging.',
    plainExplanationTa: 'தோள் அழுத்தமின்றி கைகளை மெதுவாக உயர்த்த உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  serratus_anterior: {
    id: 'serratus_anterior',
    nameEn: 'Rib & Scapular Stabilizers',
    nameTa: 'விலா எலும்பு தசை',
    views: ['front'],
    regionGroup: 'neck_shoulders',
    plainExplanationEn: 'Stabilises the ribcage and shoulder blades during overhead reach.',
    plainExplanationTa: 'கைகளை உயர்த்தும்போது விலா எலும்பு மற்றும் தோள்பட்டையை நிலைநிறுத்துகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  erector_spinae: {
    id: 'erector_spinae',
    nameEn: 'Spinal Extensors',
    nameTa: 'முதுகுத் தசைகள்',
    views: ['back'],
    regionGroup: 'spine_back',
    plainExplanationEn: 'Supports upright spinal length and gentle flexion/extension mobility.',
    plainExplanationTa: 'முதுகெலும்பின் நீட்சி மற்றும் மென்மையான இயக்கத்தைத் தாங்குகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  latissimus_dorsi: {
    id: 'latissimus_dorsi',
    nameEn: 'Upper Back & Lats',
    nameTa: 'மேல் முதுகு தசை',
    views: ['back'],
    regionGroup: 'spine_back',
    plainExplanationEn: 'Broad mid-back muscles lengthening gently in supported forward rest.',
    plainExplanationTa: 'ஆதரவான ஓய்வு நிலைகளில் நடு மற்றும் மேல் முதுகை தளர்த்துகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  rectus_abdominis: {
    id: 'rectus_abdominis',
    nameEn: 'Abdominal Wall',
    nameTa: 'வயிற்றுத் தசை',
    views: ['front'],
    regionGroup: 'core_abdomen',
    plainExplanationEn: 'Provides soft front torso support coordinated with calm exhalation.',
    plainExplanationTa: 'மூச்சு விடும்போது முன்பக்க உடற்பகுதிக்கு மென்மையான ஆதரவு தருகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  core_transverse: {
    id: 'core_transverse',
    nameEn: 'Deep Postural Core',
    nameTa: 'மைய வயிற்றுத் தசை',
    views: ['front'],
    regionGroup: 'core_abdomen',
    plainExplanationEn: 'Gently steadies upright posture and balance without bracing harshly.',
    plainExplanationTa: 'நிற்கும் மற்றும் சமநிலை ஆசனங்களில் உடல் மையத்தை நிலைநிறுத்துகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  obliques: {
    id: 'obliques',
    nameEn: 'Obliques (Side Waist)',
    nameTa: 'பக்க வயிற்றுத் தசைகள்',
    views: ['front'],
    regionGroup: 'core_abdomen',
    plainExplanationEn: 'Guides comfortable upright spinal rotation from the ribcage.',
    plainExplanationTa: 'உட்கார்ந்து மென்மையாகத் திரும்பும் நிலைகளில் பக்கவாட்டு உடலை இயக்குகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  diaphragm_respiratory: {
    id: 'diaphragm_respiratory',
    nameEn: 'Respiratory Diaphragm (Relaxation)',
    nameTa: 'சுவாச தசை தளர்வு',
    views: ['front'],
    regionGroup: 'core_abdomen',
    plainExplanationEn: 'Primary breathing dome encouraging slow, unforced belly-rib expansion.',
    plainExplanationTa: 'அமைதியான ஆழ்ந்த சுவாச இயக்கத்தை ஊக்குவிக்கும் சுவாசத் தசை.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  hip_flexors: {
    id: 'hip_flexors',
    nameEn: 'Anterior Hip Flexors',
    nameTa: 'இடுப்பு இணைப்பு தசை',
    views: ['front'],
    regionGroup: 'hips_glutes',
    plainExplanationEn: 'Lifts thighs gently during seated hip and knee mobility.',
    plainExplanationTa: 'நாற்காலியில் அமர்ந்த இடுப்பு அசைவுகளில் காலை மெதுவாக உயர்த்த உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  gluteus_maximus: {
    id: 'gluteus_maximus',
    nameEn: 'Gluteus Maximus',
    nameTa: 'இடுப்பு தசை',
    views: ['back'],
    regionGroup: 'hips_glutes',
    plainExplanationEn: 'Supports gentle hip elevation in low bridge and steady standing.',
    plainExplanationTa: 'எளிய பால நிலை மற்றும் நிற்கும் நிலைகளில் இடுப்பைத் தாங்குகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  gluteus_medius: {
    id: 'gluteus_medius',
    nameEn: 'Hip Abductors (Gluteus Medius)',
    nameTa: 'இடுப்பு பக்க தசை',
    views: ['back'],
    regionGroup: 'hips_glutes',
    plainExplanationEn: 'Keeps pelvis level during wall-supported single-leg balance.',
    plainExplanationTa: 'சுவர் ஆதரவு ஒற்றைக் கால் சமநிலையில் இடுப்பை நேராக வைக்க உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  quadriceps: {
    id: 'quadriceps',
    nameEn: 'Quadriceps (Front Thigh)',
    nameTa: 'முன் தொடை தசை',
    views: ['front'],
    regionGroup: 'legs',
    plainExplanationEn: 'Supports steady standing alignment and controlled knee extension.',
    plainExplanationTa: 'முழங்கால் மற்றும் முன் தொடை நிலைத்தன்மையைப் பராமரிக்க உதவுகிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  hamstrings: {
    id: 'hamstrings',
    nameEn: 'Hamstrings (Back Thigh)',
    nameTa: 'பின் தொடை தசை',
    views: ['back'],
    regionGroup: 'legs',
    plainExplanationEn: 'Lengthens gradually in wall-supported half folds with soft knees.',
    plainExplanationTa: 'பின் தொடைத் தசைகளுக்கு மென்மையான நீட்சியும் ஆதரவும் அளிக்கிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
  calves_gastrocnemius: {
    id: 'calves_gastrocnemius',
    nameEn: 'Calves & Ankle Stabilizers',
    nameTa: 'கெண்டைக்கால் தசை',
    views: ['back'],
    regionGroup: 'legs',
    plainExplanationEn: 'Provides grounded ankle balance in standing and wall poses.',
    plainExplanationTa: 'நிற்கும் நிலைகளில் கணுக்கால் சமநிலைக்கு ஆதரவளிக்கிறது.',
    provenanceNote: 'Original Sanctuary anatomical vector schema v1 (demo educational metadata).',
  },
};

export interface ResolvedPoseMuscle {
  metadata: MuscleRegionMetadata;
  involvementRole: 'primary' | 'secondary';
  poseLabelEn: string;
  poseLabelTa: string;
}

export interface MuscleMappingDiagnosticReport {
  poseSlug: string;
  valid: boolean;
  resolved: ResolvedPoseMuscle[];
  unknownMuscleIds: string[];
  warnings: string[];
}

/**
 * Resolves a pose's muscle mappings against MUSCLE_CATALOG safely.
 * Unknown muscle IDs never crash rendering and are surfaced in diagnostics.
 */
export function resolveAndValidatePoseMuscles(pose: PoseDto): MuscleMappingDiagnosticReport {
  const resolved: ResolvedPoseMuscle[] = [];
  const unknownMuscleIds: string[] = [];
  const warnings: string[] = [];

  for (const item of pose.muscles) {
    const meta = MUSCLE_CATALOG[item.muscleRegionId];
    if (!meta) {
      unknownMuscleIds.push(item.muscleRegionId);
      warnings.push(
        `Pose "${pose.slug}" references unknown muscleRegionId "${item.muscleRegionId}".`
      );
      continue;
    }
    resolved.push({
      metadata: meta,
      involvementRole: item.involvementRole,
      poseLabelEn: item.muscleNameEn,
      poseLabelTa: item.muscleNameTa,
    });
  }

  return {
    poseSlug: pose.slug,
    valid: unknownMuscleIds.length === 0,
    resolved,
    unknownMuscleIds,
    warnings,
  };
}

export function validateCatalogMuscleMappings(catalog: readonly PoseDto[]): {
  allValid: boolean;
  reports: MuscleMappingDiagnosticReport[];
} {
  const reports = catalog.map((pose) => resolveAndValidatePoseMuscles(pose));
  return {
    allValid: reports.every((r) => r.valid),
    reports,
  };
}

export interface PoseDepthProxySnapshot {
  available: boolean;
  smoothedDepth: number | null; // clamped 0.15..1.0 when available
  rawDepth: number | null;
  label: string;
}

export class PoseDepthProxyTracker {
  private smoothedValue: number | null = null;
  private readonly alpha: number;

  constructor(alpha = 0.25) {
    this.alpha = Math.max(0.05, Math.min(0.8, alpha));
  }

  /**
   * Updates ONLY when valid observed joint evaluations exist.
   * When landmarks are invalid or unavailable, refuses to fabricate or update depth!
   */
  update(evaluations: readonly JointRuleEvaluation[]): PoseDepthProxySnapshot {
    const valid = evaluations.filter(
      (ev) => ev.status !== 'unavailable' && ev.smoothedAngleDeg !== null
    );

    if (valid.length === 0) {
      return {
        available: false,
        smoothedDepth: this.smoothedValue,
        rawDepth: null,
        label: DEPTH_PROXY_LABEL,
      };
    }

    let sum = 0;
    for (const ev of valid) {
      const ang = ev.smoothedAngleDeg!;
      const span = Math.max(10, (ev.targetMaxDeg - ev.targetMinDeg) / 2);
      const mid = (ev.targetMinDeg + ev.targetMaxDeg) / 2;
      const dist = Math.abs(ang - mid);
      // 1.0 when centered in target range; tapers down cleanly outside range, clamped [0.15, 1.0]
      const proximity = Math.max(0.15, Math.min(1, 1 - dist / (span * 2.2)));
      sum += proximity;
    }

    const raw = Math.round((sum / valid.length) * 100) / 100;
    this.smoothedValue =
      this.smoothedValue === null
        ? raw
        : Math.round((this.alpha * raw + (1 - this.alpha) * this.smoothedValue) * 100) / 100;

    return {
      available: true,
      smoothedDepth: this.smoothedValue,
      rawDepth: raw,
      label: DEPTH_PROXY_LABEL,
    };
  }

  reset(): void {
    this.smoothedValue = null;
  }
}
