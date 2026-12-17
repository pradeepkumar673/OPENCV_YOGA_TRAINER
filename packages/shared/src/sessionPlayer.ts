import type { PlannedPoseItem } from './planner.js';
import { STARTER_POSE_CATALOG, type PoseDto, type PoseVariantDto } from './poses.js';

export type CorrectionSeverity = 'info' | 'gentle_cue' | 'warning' | 'safety_stop';

export interface CorrectionRuleEntry {
  ruleId: string;
  textEn: string;
  textTa: string;
  severity: CorrectionSeverity;
  cooldownMs: number;
  voicePriority: number; // 1 (lowest) .. 4 (highest)
  visualCueEn: string;
  visualCueTa: string;
}

export const CORRECTION_DICTIONARY: Readonly<Record<string, CorrectionRuleEntry>> = {
  shoulder_level_balance: {
    ruleId: 'shoulder_level_balance',
    textEn: 'Soften both shoulders evenly away from your ears.',
    textTa: 'இரு தோள்களையும் காதுகளிலிருந்து விலக்கி சமமாகத் தளர்த்தவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Level shoulders',
    visualCueTa: 'தோள்களை சமப்படுத்தவும்',
  },
  hip_trunk_angle: {
    ruleId: 'hip_trunk_angle',
    textEn: 'Move your spine gently within comfort without forcing the arch.',
    textTa: 'முதுகை அழுத்தமின்றி மென்மையாக வசதியான அளவில் அசைக்கவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Keep spinal range gentle',
    visualCueTa: 'மென்மையான முதுகு இயக்கம்',
  },
  shoulder_elevation: {
    ruleId: 'shoulder_elevation',
    textEn: 'Raise arms only as high as feels comfortable without shrugging.',
    textTa: 'தோள்களை உயர்த்தாமல் வசதியான அளவு மட்டுமே கைகளை உயர்த்தவும்.',
    severity: 'gentle_cue',
    cooldownMs: 6500,
    voicePriority: 2,
    visualCueEn: 'Comfort-range overhead reach',
    visualCueTa: 'தோள் அழுத்தமின்றி கை உயர்த்தல்',
  },
  torso_upright_alignment: {
    ruleId: 'torso_upright_alignment',
    textEn: 'Lengthen gently upright through the crown without leaning forward.',
    textTa: 'முன்னால் சாயாமல் முதுகை நேராகவும் தளர்வாகவும் வைத்திருக்கவும்.',
    severity: 'warning',
    cooldownMs: 6500,
    voicePriority: 3,
    visualCueEn: 'Center torso upright',
    visualCueTa: 'உடல் மையத்தை நேராக்கவும்',
  },
  wall_hip_hinge: {
    ruleId: 'wall_hip_hinge',
    textEn: 'Bend knees slightly and soften the hinge from your hips.',
    textTa: 'முழங்கால்களை சிறிது மடக்கி இடுப்பிலிருந்து மெதுவாக வளைக்கவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Micro-bend knees at hip hinge',
    visualCueTa: 'இடுப்பு மடிப்பில் மென்மையான முழங்கால்',
  },
  seated_torso_upright: {
    ruleId: 'seated_torso_upright',
    textEn: 'Keep both sitting bones grounded and twist gently from the chest.',
    textTa: 'இரு இடுப்பு எலும்புகளையும் நிலையாக வைத்து மார்பிலிருந்து மெதுவாகத் திருப்பவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Seated upright rotation',
    visualCueTa: 'நேரான இருக்கை சுழற்சி',
  },
  front_knee_bend: {
    ruleId: 'front_knee_bend',
    textEn: 'Keep your front knee comfortably aligned above the ankle, not past toes.',
    textTa: 'முன் முழங்காலைக் கணுக்காலுக்கு மேல் வசதியாக வைத்திருக்கவும்.',
    severity: 'warning',
    cooldownMs: 6000,
    voicePriority: 3,
    visualCueEn: 'Stack front knee over ankle',
    visualCueTa: 'கணுக்காலுக்கு மேல் முழங்கால்',
  },
  pelvis_level_balance: {
    ruleId: 'pelvis_level_balance',
    textEn: 'Keep hips level and hold the wall lightly for steady balance.',
    textTa: 'இடுப்பை சமமாக வைத்து சுவரை மென்மையாகப் பிடித்து சமநிலைப்படுத்தவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Level pelvis with wall support',
    visualCueTa: 'சமநிலையான இடுப்பு நிலை',
  },
  supine_hip_extension: {
    ruleId: 'supine_hip_extension',
    textEn: 'Keep the hip lift low and relaxed without pinching your lower back.',
    textTa: 'கீழ் முதுகில் அழுத்தமின்றி இடுப்பை சிறிதளவு மட்டும் உயர்த்தவும்.',
    severity: 'warning',
    cooldownMs: 6500,
    voicePriority: 3,
    visualCueEn: 'Low relaxed hip lift',
    visualCueTa: 'குறைந்த தளர்வான இடுப்பு உயர்வு',
  },
  seated_knee_comfort: {
    ruleId: 'seated_knee_comfort',
    textEn: 'Lift the foot only within an easy, pain-free knee range.',
    textTa: 'வலியின்றி வசதியான அளவு மட்டுமே காலை உயர்த்தவும்.',
    severity: 'gentle_cue',
    cooldownMs: 7000,
    voicePriority: 2,
    visualCueEn: 'Gentle seated knee motion',
    visualCueTa: 'மென்மையான கால் அசைவு',
  },
  knee_flexion_comfort: {
    ruleId: 'knee_flexion_comfort',
    textEn: 'Keep knee bend shallow or switch to the supported cushion variant.',
    textTa: 'முழங்காலை அதிகம் மடக்காமல் தலையணை ஆதரவு மாற்று நிலையைப் பயன்படுத்தவும்.',
    severity: 'warning',
    cooldownMs: 7000,
    voicePriority: 3,
    visualCueEn: 'Protect knee flexion angle',
    visualCueTa: 'முழங்கால் பாதுகாப்பு வளைவு',
  },
  shoulder_relaxation: {
    ruleId: 'shoulder_relaxation',
    textEn: 'Let your shoulders drop heavy toward the floor and slow your exhale.',
    textTa: 'தோள்களைத் தளர்த்தி மூச்சை மெதுவாகவும் ஆழமாகவும் விடவும்.',
    severity: 'info',
    cooldownMs: 9000,
    voicePriority: 1,
    visualCueEn: 'Relax shoulders and breath',
    visualCueTa: 'தோள் மற்றும் மூச்சு தளர்வு',
  },
  tracking_low_visibility: {
    ruleId: 'tracking_low_visibility',
    textEn: 'Tracking paused briefly. Ensure full body is clearly lit inside the frame.',
    textTa: 'கேமரா தெளிவு குறைந்துள்ளது. முழு உடலும் வெளிச்சத்தில் தெரியுமாறு நிற்கவும்.',
    severity: 'info',
    cooldownMs: 10000,
    voicePriority: 1,
    visualCueEn: 'Adjust lighting or camera view',
    visualCueTa: 'வெளிச்சம் மற்றும் கேமராவைச் சரிசெய்யவும்',
  },
  safety_interruption: {
    ruleId: 'safety_interruption',
    textEn: 'Practice paused safely. Rest calmly and stop if discomfort continues.',
    textTa: 'பயிற்சி பாதுகாப்பாக நிறுத்தப்பட்டது. சிறிது ஓய்வெடுக்கவும்.',
    severity: 'safety_stop',
    cooldownMs: 2500,
    voicePriority: 4,
    visualCueEn: 'Safety pause active',
    visualCueTa: 'பாதுகாப்பு இடைநிறுத்தம்',
  },
  variant_switched: {
    ruleId: 'variant_switched',
    textEn: 'Switched to the gentler variant. Timer reset calmly for your comfort.',
    textTa: 'எளிய மாற்று நிலைக்கு மாற்றப்பட்டது. நேரம் அமைதியாக மீட்டமைக்கப்பட்டது.',
    severity: 'info',
    cooldownMs: 1500,
    voicePriority: 3,
    visualCueEn: 'Gentler variant active',
    visualCueTa: 'எளிய மாற்று நிலை செயலில்',
  },
};

