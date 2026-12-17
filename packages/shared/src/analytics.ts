import { z } from 'zod';
import {
  computeDailyStreak,
  resolveSafeTimezone,
  SessionStatusSchema,
  toLocalDateKey,
} from './progression.js';

export const DashboardRangeSchema = z.enum(['7d', '30d', '90d', 'all']);
export type DashboardRange = z.infer<typeof DashboardRangeSchema>;

export const DashboardQuerySchema = z.object({
  range: DashboardRangeSchema.default('30d'),
  timezone: z.string().trim().min(1).max(64).default('UTC'),
});

export const SessionFilterQuerySchema = z.object({
  status: SessionStatusSchema.optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD start date.')
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD end date.')
    .optional(),
  timezone: z.string().trim().min(1).max(64).default('UTC'),
});

export interface AnalyticsSessionInput {
  id: string;
  status: z.infer<typeof SessionStatusSchema>;
  startedAt: Date | string;
  endedAt: Date | string | null;
  timezone: string;
  plannedPoseCount: number;
  completedPoseCount: number;
  totalWallClockSeconds: number;
  totalValidHoldSeconds: number;
  trackingCoveragePct: number | null;
  overallFormScore: number | null;
  postWorseningSymptoms: boolean;
  safetyEventCount: number;
}

export interface AnalyticsPainLogInput {
  id: string;
  sessionId: string | null;
  timing: 'pre_session' | 'post_session' | 'check_in';
  painRating: number;
  bodyArea: string | null;
  loggedAt: Date | string;
}

export interface PainTrendPoint {
  dateKey: string;
  prePainRating: number | null;
  postPainRating: number | null;
  checkInPainRating: number | null;
  preSampleCount: number;
  postSampleCount: number;
  checkInSampleCount: number;
  totalEntries: number;
}

export interface FormTrendPoint {
  sessionId: string;
  dateKey: string;
  label: string;
  startedAt: string;
  status: z.infer<typeof SessionStatusSchema>;
  overallFormScore: number | null;
  trackingCoveragePct: number | null;
  validHoldSeconds: number;
  wallClockSeconds: number;
  hadSafetyInterruption: boolean;
}

export interface RecentSessionItem {
  id: string;
  status: z.infer<typeof SessionStatusSchema>;
  startedAt: string;
  totalValidHoldSeconds: number;
  totalWallClockSeconds: number;
  trackingCoveragePct: number | null;
  overallFormScore: number | null;
  completedPoseCount: number;
  plannedPoseCount: number;
  safetyEventCount: number;
}

export interface DashboardMetricDefinitions {
  weeklyConsistency: string;
  averageValidFormScore: string;
  averageTrackingCoverage: string;
  painTrend: string;
  formTrendMissingData: string;
}

export const DASHBOARD_METRIC_DEFINITIONS: DashboardMetricDefinitions = {
  weeklyConsistency:
    'Percentage of the last 7 local calendar days with at least one completed session.',
  averageValidFormScore:
    'Mean descriptive alignment consistency (%) across sessions with valid tracking samples in range; N/A when no samples exist.',
  averageTrackingCoverage:
    'Mean camera framing & visible-landmark coverage (%) across tracked sessions in range; N/A when unavailable.',
  painTrend:
    'User-entered 0–10 self-reported ratings grouped by local date. Displays descriptive check-ins only and does not imply clinical causality or recovery.',
  formTrendMissingData:
    'Sessions missing coverage or form scores remain null and leave explicit gaps rather than interpolated connecting lines.',
};

