import { describe, expect, it } from 'vitest';
import { ApiErrorResponseSchema, HealthResponseSchema } from '../src/index.js';

describe('@yoga/shared health schemas', () => {
  it('validates a compliant health response payload', () => {
    const parsed = HealthResponseSchema.parse({
      status: 'ok',
      service: 'ai-yoga-therapy-api',
      version: '0.1.0',
      environment: 'test',
      timestamp: new Date().toISOString(),
      uptimeSeconds: 1.25,
      env: {
        ready: false,
        configured: ['NODE_ENV', 'PORT'],
        missing: ['DATABASE_URL'],
      },
    });

    expect(parsed.status).toBe('ok');
    expect(parsed.env.configured).toContain('PORT');
  });

  it('rejects negative uptime or invalid status', () => {
    const result = HealthResponseSchema.safeParse({
      status: 'unknown',
      service: 'ai-yoga-therapy-api',
      version: '0.1.0',
      environment: 'test',
      timestamp: new Date().toISOString(),
      uptimeSeconds: -5,
      env: { ready: false, configured: [], missing: [] },
    });

    expect(result.success).toBe(false);
  });

  it('validates the standard API error envelope', () => {
    const err = ApiErrorResponseSchema.parse({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });

    expect(err.error.code).toBe('NOT_FOUND');
  });
});