export function lookupCorrectionRule(ruleId: string): CorrectionRuleEntry {
  return (
    CORRECTION_DICTIONARY[ruleId] ?? {
      ruleId,
      textEn: 'Adjust alignment gently within your comfortable range.',
      textTa: 'உங்கள் வசதியான அளவில் தோரணையை மெதுவாகச் சரிசெய்யவும்.',
      severity: 'gentle_cue',
      cooldownMs: 7000,
      voicePriority: 2,
      visualCueEn: 'Adjust gently',
      visualCueTa: 'மெதுவாகச் சரிசெய்யவும்',
    }
  );
}

export interface QueuedCorrectionEvent {
  ruleId: string;
  entry: CorrectionRuleEntry;
  enqueuedAtMs: number;
}

export interface CorrectionQueueDispatch {
  dispatched: QueuedCorrectionEvent | null;
  activeCaption: CorrectionRuleEntry | null;
  shouldCancelPrevious: boolean;
}

export class CorrectionQueueController {
  private readonly minUtteranceGapMs: number;
  private readonly lastSpokenAtByRule = new Map<string, number>();
  private pending: QueuedCorrectionEvent[] = [];
  private activeUntilMs = 0;
  private activeCaption: CorrectionRuleEntry | null = null;
  private lastGlobalDispatchMs = -Infinity;

