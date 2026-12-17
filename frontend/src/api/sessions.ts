import type {
  AdaptiveProgressionDecision,
  CreatePainLogInput,
  CreateSafetyEventInput,
  DifficultyTier,
  PainLogDto,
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

export async function listSessionsApi(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<{ sessions: PersistedSessionDetail[]; progressState: ProgressStateDto | null }> {
  const res = await apiRequest<{
    data: { sessions: PersistedSessionDetail[]; progressState: ProgressStateDto | null };
  }>('/api/sessions', {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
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