export interface DashboardAnalyticsResult {
  range: DashboardRange;
  timezoneUsed: string;
  overview: {
    completedSessionsCount: number;
    totalSessionsCount: number;
    activeDaysLast7: number;
    weeklyConsistencyPct: number;
    currentStreakDays: number;
    longestStreakDays: number;
    averageValidFormScore: number | null;
    formScoreSampleCount: number;
    averageTrackingCoveragePct: number | null;
    coverageSampleCount: number;
    totalValidHoldSeconds: number;
    totalPracticeWallClockSeconds: number;
    safetyEventCount: number;
    safetyStoppedSessionCount: number;
  };
  painTrend: PainTrendPoint[];
  formTrend: FormTrendPoint[];
  recentActivity: RecentSessionItem[];
  definitions: DashboardMetricDefinitions;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function cutoffDateKeyForRange(range: DashboardRange, todayKey: string): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 6 : range === '30d' ? 29 : 89;
  return shiftDateKey(todayKey, -days);
}

export function computeDashboardAnalytics(input: {
  sessions: readonly AnalyticsSessionInput[];
  painLogs: readonly AnalyticsPainLogInput[];
  range?: DashboardRange;
  timezone?: string;
  referenceDate?: Date;
}): DashboardAnalyticsResult {
  const range = input.range ?? '30d';
  const timezoneUsed = resolveSafeTimezone(input.timezone);
  const referenceDate = input.referenceDate ?? new Date();
  const todayKey = toLocalDateKey(referenceDate, timezoneUsed);
  const cutoffKey = cutoffDateKeyForRange(range, todayKey);
  const sevenDayCutoffKey = shiftDateKey(todayKey, -6);

  // Compute streaks across ALL non-deleted sessions so a multi-week streak stays accurate even on 7d filter
  const streak = computeDailyStreak(
    input.sessions.map((s) => ({
      status: s.status,
      startedAt: toDate(s.startedAt),
      completedAt: s.endedAt ? toDate(s.endedAt) : toDate(s.startedAt),
    })),
    { timezone: timezoneUsed, referenceDate }
  );

  // Active completed days in trailing 7 calendar days
  const activeDaysLast7Set = new Set<string>();
  for (const s of input.sessions) {
    if (s.status !== 'completed') continue;
    const key = toLocalDateKey(s.endedAt ? toDate(s.endedAt) : toDate(s.startedAt), timezoneUsed);
    if (key >= sevenDayCutoffKey && key <= todayKey) {
      activeDaysLast7Set.add(key);
    }
  }
  const activeDaysLast7 = activeDaysLast7Set.size;
  const weeklyConsistencyPct = Math.round((activeDaysLast7 / 7) * 1000) / 10;

  // Range-filtered sessions sorted ascending for charts, descending for recentActivity
  const sessionsInRange = input.sessions
    .map((s) => {
      const started = toDate(s.startedAt);
      const dateKey = toLocalDateKey(started, timezoneUsed);
      return { raw: s, started, dateKey };
    })
    .filter((item) => (cutoffKey ? item.dateKey >= cutoffKey && item.dateKey <= todayKey : true))
    .sort((a, b) => a.started.getTime() - b.started.getTime());

  let completedSessionsCount = 0;
  let totalValidHoldSeconds = 0;
  let totalPracticeWallClockSeconds = 0;
  let safetyEventCount = 0;
  let safetyStoppedSessionCount = 0;
  let formScoreSum = 0;
  let formScoreSampleCount = 0;
  let coverageSum = 0;
  let coverageSampleCount = 0;

  const dayCounts = new Map<string, number>();

  const formTrend: FormTrendPoint[] = sessionsInRange.map(({ raw, started, dateKey }) => {
    if (raw.status === 'completed') completedSessionsCount += 1;
    if (raw.status === 'stopped_safety') safetyStoppedSessionCount += 1;
    safetyEventCount += raw.safetyEventCount;
    totalValidHoldSeconds += raw.totalValidHoldSeconds;
    totalPracticeWallClockSeconds += raw.totalWallClockSeconds;

    if (typeof raw.overallFormScore === 'number') {
      formScoreSum += raw.overallFormScore;
      formScoreSampleCount += 1;
    }
    if (typeof raw.trackingCoveragePct === 'number') {
      coverageSum += raw.trackingCoveragePct;
      coverageSampleCount += 1;
    }

    const seqOnDay = (dayCounts.get(dateKey) ?? 0) + 1;
    dayCounts.set(dateKey, seqOnDay);

    return {
      sessionId: raw.id,
      dateKey,
      label: seqOnDay > 1 ? `${dateKey} (#${seqOnDay})` : dateKey,
      startedAt: started.toISOString(),
      status: raw.status,
      overallFormScore: raw.overallFormScore,
      trackingCoveragePct: raw.trackingCoveragePct,
      validHoldSeconds: raw.totalValidHoldSeconds,
      wallClockSeconds: raw.totalWallClockSeconds,
      hadSafetyInterruption: raw.status === 'stopped_safety' || raw.safetyEventCount > 0,
    };
  });

  const averageValidFormScore =
    formScoreSampleCount > 0 ? Math.round((formScoreSum / formScoreSampleCount) * 10) / 10 : null;
  const averageTrackingCoveragePct =
    coverageSampleCount > 0 ? Math.round((coverageSum / coverageSampleCount) * 10) / 10 : null;

  // Pain trend grouped by local calendar date in timezoneUsed (user-entered ratings only)
  const painBuckets = new Map<string, { pre: number[]; post: number[]; checkIn: number[] }>();

  for (const log of input.painLogs) {
    const dt = toDate(log.loggedAt);
    const dateKey = toLocalDateKey(dt, timezoneUsed);
    if (cutoffKey && (dateKey < cutoffKey || dateKey > todayKey)) {
      continue;
    }
    let bucket = painBuckets.get(dateKey);
    if (!bucket) {
      bucket = { pre: [], post: [], checkIn: [] };
      painBuckets.set(dateKey, bucket);
    }
    if (log.timing === 'pre_session') bucket.pre.push(log.painRating);
    else if (log.timing === 'post_session') bucket.post.push(log.painRating);
    else bucket.checkIn.push(log.painRating);
  }

  const avgOrNull = (arr: number[]): number | null =>
    arr.length > 0 ? Math.round((arr.reduce((sum, n) => sum + n, 0) / arr.length) * 10) / 10 : null;

  const painTrend: PainTrendPoint[] = [...painBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, bucket]) => ({
      dateKey,
      prePainRating: avgOrNull(bucket.pre),
      postPainRating: avgOrNull(bucket.post),
      checkInPainRating: avgOrNull(bucket.checkIn),
      preSampleCount: bucket.pre.length,
      postSampleCount: bucket.post.length,
      checkInSampleCount: bucket.checkIn.length,
      totalEntries: bucket.pre.length + bucket.post.length + bucket.checkIn.length,
    }));

  const recentActivity: RecentSessionItem[] = [...sessionsInRange]
    .reverse()
    .slice(0, 5)
    .map(({ raw, started }) => ({
      id: raw.id,
      status: raw.status,
      startedAt: started.toISOString(),
      totalValidHoldSeconds: raw.totalValidHoldSeconds,
      totalWallClockSeconds: raw.totalWallClockSeconds,
      trackingCoveragePct: raw.trackingCoveragePct,
      overallFormScore: raw.overallFormScore,
      completedPoseCount: raw.completedPoseCount,
      plannedPoseCount: raw.plannedPoseCount,
      safetyEventCount: raw.safetyEventCount,
    }));

  return {
    range,
    timezoneUsed,
    overview: {
      completedSessionsCount,
      totalSessionsCount: sessionsInRange.length,
      activeDaysLast7,
      weeklyConsistencyPct,
      currentStreakDays: streak.currentStreakDays,
      longestStreakDays: streak.longestStreakDays,
      averageValidFormScore,
      formScoreSampleCount,
      averageTrackingCoveragePct,
      coverageSampleCount,
      totalValidHoldSeconds,
      totalPracticeWallClockSeconds,
      safetyEventCount,
      safetyStoppedSessionCount,
    },
    painTrend,
    formTrend,
    recentActivity,
    definitions: DASHBOARD_METRIC_DEFINITIONS,
  };
}