  constructor(options: { minUtteranceGapMs?: number } = {}) {
    this.minUtteranceGapMs = Math.max(800, options.minUtteranceGapMs ?? 2400);
  }

  enqueue(ruleId: string, nowMs: number): CorrectionQueueDispatch {
    const entry = lookupCorrectionRule(ruleId);
    const lastForRule = this.lastSpokenAtByRule.get(ruleId) ?? -Infinity;
    const isInterrupt = entry.severity === 'safety_stop';

    // Deduplicate and honor per-rule cooldown unless urgent safety interruption
    if (!isInterrupt && nowMs - lastForRule < entry.cooldownMs) {
      return {
        dispatched: null,
        activeCaption: this.activeCaption,
        shouldCancelPrevious: false,
      };
    }

    const alreadyQueued = this.pending.find((p) => p.ruleId === ruleId);
    if (!alreadyQueued) {
      this.pending.push({ ruleId, entry, enqueuedAtMs: nowMs });
      // Keep highest priority first, FIFO on tie
      this.pending.sort((a, b) => b.entry.voicePriority - a.entry.voicePriority);
    }

    return this.pump(nowMs, isInterrupt);
  }

  pump(nowMs: number, forcePreempt = false): CorrectionQueueDispatch {
    if (this.pending.length === 0) {
      return {
        dispatched: null,
        activeCaption: this.activeCaption,
        shouldCancelPrevious: false,
      };
    }

    const top = this.pending[0]!;
    const isSpeaking = nowMs < this.activeUntilMs;
    const gapElapsed = nowMs - this.lastGlobalDispatchMs >= this.minUtteranceGapMs;

    if (!forcePreempt && (isSpeaking || !gapElapsed)) {
      return {
        dispatched: null,
        activeCaption: this.activeCaption,
        shouldCancelPrevious: false,
      };
    }

    // Re-check per-rule cooldown before dispatching queued item
    if (!forcePreempt) {
      const lastForRule = this.lastSpokenAtByRule.get(top.ruleId) ?? -Infinity;
      if (nowMs - lastForRule < top.entry.cooldownMs) {
        this.pending.shift();
        return this.pump(nowMs, false);
      }
    }

    this.pending.shift();
    this.lastSpokenAtByRule.set(top.ruleId, nowMs);
    this.lastGlobalDispatchMs = nowMs;
    this.activeUntilMs = nowMs + 3200;
    this.activeCaption = top.entry;

    return {
      dispatched: top,
      activeCaption: top.entry,
      shouldCancelPrevious: forcePreempt && isSpeaking,
    };
  }

  markSpeechEnded(nowMs: number): CorrectionQueueDispatch {
    this.activeUntilMs = nowMs;
    return this.pump(nowMs, false);
  }

  clearAll(): { shouldCancelPrevious: boolean } {
    const hadActive = this.pending.length > 0 || this.activeCaption !== null;
    this.pending = [];
    this.activeUntilMs = 0;
    this.activeCaption = null;
    return { shouldCancelPrevious: hadActive };
  }

  getActiveCaption(): CorrectionRuleEntry | null {
    return this.activeCaption;
  }

  getPendingCount(): number {
    return this.pending.length;
  }
}

export interface GuidedSessionPoseSlot {
  sequenceOrder: number;
  phase: 'warmup' | 'main' | 'cooldown';
  pose: PoseDto;
  plannedHoldSeconds: number;
  restAfterSeconds: number;
  selectedVariant: PoseVariantDto | null;
  blockedVariantSlugs: string[];
  validHoldMs: number;
  wallClockMs: number;
  completed: boolean;
  skipped: boolean;
}

export type GuidedSessionStatus =
  'ready' | 'running' | 'paused' | 'resting' | 'completed' | 'stopped';

export interface GuidedSessionSnapshot {
  sessionTitle: string;
  status: GuidedSessionStatus;
  currentIndex: number;
  totalPoses: number;
  currentSlot: GuidedSessionPoseSlot;
  poseRemainingSeconds: number;
  totalValidHoldMs: number;
  totalWallClockMs: number;
  restRemainingMs: number;
  progressPct: number;
  slots: GuidedSessionPoseSlot[];
}

