import type {
  AdaptiveProgressionDecision,
  CreatePainLogInput,
  CreateSafetyEventInput,
  DashboardAnalyticsResult,
  DashboardMetricDefinitions,
  DashboardRange,
  DifficultyTier,
  FormTrendPoint,
  PainLogDto,
  PainTrendPoint,
  SafetyEventType,
  StartSessionInput,
  StreakCalculationResult,
  TransitionSessionInput,
  UpdatePainLogInput,
  UpdateProgressPreferenceInput,
} from '@yoga/shared';
import { apiRequest } from './client';

export interface PersistedSessionPoseDto {
  id: string;
  poseId: string;
  variantId: string | null;
  sequenceOrder: number;
  phase: 'warmup' | 'main' | 'cooldown';
  plannedSeconds: number;
  actualSeconds: number;
  validHoldSeconds: number;
  status: 'pending' | 'active' | 'completed' | 'skipped' | 'stopped_safety';
  pose?: {
    slug: string;
    commonNameEn: string;
    commonNameTa: string;
    sanskritName?: string;
  } | null;
  variant?: {
    slug: string;
    titleEn: string;
  } | null;
  performanceMetrics?: Array<{
    id: string;
    greenPercent: number;
    amberPercent: number;
    redPercent: number;
    avgAngleDeg: number | null;
    estimatedDepthRatio: number | null;
    lowVisibilityRatio: number;
  }>;
}

export interface PersistedSafetyEventDto {
  id: string;
  eventType: SafetyEventType;
  severity: 'info' | 'caution' | 'hard_stop';
  details: string;
  occurredAt: string;
}

export interface PersistedSessionDetail {
  id: string;
  userId: string;
  sessionPlanId: string | null;
  sessionPlanTitle?: string | null;
  status: 'in_progress' | 'paused' | 'completed' | 'stopped_safety' | 'abandoned';
  ruleVersion: string;
  timezone: string;
  startedAt: string;
  endedAt: string | null;
  plannedPoseCount: number;
  completedPoseCount: number;
  totalWallClockSeconds: number;
  totalValidHoldSeconds: number;
  trackingCoveragePct: number | null;
  overallFormScore: number | null;
  postWorseningSymptoms: boolean;
  notes: string | null;
  sessionPoses: PersistedSessionPoseDto[];
  painLogs: PainLogDto[];
  safetyEvents: PersistedSafetyEventDto[];
}

export interface ProgressStateDto {
  id?: string;
  userId: string;
  currentStreakDays: number;
  longestStreakDays: number;
  totalCompletedSessions: number;
  lastSessionAt: string | null;
  currentDifficultyTier: DifficultyTier;
  progressionLockedBySafety: boolean;
  lastAdjustmentReason: string | null;
}

export interface SessionTransitionResponse {
  session: PersistedSessionDetail;
  postPainLog: PainLogDto | null;
  progressState: ProgressStateDto | null;
  streak: StreakCalculationResult;
  progressionDecision: AdaptiveProgressionDecision;
}

