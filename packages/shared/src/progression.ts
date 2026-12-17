import { z } from 'zod';
import { DifficultyTierSchema } from './poses.js';

export const PROGRESSION_RULE_VERSION = '1.0.0';

export const SessionStatusSchema = z.enum([
  'in_progress',
  'paused',
  'completed',
  'stopped_safety',
  'abandoned',
]);

export const SessionPoseStatusSchema = z.enum([
  'pending',
  'active',
  'completed',
  'skipped',
  'stopped_safety',
]);

export const SafetyEventTypeSchema = z.enum([
  'red_flag_block',
  'clinician_clearance_block',
  'user_stopped_pain',
  'user_stopped_dizziness',
  'form_safety_pause',
  'low_visibility_pause',
]);

export const SessionPoseSeedInputSchema = z.object({
  poseSlug: z.string().min(1),
  variantSlug: z.string().min(1).nullable().optional(),
  sequenceOrder: z.number().int().min(1),
  phase: z.enum(['warmup', 'main', 'cooldown']),
  plannedSeconds: z.number().int().min(10).max(600),
});

export const StartSessionInputSchema = z.object({
  sessionPlanId: z.string().uuid().optional(),
  timezone: z.string().trim().min(1).max(64).default('UTC'),
  ruleVersion: z.string().trim().min(1).max(32).default(PROGRESSION_RULE_VERSION),
  prePainRating: z.number().int().min(0).max(10).optional(),
  preBodyArea: z.string().trim().max(80).optional(),
  prePainNotes: z.string().trim().max(300).optional(),
  poses: z.array(SessionPoseSeedInputSchema).max(30).optional(),
});

export const SessionPoseOutcomeInputSchema = z.object({
  poseSlug: z.string().min(1),
  variantSlug: z.string().min(1).nullable().optional(),
  sequenceOrder: z.number().int().min(1),
  phase: z.enum(['warmup', 'main', 'cooldown']),
  plannedSeconds: z.number().int().min(10).max(600),
  wallClockSeconds: z.number().int().min(0).max(7200),
  validHoldSeconds: z.number().int().min(0).max(7200),
  status: SessionPoseStatusSchema,
  greenPercent: z.number().min(0).max(100).default(0),
  amberPercent: z.number().min(0).max(100).default(0),
  redPercent: z.number().min(0).max(100).default(0),
  avgAngleDeg: z.number().min(0).max(360).nullable().optional(),
  estimatedDepthRatio: z.number().min(0).max(1).nullable().optional(),
  lowVisibilityRatio: z.number().min(0).max(1).default(0),
});

export const CreateSafetyEventInputSchema = z.object({
  poseSlug: z.string().min(1).optional(),
  eventType: SafetyEventTypeSchema,
  severity: z.enum(['info', 'caution', 'hard_stop']).default('caution'),
  details: z.string().trim().min(2).max(300),
});

export const TransitionSessionInputSchema = z.object({
  status: SessionStatusSchema,
  timezone: z.string().trim().min(1).max(64).default('UTC'),
  ruleVersion: z.string().trim().min(1).max(32).default(PROGRESSION_RULE_VERSION),
  totalWallClockSeconds: z.number().int().min(0).max(14400).default(0),
  totalValidHoldSeconds: z.number().int().min(0).max(14400).default(0),
  trackingCoveragePct: z.number().min(0).max(100).nullable().optional(),
  overallFormScore: z.number().min(0).max(100).nullable().optional(),
  notes: z.string().trim().max(400).optional(),
  poseOutcomes: z.array(SessionPoseOutcomeInputSchema).default([]),
  safetyEvents: z.array(CreateSafetyEventInputSchema).default([]),
  // Explicit user-confirmed post-session pain & symptom check
  postPainCheckConfirmed: z.boolean().optional(),
  postPainRating: z.number().int().min(0).max(10).optional(),
  postBodyArea: z.string().trim().max(80).optional(),
  postPainNotes: z.string().trim().max(300).optional(),
  postWorseningSymptoms: z.boolean().optional(),
});

export const UpdateProgressPreferenceInputSchema = z.object({
  action: z.enum(['keep_current', 'reduce_difficulty']),
  reason: z.string().trim().max(240).optional(),
});

export type StartSessionInput = z.infer<typeof StartSessionInputSchema>;
export type TransitionSessionInput = z.infer<typeof TransitionSessionInputSchema>;
export type CreateSafetyEventInput = z.infer<typeof CreateSafetyEventInputSchema>;
export type SafetyEventType = z.infer<typeof SafetyEventTypeSchema>;
export type UpdateProgressPreferenceInput = z.infer<typeof UpdateProgressPreferenceInputSchema>;

