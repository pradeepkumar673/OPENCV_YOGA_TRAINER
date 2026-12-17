import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { ApiErrorResponseSchema } from '@yoga/shared';
import { getEnvConfig } from './config/env.js';
import { createHealthRouter } from './routes/health.routes.js';

export interface CreateAppOptions {
  envSource?: NodeJS.ProcessEnv;
}

export function createApp({ envSource = process.env }: CreateAppOptions = {}) {
  const app = express();
  const config = getEnvConfig(envSource);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: config.clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', createHealthRouter({ envSource }));

  app.use((_req, res) => {
    const body = ApiErrorResponseSchema.parse({
      error: {
        code: 'NOT_FOUND',
        message: 'Requested endpoint was not found.',
      },
    });
    res.status(404).json(body);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;

    const body = ApiErrorResponseSchema.parse({
      error: {
        code: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
        message:
          status >= 500
            ? 'An unexpected server error occurred.'
            : err instanceof Error
              ? err.message
              : 'Request failed.',
      },
    });

    res.status(status).json(body);
  });

  return app;
}