export function buildDefaultGuidedSlots(): GuidedSessionPoseSlot[] {
  const catalogBySlug = new Map(STARTER_POSE_CATALOG.map((p) => [p.slug, p]));
  const starterSlugs = [
    'tadasana-mountain',
    'sukhasana-neck-shoulder-release',
    'urdhva-hastasana-gentle',
    'shavasana-breath-awareness',
  ];

  const chosen = starterSlugs
    .map((s) => catalogBySlug.get(s))
    .filter((p): p is PoseDto => Boolean(p));

  return chosen.map((pose, idx) => ({
    sequenceOrder: idx + 1,
    phase:
      pose.category === 'warmup' ? 'warmup' : pose.category === 'cooldown' ? 'cooldown' : 'main',
    pose,
    plannedHoldSeconds: Math.min(60, pose.defaultDurationSeconds),
    restAfterSeconds: idx < chosen.length - 1 ? 10 : 0,
    selectedVariant: null,
    blockedVariantSlugs: [],
    validHoldMs: 0,
    wallClockMs: 0,
    completed: false,
    skipped: false,
  }));
}

export function slotsFromPlannedItems(
  items: readonly PlannedPoseItem[],
  catalog: readonly PoseDto[] = STARTER_POSE_CATALOG
): GuidedSessionPoseSlot[] {
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const slots: GuidedSessionPoseSlot[] = [];

  for (const item of items) {
    const pose = bySlug.get(item.poseSlug);
    if (!pose) continue;
    const selectedVariant = item.selectedVariant
      ? (pose.variants.find((v) => v.slug === item.selectedVariant?.slug) ?? null)
      : null;

    slots.push({
      sequenceOrder: item.sequenceOrder,
      phase: item.phase,
      pose,
      plannedHoldSeconds: item.plannedSeconds,
      restAfterSeconds: item.restAfterSeconds,
      selectedVariant,
      blockedVariantSlugs: [],
      validHoldMs: 0,
      wallClockMs: 0,
      completed: false,
      skipped: false,
    });
  }

  return slots.length > 0 ? slots : buildDefaultGuidedSlots();
}

export class GuidedSessionController {
  private readonly sessionTitle: string;
  private status: GuidedSessionStatus = 'ready';
  private slots: GuidedSessionPoseSlot[];
  private currentIndex = 0;
  private restRemainingMs = 0;

  constructor(options: { title?: string; slots?: GuidedSessionPoseSlot[] } = {}) {
    this.sessionTitle = options.title ?? 'Guided Sanctuary Routine';
    this.slots =
      options.slots && options.slots.length > 0
        ? options.slots.map((s) => ({ ...s }))
        : buildDefaultGuidedSlots();
  }

  start(): GuidedSessionSnapshot {
    if (this.status === 'ready' || this.status === 'paused') {
      this.status = 'running';
    }
    return this.getSnapshot();
  }

  pause(): GuidedSessionSnapshot {
    if (this.status === 'running' || this.status === 'resting') {
      this.status = 'paused';
    }
    return this.getSnapshot();
  }

  resume(): GuidedSessionSnapshot {
    if (this.status === 'paused' || this.status === 'ready') {
      this.status = this.restRemainingMs > 0 ? 'resting' : 'running';
    }
    return this.getSnapshot();
  }

  stop(): GuidedSessionSnapshot {
    this.status = 'stopped';
    this.restRemainingMs = 0;
    return this.getSnapshot();
  }

  tick(
    deltaMs: number,
    canAccumulateValidHold: boolean
  ): {
    snapshot: GuidedSessionSnapshot;
    poseChanged: boolean;
    sessionCompleted: boolean;
  } {
    const dt = Math.max(0, Math.min(1000, deltaMs));
    let poseChanged = false;
    let sessionCompleted = false;

    if (this.status !== 'running' && this.status !== 'resting') {
      return { snapshot: this.getSnapshot(), poseChanged, sessionCompleted };
    }

    const slot = this.slots[this.currentIndex]!;
    slot.wallClockMs += dt;

    if (this.status === 'resting') {
      this.restRemainingMs = Math.max(0, this.restRemainingMs - dt);
      if (this.restRemainingMs === 0) {
        if (this.currentIndex < this.slots.length - 1) {
          this.currentIndex += 1;
          this.status = 'running';
          poseChanged = true;
        } else {
          this.status = 'completed';
          sessionCompleted = true;
        }
      }
      return { snapshot: this.getSnapshot(), poseChanged, sessionCompleted };
    }

    // Actual valid hold duration increases ONLY when Step 07 tracking & form gate allows it
    if (canAccumulateValidHold) {
      slot.validHoldMs += dt;
      if (slot.validHoldMs >= slot.plannedHoldSeconds * 1000) {
        slot.completed = true;
        if (this.currentIndex >= this.slots.length - 1) {
          this.status = 'completed';
          sessionCompleted = true;
        } else if (slot.restAfterSeconds > 0) {
          this.status = 'resting';
          this.restRemainingMs = slot.restAfterSeconds * 1000;
        } else {
          this.currentIndex += 1;
          poseChanged = true;
        }
      }
    }

    return { snapshot: this.getSnapshot(), poseChanged, sessionCompleted };
  }