/**
 * Normalizes an IANA timezone string cleanly, falling back to 'UTC' if unsupported.
 */
export function resolveSafeTimezone(rawTimezone?: string): string {
  const candidate = rawTimezone?.trim() || 'UTC';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return 'UTC';
  }
}

/**
 * Converts a UTC Date into a local calendar YYYY-MM-DD key in the target timezone.
 */
export function toLocalDateKey(date: Date, timezone = 'UTC'): string {
  const safeTz = resolveSafeTimezone(timezone);
  // en-CA reliably formats ISO YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const utc = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + deltaDays));
  return utc.toISOString().slice(0, 10);
}

export interface StreakCalculationResult {
  timezoneUsed: string;
  currentStreakDays: number;
  longestStreakDays: number;
  uniqueCompletedDays: number;
  totalCompletedSessions: number;
}

/**
 * Computes daily streaks from completed sessions only.
 * - Ignores in_progress / paused / abandoned / stopped_safety sessions.
 * - Deduplicates multiple completed sessions occurring on the same local calendar day.
 * - Evaluates streak continuity up to today OR yesterday in the user's configured timezone.
 */
export function computeDailyStreak(
  sessions: ReadonlyArray<{ status: string; completedAt: Date | null; startedAt: Date }>,
  options: { timezone?: string; referenceDate?: Date } = {}
): StreakCalculationResult {
  const timezoneUsed = resolveSafeTimezone(options.timezone);
  const referenceDate = options.referenceDate ?? new Date();
  const todayKey = toLocalDateKey(referenceDate, timezoneUsed);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const uniqueDaysSet = new Set<string>();

  for (const s of completedSessions) {
    const stamp = s.completedAt ?? s.startedAt;
    uniqueDaysSet.add(toLocalDateKey(stamp, timezoneUsed));
  }

  const sortedDays = [...uniqueDaysSet].sort();
  if (sortedDays.length === 0) {
    return {
      timezoneUsed,
      currentStreakDays: 0,
      longestStreakDays: 0,
      uniqueCompletedDays: 0,
      totalCompletedSessions: 0,
    };
  }

  // Longest streak scan across ascending unique days
  let longestStreakDays = 1;
  let running = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const expectedNext = addDaysToDateKey(sortedDays[i - 1]!, 1);
    if (sortedDays[i] === expectedNext) {
      running += 1;
      if (running > longestStreakDays) longestStreakDays = running;
    } else {
      running = 1;
    }
  }

  // Current streak must anchor on todayKey or yesterdayKey; if older gap >= 2 days, streak resets to 0
  let currentStreakDays = 0;
  const lastDay = sortedDays[sortedDays.length - 1]!;
  if (lastDay === todayKey || lastDay === yesterdayKey) {
    let cursor = lastDay;
    while (uniqueDaysSet.has(cursor)) {
      currentStreakDays += 1;
      cursor = addDaysToDateKey(cursor, -1);
    }
  }

  return {
    timezoneUsed,
    currentStreakDays,
    longestStreakDays,
    uniqueCompletedDays: sortedDays.length,
    totalCompletedSessions: completedSessions.length,
  };
}

export interface AdaptiveProgressionSessionSample {
  status: z.infer<typeof SessionStatusSchema>;
  trackingCoveragePct: number | null;
  overallFormScore: number | null;
  safetyEventCount: number;
  postWorseningSymptoms: boolean;
  prePainRating: number | null;
  postPainRating: number | null;
}

export interface AdaptiveProgressionDecision {
  ruleVersion: string;
  action: 'step_down_or_rest' | 'hold_or_ease' | 'hold_steady' | 'gentle_step_up';
  previousDifficultyTier: z.infer<typeof DifficultyTierSchema>;
  recommendedDifficultyTier: z.infer<typeof DifficultyTierSchema>;
  progressionLockedBySafety: boolean;
  recommendRestOrReassessment: boolean;
  reason: string;
}

/**
 * Deterministic, conservative adaptive progression rules.
 * Never diagnoses, infers clinical recovery, or pushes intensity upward on pain/low coverage.
 */