export async function startSessionApi(
  input: StartSessionInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PersistedSessionDetail> {
  const res = await apiRequest<{ data: { session: PersistedSessionDetail } }>('/api/sessions', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data.session;
}

export async function transitionSessionApi(
  sessionId: string,
  input: TransitionSessionInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<SessionTransitionResponse> {
  const res = await apiRequest<{ data: SessionTransitionResponse }>(`/api/sessions/${sessionId}`, {
    method: 'PATCH',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function completeSessionApi(
  sessionId: string,
  input: TransitionSessionInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<SessionTransitionResponse> {
  const res = await apiRequest<{ data: SessionTransitionResponse }>(
    `/api/sessions/${sessionId}/complete`,
    {
      method: 'POST',
      body: input,
      accessToken,
      onUnauthorized,
    }
  );
  return res.data;
}

export async function recordSafetyEventApi(
  sessionId: string,
  input: CreateSafetyEventInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest(`/api/sessions/${sessionId}/safety-events`, {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
}

export interface SessionListFilters {
  status?: string;
  from?: string;
  to?: string;
  timezone?: string;
}

export async function listSessionsApi(
  accessToken?: string | null,
  onUnauthorized?: () => void,
  filters?: SessionListFilters
): Promise<{ sessions: PersistedSessionDetail[]; progressState: ProgressStateDto | null }> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.from) params.set('from', filters.from);
  if (filters?.to) params.set('to', filters.to);
  if ((filters?.from || filters?.to) && filters?.timezone) {
    params.set('timezone', filters.timezone);
  }
  const qs = params.toString();
  const path = qs ? `/api/sessions?${qs}` : '/api/sessions';
  const res = await apiRequest<{
    data: { sessions: PersistedSessionDetail[]; progressState: ProgressStateDto | null };
  }>(path, {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function getSessionByIdApi(
  sessionId: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PersistedSessionDetail> {
  const res = await apiRequest<{ data: { session: PersistedSessionDetail } }>(
    `/api/sessions/${sessionId}`,
    {
      method: 'GET',
      accessToken,
      onUnauthorized,
    }
  );
  return res.data.session;
}

export async function deleteSessionApi(
  sessionId: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest(`/api/sessions/${sessionId}`, {
    method: 'DELETE',
    accessToken,
    onUnauthorized,
  });
}

export async function listPainLogsApi(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PainLogDto[]> {
  const res = await apiRequest<{ data: PainLogDto[] }>('/api/pain-logs', {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function createPainLogApi(
  input: CreatePainLogInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PainLogDto> {
  const res = await apiRequest<{ data: PainLogDto }>('/api/pain-logs', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function updatePainLogApi(
  painLogId: string,
  input: UpdatePainLogInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PainLogDto> {
  const res = await apiRequest<{ data: PainLogDto }>(`/api/pain-logs/${painLogId}`, {
    method: 'PATCH',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function deletePainLogApi(
  painLogId: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest(`/api/pain-logs/${painLogId}`, {
    method: 'DELETE',
    accessToken,
    onUnauthorized,
  });
}

export async function updateProgressPreferenceApi(
  input: UpdateProgressPreferenceInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<ProgressStateDto> {
  const res = await apiRequest<{ data: { progressState: ProgressStateDto } }>(
    '/api/progress/preference',
    {
      method: 'PATCH',
      body: input,
      accessToken,
      onUnauthorized,
    }
  );
  return res.data.progressState;
}

export interface DashboardContextDto {
  primaryGoal: string | null;
  selectedConditions: string[];
  currentPainRating: number | null;
  isPregnant: boolean;
  isPostSurgery: boolean;
  clinicianClearanceConfirmed: boolean;
  safetyGateStatus: string;
  safetyGateReasons: string[];
  intakeSubmittedAt: string | null;
  latestPlan: {
    id: string;
    title: string;
    status: string;
    plannerVersion: string;
    targetDurationMin: number;
    actualDurationMin: number;
    blockedReason: string | null;
    createdAt: string;
  } | null;
}

export interface DashboardSummaryResponse {
  analytics: DashboardAnalyticsResult;
  progressState: ProgressStateDto | null;
  context: DashboardContextDto;
}

export interface DashboardTrendsResponse {
  range: DashboardRange;
  timezoneUsed: string;
  painTrend: PainTrendPoint[];
  formTrend: FormTrendPoint[];
  definitions: DashboardMetricDefinitions;
}

export async function fetchDashboardSummaryApi(
  params: { range: DashboardRange; timezone: string },
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<DashboardSummaryResponse> {
  const qs = new URLSearchParams({
    range: params.range,
    timezone: params.timezone,
  }).toString();
  const res = await apiRequest<{ data: DashboardSummaryResponse }>(`/api/progress/summary?${qs}`, {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function fetchDashboardTrendsApi(
  params: { range: DashboardRange; timezone: string },
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<DashboardTrendsResponse> {
  const qs = new URLSearchParams({
    range: params.range,
    timezone: params.timezone,
  }).toString();
  const res = await apiRequest<{ data: DashboardTrendsResponse }>(`/api/progress/trends?${qs}`, {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
}