  skipPose(): { snapshot: GuidedSessionSnapshot; poseChanged: boolean } {
    if (this.status === 'stopped' || this.status === 'completed') {
      return { snapshot: this.getSnapshot(), poseChanged: false };
    }

    this.slots[this.currentIndex]!.skipped = true;
    this.restRemainingMs = 0;

    if (this.currentIndex < this.slots.length - 1) {
      this.currentIndex += 1;
      this.status = this.status === 'paused' ? 'paused' : 'running';
      return { snapshot: this.getSnapshot(), poseChanged: true };
    }

    this.status = 'completed';
    return { snapshot: this.getSnapshot(), poseChanged: true };
  }

  nextPose(): { snapshot: GuidedSessionSnapshot; poseChanged: boolean } {
    if (this.currentIndex >= this.slots.length - 1) {
      return { snapshot: this.getSnapshot(), poseChanged: false };
    }
    this.restRemainingMs = 0;
    this.currentIndex += 1;
    if (this.status === 'resting') this.status = 'running';
    return { snapshot: this.getSnapshot(), poseChanged: true };
  }

  previousPose(): { snapshot: GuidedSessionSnapshot; poseChanged: boolean } {
    if (this.currentIndex <= 0) {
      return { snapshot: this.getSnapshot(), poseChanged: false };
    }
    this.restRemainingMs = 0;
    this.currentIndex -= 1;
    if (this.status === 'resting') this.status = 'running';
    return { snapshot: this.getSnapshot(), poseChanged: true };
  }

  switchVariant(variantSlug: string | null): {
    switched: boolean;
    reason?: string;
    snapshot: GuidedSessionSnapshot;
  } {
    const slot = this.slots[this.currentIndex]!;
    if (variantSlug === null) {
      slot.selectedVariant = null;
      slot.validHoldMs = 0;
      slot.completed = false;
      return { switched: true, snapshot: this.getSnapshot() };
    }

    if (slot.blockedVariantSlugs.includes(variantSlug)) {
      return {
        switched: false,
        reason: 'This variant is blocked by your active safety/condition profile.',
        snapshot: this.getSnapshot(),
      };
    }

    const found = slot.pose.variants.find((v) => v.slug === variantSlug);
    if (!found) {
      return {
        switched: false,
        reason: 'Selected easier variant does not belong to the active pose.',
        snapshot: this.getSnapshot(),
      };
    }

    slot.selectedVariant = found;
    slot.validHoldMs = 0;
    slot.completed = false;
    return { switched: true, snapshot: this.getSnapshot() };
  }

  getSnapshot(): GuidedSessionSnapshot {
    const currentSlot = this.slots[this.currentIndex]!;
    const totalValidHoldMs = this.slots.reduce((s, slot) => s + slot.validHoldMs, 0);
    const totalWallClockMs = this.slots.reduce((s, slot) => s + slot.wallClockMs, 0);
    const totalPlannedMs = this.slots.reduce((s, slot) => s + slot.plannedHoldSeconds * 1000, 0);
    const poseRemainingSeconds = Math.max(
      0,
      Math.ceil((currentSlot.plannedHoldSeconds * 1000 - currentSlot.validHoldMs) / 1000)
    );
    const progressPct =
      totalPlannedMs > 0 ? Math.min(100, Math.round((totalValidHoldMs / totalPlannedMs) * 100)) : 0;

    return {
      sessionTitle: this.sessionTitle,
      status: this.status,
      currentIndex: this.currentIndex,
      totalPoses: this.slots.length,
      currentSlot: { ...currentSlot },
      poseRemainingSeconds,
      totalValidHoldMs: Math.round(totalValidHoldMs),
      totalWallClockMs: Math.round(totalWallClockMs),
      restRemainingMs: Math.round(this.restRemainingMs),
      progressPct,
      slots: this.slots.map((s) => ({ ...s })),
    };
  }
}
