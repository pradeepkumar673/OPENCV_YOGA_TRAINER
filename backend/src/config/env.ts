import { z } from 'zod';

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5173'),
});

const TRACKED_ENV_KEYS = [
  'PORT',
  'NODE_ENV',
  'CLIENT_ORIGIN',
  'DATABASE_URL',
  'DIRECT_URL',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'GEMINI_API_KEY',
  'SENTRY_DSN',
] as const;

const REQUIRED_FOR_FULL_STACK = [
  'DATABASE_URL',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
] as const;

export interface ApiEnvConfig {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  clientOrigin: string;
}

export function getEnvConfig(envSource: NodeJS.ProcessEnv = process.env): ApiEnvConfig {
  const parsed = EnvSchema.safeParse({
    PORT: envSource.PORT,
    NODE_ENV: envSource.NODE_ENV,
    CLIENT_ORIGIN: envSource.CLIENT_ORIGIN,
  });

  if (!parsed.success) {
    return {
      port: 5000,
      nodeEnv: 'development',
      clientOrigin: 'http://localhost:5173',
    };
  }

  return {
    port: parsed.data.PORT,
    nodeEnv: parsed.data.NODE_ENV,
    clientOrigin: parsed.data.CLIENT_ORIGIN,
  };
}

export function checkEnvSummary(envSource: NodeJS.ProcessEnv = process.env) {
  const configured: string[] = [];
  const missing: string[] = [];

  for (const key of TRACKED_ENV_KEYS) {
    const val = envSource[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      configured.push(key);
    } else {
      missing.push(key);
    }
  }

  const ready = REQUIRED_FOR_FULL_STACK.every((key) => configured.includes(key));

  return {
    ready,
    configured,
    missing,
  };
}
