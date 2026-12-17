import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { HealthReadyResponseSchema, HealthResponseSchema } from '@yoga/shared';
import { createApp } from '../src/app.js';

describe('API health endpoints', () => {
  const testEnv: NodeJS.ProcessEnv = {
    NODE_ENV: 'test',
    PORT: '5000',
    CLIENT_ORIGIN: 'http://localhost:5173',
    GEMINI_API_KEY: 'super-secret-value-must-never-leak',
  };

  it('GET /api/health returns valid status without exposing secret values', async () => {
    const app = createApp({ envSource: testEnv });
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    const parsed = HealthResponseSchema.parse(response.body);
    expect(parsed.status).toBe('ok');
    expect(parsed.service).toBe('ai-yoga-therapy-api');
    expect(parsed.env.configured).toContain('GEMINI_API_KEY');
    expect(JSON.stringify(response.body)).not.toContain('super-secret-value-must-never-leak');
  });

  it('GET /api/health/ready returns 503 degraded when database is not yet configured', async () => {
    const app = createApp({ envSource: testEnv });
    const response = await request(app).get('/api/health/ready');

    expect(response.status).toBe(503);
    const parsed = HealthReadyResponseSchema.parse(response.body);
    expect(parsed.status).toBe('degraded');
    expect(parsed.database.status).toBe('unconfigured');
  });

  it('returns standard JSON 404 envelope for unknown routes', async () => {
    const app = createApp({ envSource: testEnv });
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Requested endpoint was not found.',
      },
    });
  });
});
