import { z } from 'zod';

export const HealthEnvSummarySchema = z.object({
  ready: z.boolean(),
  configured: z.array(z.string()),
  missing: z.array(z.string()),
});

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string().min(1),
  version: z.string().min(1),
  environment: z.string().min(1),
  timestamp: z.string().datetime(),
  uptimeSeconds: z.number().nonnegative(),
  env: HealthEnvSummarySchema,
});

export const HealthReadyResponseSchema = z.object({
  status: z.enum(['ready', 'degraded']),
  service: z.string().min(1),
  version: z.string().min(1),
  environment: z.string().min(1),
  timestamp: z.string().datetime(),
  database: z.object({
    status: z.enum(['ok', 'unconfigured', 'unavailable']),
    latencyMs: z.number().nonnegative().nullable(),
  }),
  env: HealthEnvSummarySchema,
});

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.array(z.unknown()).optional(),
  }),
});

export type HealthEnvSummary = z.infer<typeof HealthEnvSummarySchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type HealthReadyResponse = z.infer<typeof HealthReadyResponseSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
