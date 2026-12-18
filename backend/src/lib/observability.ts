import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface StructuredLogEntry {
  ts: string;
  level: 'info' | 'warn' | 'error';
  event: string;
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  code?: string;
}

export type LogSink = (entry: StructuredLogEntry) => void;

/**
 * Strips query parameters (to ensure zero health/pain details in logs) and writes structured JSON logs.
 */
export function createSafeRequestLogger(sink?: LogSink) {
  const writeLog: LogSink =
    sink ??
    ((entry) => {
      if (process.env.NODE_ENV !== 'test') {
        console.log(JSON.stringify(entry));
      }
    });

  return (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const requestId = randomUUID();
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const rawPath = req.originalUrl.split('?')[0] ?? req.path;
      writeLog({
        ts: new Date().toISOString(),
        level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
        event: 'http_request',
        requestId,
        method: req.method,
        path: rawPath,
        status: res.statusCode,
        durationMs: Math.max(0, Date.now() - start),
      });
    });

    next();
  };
}

/**
 * Optional Sentry error reporter activated only when SENTRY_DSN is configured.
 * Sends strictly sanitized non-PII server error telemetry (never health records or tokens).
 */
export async function reportErrorToSentryIfConfigured(
  err: unknown,
  context: { path: string; status: number; code: string },
  envSource: NodeJS.ProcessEnv = process.env
): Promise<boolean> {
  const dsn = envSource.SENTRY_DSN?.trim();
  if (!dsn) return false;

  try {
    const parsed = new URL(dsn);
    const projectId = parsed.pathname.replace(/^\/+/, '');
    const publicKey = parsed.username;
    if (!projectId || !publicKey) return false;

    const storeUrl = `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`;
    const eventId = randomUUID().replace(/-/g, '');
    const header = JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() });
    const itemHeader = JSON.stringify({ type: 'event' });
    const payload = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: 'node',
      level: 'error',
      environment: envSource.NODE_ENV || 'production',
      message: `API ${context.status} ${context.code} on ${context.path}`,
      extra: {
        status: context.status,
        code: context.code,
        errorName: err instanceof Error ? err.name : 'UnknownError',
      },
    });

    await fetch(storeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${publicKey}`,
      },
      body: `${header}\n${itemHeader}\n${payload}`,
      signal: AbortSignal.timeout(2000),
    });
    return true;
  } catch {
    return false;
  }
}
