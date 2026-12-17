import type { NextFunction, Request, Response } from 'express';
import { ApiErrorResponseSchema } from '@yoga/shared';
import type { TokenVerifier } from '../lib/supabase.js';

export interface AuthenticatedPrincipal {
  supabaseAuthId: string;
  userId: string;
}

export interface IdentityRequest extends Request {
  authIdentity?: {
    supabaseAuthId: string;
  };
}

export interface AuthenticatedRequest extends IdentityRequest {
  auth?: AuthenticatedPrincipal;
}

export type ProfileResolver = (supabaseAuthId: string) => Promise<{ id: string } | null>;

async function verifyBearerIdentity(
  req: Request,
  res: Response,
  verifyToken: TokenVerifier
): Promise<{ supabaseAuthId: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json(
      ApiErrorResponseSchema.parse({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication token is required.',
        },
      })
    );
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const identity = await verifyToken(token);

  if (!identity) {
    res.status(401).json(
      ApiErrorResponseSchema.parse({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Authentication session is invalid or expired.',
        },
      })
    );
    return null;
  }

  return identity;
}

export function createRequireIdentityMiddleware(options: { verifyToken: TokenVerifier }) {
  return async (req: IdentityRequest, res: Response, next: NextFunction): Promise<void> => {
    const identity = await verifyBearerIdentity(req, res, options.verifyToken);
    if (!identity) return;

    req.authIdentity = { supabaseAuthId: identity.supabaseAuthId };
    next();
  };
}

export function createRequireAuthMiddleware(options: {
  verifyToken: TokenVerifier;
  resolveProfile: ProfileResolver;
}) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const identity = await verifyBearerIdentity(req, res, options.verifyToken);
    if (!identity) return;

    const profile = await options.resolveProfile(identity.supabaseAuthId);
    if (!profile) {
      res.status(403).json(
        ApiErrorResponseSchema.parse({
          error: {
            code: 'PROFILE_NOT_FOUND',
            message: 'Active user profile not found for authenticated identity.',
          },
        })
      );
      return;
    }

    req.authIdentity = { supabaseAuthId: identity.supabaseAuthId };
    req.auth = {
      supabaseAuthId: identity.supabaseAuthId,
      userId: profile.id,
    };

    next();
  };
}