export function evaluateAdaptiveProgression(input: {
  currentDifficultyTier: z.infer<typeof DifficultyTierSchema>;
  progressionLockedBySafety: boolean;
  recentSessions: readonly AdaptiveProgressionSessionSample[];
}): AdaptiveProgressionDecision {
  const prevTier = input.currentDifficultyTier;
  const latest = input.recentSessions[0];

  if (!latest) {
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'hold_steady',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: prevTier,
      progressionLockedBySafety: input.progressionLockedBySafety,
      recommendRestOrReassessment: false,
      reason:
        'Rule v1.0.0: No completed sessions yet — starting gently at your configured baseline tier.',
    };
  }

  // 1. Safety interruption or worsening symptoms -> immediate conservative lock / step down
  if (
    latest.status === 'stopped_safety' ||
    latest.safetyEventCount > 0 ||
    latest.postWorseningSymptoms
  ) {
    const steppedDown = prevTier === 'moderate' ? 'gentle' : 'restorative';
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'step_down_or_rest',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: steppedDown,
      progressionLockedBySafety: true,
      recommendRestOrReassessment: true,
      reason:
        'Rule v1.0.0: Self-reported new/worsening symptoms or a safety interruption occurred. Difficulty increases are paused; consider resting and revisiting your intake or clinician guidance.',
    };
  }

  // 2. Rising pain (post > pre) or high self-reported pain (>= 5) blocks upgrades & eases intensity
  const painDelta =
    latest.postPainRating !== null && latest.prePainRating !== null
      ? latest.postPainRating - latest.prePainRating
      : 0;

  if (painDelta > 0 || (latest.postPainRating !== null && latest.postPainRating >= 5)) {
    const easedTier =
      painDelta >= 2 || (latest.postPainRating ?? 0) >= 6
        ? 'restorative'
        : prevTier === 'moderate'
          ? 'gentle'
          : prevTier;
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'hold_or_ease',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: easedTier,
      progressionLockedBySafety: true,
      recommendRestOrReassessment: (latest.postPainRating ?? 0) >= 6,
      reason:
        'Rule v1.0.0: Self-reported discomfort rose or stayed elevated (>= 5/10). Progression stays paused and lighter pacing is suggested.',
    };
  }

  // 3. Only completed sessions with adequate tracking coverage (>= 60%) & form consistency (>= 70%) qualify
  if (
    latest.status !== 'completed' ||
    (latest.trackingCoveragePct ?? 0) < 60 ||
    (latest.overallFormScore ?? 0) < 70
  ) {
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'hold_steady',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: prevTier,
      progressionLockedBySafety: input.progressionLockedBySafety,
      recommendRestOrReassessment: false,
      reason:
        'Rule v1.0.0: Visible tracking coverage (< 60%), consistency (< 70%), or incomplete status kept progression steady rather than stepping up.',
    };
  }

  // 4. Lower pain rating alone never triggers a step-up; require >= 2 repeated stable completed sessions
  const qualifyingRecent = input.recentSessions.slice(0, 2);
  const twoStableSessions =
    qualifyingRecent.length >= 2 &&
    qualifyingRecent.every(
      (s) =>
        s.status === 'completed' &&
        s.safetyEventCount === 0 &&
        !s.postWorseningSymptoms &&
        (s.postPainRating === null || s.postPainRating <= 4) &&
        (s.postPainRating === null ||
          s.prePainRating === null ||
          s.postPainRating <= s.prePainRating) &&
        (s.trackingCoveragePct ?? 0) >= 60 &&
        (s.overallFormScore ?? 0) >= 70
    );

  if (!twoStableSessions) {
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'hold_steady',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: prevTier,
      progressionLockedBySafety: false,
      recommendRestOrReassessment: false,
      reason:
        'Rule v1.0.0: Session metrics look steady. Repeated comfortable sessions are needed before a gentle difficulty step-up.',
    };
  }

  // 5. Small conservative step-up within reviewed pose tiers (restorative -> gentle -> moderate max)
  const nextTier =
    prevTier === 'restorative' ? 'gentle' : prevTier === 'gentle' ? 'moderate' : 'moderate';

  if (nextTier === prevTier) {
    return {
      ruleVersion: PROGRESSION_RULE_VERSION,
      action: 'hold_steady',
      previousDifficultyTier: prevTier,
      recommendedDifficultyTier: prevTier,
      progressionLockedBySafety: false,
      recommendRestOrReassessment: false,
      reason:
        'Rule v1.0.0: Already at conservative maximum routine pacing (moderate) with steady self-reported comfort.',
    };
  }

  return {
    ruleVersion: PROGRESSION_RULE_VERSION,
    action: 'gentle_step_up',
    previousDifficultyTier: prevTier,
    recommendedDifficultyTier: nextTier,
    progressionLockedBySafety: false,
    recommendRestOrReassessment: false,
    reason: `Rule v1.0.0: Two consecutive completed sessions with stable comfort and >= 60% tracking coverage qualify for a gentle step-up (${prevTier} -> ${nextTier}). You may keep or reduce difficulty anytime.`,
  };
}
