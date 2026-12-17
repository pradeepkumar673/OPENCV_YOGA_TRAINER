import { HealthResponseSchema, type HealthResponse } from '@yoga/shared';

export function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '';
}

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const baseUrl = resolveApiBaseUrl();
  const url = `${baseUrl}/api/health`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Health check failed with HTTP ${response.status}`);
  }

  const json: unknown = await response.json();
  return HealthResponseSchema.parse(json);
}
