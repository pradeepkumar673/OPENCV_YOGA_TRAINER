import type { AiExplainRequest, AiExplainResponse, CreateWellnessReportInput } from '@yoga/shared';
import { apiRequest } from './client';
import { resolveApiBaseUrl } from './healthBase';

export interface GeneratedReportDto {
  id: string;
  userId: string;
  storageBucket: string;
  storageObjectPath: string;
  reportType: string;
  nonDiagnosticDisclaimerAck: boolean;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  expiresAt: string | null;
}

export interface WellnessReportMetricsSnapshotDto {
  periodStart: string;
  periodEnd: string;
  timezone: string;
  displayLabel: string | null;
  generatedAtIso: string;
  appVersion: string;
  completedSessionsCount: number;
  totalSessionsCount: number;
  totalValidHoldSeconds: number;
  totalWallClockSeconds: number;
  weeklyConsistencyPct: number;
  averageValidFormScore: number | null;
  averageTrackingCoveragePct: number | null;
  safetyStoppedSessionCount: number;
  safetyEventCount: number;
  painSummary: {
    totalCheckIns: number;
    preCount: number;
    postCount: number;
    avgPrePain: number | null;
    avgPostPain: number | null;
    minPain: number | null;
    maxPain: number | null;
  };
  safetyHighlights: string[];
}

export interface CreateReportResponse {
  report: GeneratedReportDto;
  metricsSnapshot: WellnessReportMetricsSnapshotDto;
  downloadUrl: string;
}

export async function explainPracticeApi(
  input: AiExplainRequest,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<AiExplainResponse> {
  const res = await apiRequest<{ data: AiExplainResponse }>('/api/ai/explain', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function flagExplanationApi(
  input: {
    explanationId: string;
    reason: 'inaccurate_numbers' | 'unsafe_or_medical_claim' | 'unclear_language' | 'other';
    comment?: string;
  },
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest('/api/ai/feedback', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
}

export async function listReportsApi(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<GeneratedReportDto[]> {
  const res = await apiRequest<{ data: { reports: GeneratedReportDto[] } }>('/api/reports', {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data.reports;
}

export async function generateWellnessPdfApi(
  input: CreateWellnessReportInput,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<CreateReportResponse> {
  const res = await apiRequest<{ data: CreateReportResponse }>('/api/reports/wellness-pdf', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function getReportSignedUrlApi(
  reportId: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<{ report: GeneratedReportDto; downloadUrl: string }> {
  const res = await apiRequest<{ data: { report: GeneratedReportDto; downloadUrl: string } }>(
    `/api/reports/${reportId}`,
    {
      method: 'GET',
      accessToken,
      onUnauthorized,
    }
  );
  return res.data;
}

export async function deleteReportApi(
  reportId: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest(`/api/reports/${reportId}`, {
    method: 'DELETE',
    accessToken,
    onUnauthorized,
  });
}

export async function downloadReportPdfBlob(
  downloadUrl: string,
  accessToken?: string | null
): Promise<Blob> {
  const isAbsolute = /^https?:\/\//i.test(downloadUrl);
  const targetUrl = isAbsolute ? downloadUrl : `${resolveApiBaseUrl()}${downloadUrl}`;
  const headers: Record<string, string> = {};
  if (!isAbsolute && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const response = await fetch(targetUrl, { headers });
  if (!response.ok) {
    throw new Error(`Unable to download PDF (HTTP ${response.status}).`);
  }
  return response.blob();
}
