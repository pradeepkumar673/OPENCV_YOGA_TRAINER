import {
  HealthConditionDtoSchema,
  PoseDtoSchema,
  STARTER_CONDITIONS,
  STARTER_POSE_CATALOG,
  type DifficultyTier,
  type HealthConditionDto,
  type PoseCategory,
  type PoseDto,
} from '@yoga/shared';
import { apiRequest } from './client';

export interface PoseQueryFilters {
  q?: string;
  category?: PoseCategory | '';
  difficulty?: DifficultyTier | '';
  condition?: string;
}

export interface PoseListResult {
  poses: PoseDto[];
  containsDemoSeedContent: boolean;
  source: 'api' | 'offline_demo_seed';
}

export interface ConditionsListResult {
  conditions: HealthConditionDto[];
  containsDemoSeedContent: boolean;
  source: 'api' | 'offline_demo_seed';
}

function filterDemoPosesLocally(filters: PoseQueryFilters): PoseDto[] {
  const query = filters.q?.trim().toLowerCase();
  return STARTER_POSE_CATALOG.filter((pose) => {
    if (filters.category && pose.category !== filters.category) return false;
    if (filters.difficulty && pose.difficulty !== filters.difficulty) return false;
    if (filters.condition) {
      const rule = pose.conditionRules.find((r) => r.conditionSlug === filters.condition);
      if (rule?.suitability === 'avoid') return false;
    }
    if (query) {
      const haystack = [
        pose.slug,
        pose.sanskritName,
        pose.commonNameEn,
        pose.commonNameTa,
        ...pose.muscles.map((m) => `${m.muscleNameEn} ${m.muscleNameTa}`),
        ...pose.variants.map((v) => `${v.titleEn} ${v.titleTa}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export async function fetchPoses(
  filters: PoseQueryFilters,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PoseListResult> {
  if (!accessToken) {
    return {
      poses: filterDemoPosesLocally(filters),
      containsDemoSeedContent: true,
      source: 'offline_demo_seed',
    };
  }

  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.category) params.set('category', filters.category);
  if (filters.difficulty) params.set('difficulty', filters.difficulty);
  if (filters.condition) params.set('condition', filters.condition);

  const qs = params.toString();
  const res = await apiRequest<{
    data: { poses: unknown[]; containsDemoSeedContent: boolean };
  }>(`/api/poses${qs ? `?${qs}` : ''}`, { accessToken, onUnauthorized });

  return {
    poses: res.data.poses.map((p) => PoseDtoSchema.parse(p)),
    containsDemoSeedContent: res.data.containsDemoSeedContent,
    source: 'api',
  };
}

export async function fetchPoseDetail(
  slug: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<PoseDto> {
  if (!accessToken) {
    const found = STARTER_POSE_CATALOG.find((p) => p.slug === slug);
    if (!found) {
      throw new Error(`Pose "${slug}" was not found.`);
    }
    return found;
  }

  const res = await apiRequest<{ data: { pose: unknown } }>(
    `/api/poses/${encodeURIComponent(slug)}`,
    { accessToken, onUnauthorized }
  );
  return PoseDtoSchema.parse(res.data.pose);
}

export async function fetchConditions(
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<ConditionsListResult> {
  if (!accessToken) {
    return {
      conditions: [...STARTER_CONDITIONS],
      containsDemoSeedContent: true,
      source: 'offline_demo_seed',
    };
  }

  const res = await apiRequest<{
    data: { conditions: unknown[]; containsDemoSeedContent: boolean };
  }>('/api/conditions', { accessToken, onUnauthorized });

  return {
    conditions: res.data.conditions.map((c) => HealthConditionDtoSchema.parse(c)),
    containsDemoSeedContent: res.data.containsDemoSeedContent,
    source: 'api',
  };
}
