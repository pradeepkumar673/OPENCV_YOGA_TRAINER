import type { NextFunction, Request, Response } from 'express';
import { ApiErrorResponseSchema } from '@yoga/shared';

export interface RateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  keyPrefix: string;
}

/**
 * In-memory per-IP / per-user sliding-window rate limiter middleware for sensitive endpoints.
 * Emits standard 429 RATE_LIMITED JSON responses + Retry-After header.
 */
export function createApiRateLimiter(options: RateLimiterOptions) {
  const hitsByKey = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const authUserId = (req as { auth?: { userId?: string } }).auth?.userId;
    const identityKey = authUserId || req.ip || 'unknown';
    const bucketKey = `${options.keyPrefix}:${identityKey}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const recent = (hitsByKey.get(bucketKey) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= options.maxRequests) {
      const oldestInWindow = recent[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestInWindow + options.windowMs - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests in a short window. Please wait a moment and try again.',
          },
        })
      );
      return;
    }

    recent.push(now);
    hitsByKey.set(bucketKey, recent);
    next();
  };
}
