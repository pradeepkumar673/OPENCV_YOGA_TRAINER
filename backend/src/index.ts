import 'dotenv/config';
import './instrument.js';
import { createApp } from './app.js';
import { getEnvConfig } from './config/env.js';
import { getPrismaClient } from './db/prisma.js';

const config = getEnvConfig(process.env);
const prisma = getPrismaClient();
const app = createApp({ envSource: process.env, prisma });

const server = app.listen(config.port, () => {
  console.log(`[api] AI Yoga Therapy API listening on http://localhost:${config.port}`);
});

function shutdown(signal: string) {
  console.log(`[api] Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    if (prisma) {
      await prisma.$disconnect().catch(() => {});
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
