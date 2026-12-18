import { CONSENT_VERSIONS } from '@yoga/shared';
import { apiRequest } from './client';
import { resolveApiBaseUrl } from './healthBase';

export interface PrivacyConsentRecordDto {
  id: string;
  consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack';
  consentVersion: string;
  granted: boolean;
  grantedAt: string | null;
  revokedAt: string | null;
  updatedAt: string;
}

export interface PrivacySummaryDto {
  profile: {
    id: string;
    displayName: string;
    preferredLanguage: 'en' | 'ta';
    reducedMotion: boolean;
    highContrast: boolean;
    createdAt: string;
    retentionExpiresAt: string | null;
  };
  consents: PrivacyConsentRecordDto[];
  counts: {
    sessions: number;
    painLogs: number;
    reports: number;
  };
  retentionPolicy: {
    rawCameraVideo: string;
    defaultRetentionSummary: string;
    privateReportSignedUrlExpirySeconds: number;
  };
}

export async function fetchPrivacySummaryApi(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PrivacySummaryDto> {
  const res = await apiRequest<{ data: PrivacySummaryDto }>('/api/privacy/summary', {
    method: 'GET',
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function updatePrivacyConsentApi(
  consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack',
  granted: boolean,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PrivacyConsentRecordDto> {
  const versionMap = {
    camera: CONSENT_VERSIONS.camera,
    data_processing: CONSENT_VERSIONS.dataProcessing,
    clinician_clearance_ack: CONSENT_VERSIONS.clinicianClearanceAck,
  } as const;

  const res = await apiRequest<{ data: PrivacyConsentRecordDto }>('/api/me/consent', {
    method: 'PUT',
    body: {
      consentType,
      granted,
      consentVersion: versionMap[consentType],
    },
    accessToken,
    onUnauthorized,
  });
  return res.data;
}

export async function downloadPrivacyExportBlob(accessToken?: string | null): Promise<Blob> {
  const url = `${resolveApiBaseUrl()}/api/privacy/export`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`Unable to export account data (HTTP ${response.status}).`);
  }
  return response.blob();
}

export async function deleteAccountPrivacyApi(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<void> {
  await apiRequest('/api/privacy/account', {
    method: 'DELETE',
    accessToken,
    onUnauthorized,
  });
}
