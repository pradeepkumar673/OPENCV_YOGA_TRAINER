import {
  GeneratedPlanSchema,
  type GeneratedPlan,
  type PlanCreateRequest,
  type PlanPreviewRequest,
} from '@yoga/shared';
import { apiRequest } from './client';

export interface SavedSessionPlanRecord {
  id: string;
  title: string;
  plannerVersion: string;
  status: string;
  targetDurationMin: number;
  actualDurationMin: number;
  isDemoSeed: boolean;
  createdAt: string;
}

export async function previewSessionPlan(
  input: Partial<PlanPreviewRequest>,
  accessToken: string,
  onUnauthorized?: () => void
): Promise<GeneratedPlan> {
  const res = await apiRequest<{ data: unknown }>('/api/plans/preview', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return GeneratedPlanSchema.parse(res.data);
}

export async function confirmSessionPlan(
  input: PlanCreateRequest,
  accessToken: string,
  onUnauthorized?: () => void
): Promise<{ plan: SavedSessionPlanRecord; generatedPlan: GeneratedPlan }> {
  const res = await apiRequest<{
    data: { plan: SavedSessionPlanRecord; generatedPlan: unknown };
  }>('/api/plans', {
    method: 'POST',
    body: input,
    accessToken,
    onUnauthorized,
  });
  return {
    plan: res.data.plan,
    generatedPlan: GeneratedPlanSchema.parse(res.data.generatedPlan),
  };
}

export async function listSavedPlans(
  accessToken: string,
  onUnauthorized?: () => void
): Promise<SavedSessionPlanRecord[]> {
  const res = await apiRequest<{ data: { plans: SavedSessionPlanRecord[] } }>('/api/plans', {
    accessToken,
    onUnauthorized,
  });
  return res.data.plans;
}
