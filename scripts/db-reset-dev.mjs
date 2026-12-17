import 'dotenv/config';
import { execFileSync } from 'node:child_process';

const nodeEnv = (process.env.NODE_ENV || 'development').toLowerCase();
const databaseUrl = process.env.DATABASE_URL || '';

if (nodeEnv === 'production') {
  console.error('[db:reset] Refusing to reset database when NODE_ENV=production.');
  process.exit(1);
}

if (databaseUrl.includes('supabase.co') && process.env.ALLOW_REMOTE_DEV_RESET !== 'true') {
  console.error(
    '[db:reset] Refusing to reset a remote Supabase host without explicit ALLOW_REMOTE_DEV_RESET=true.'
  );
  process.exit(1);
}

const prismaCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
execFileSync(
  prismaCmd,
  ['prisma', 'migrate', 'reset', '--force', '--schema=prisma/schema.prisma'],
  {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }
);
