import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../frontend/dist');

const FORBIDDEN_BUNDLE_TOKENS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'GEMINI_API_KEY',
  'DATABASE_URL',
  'DIRECT_URL',
  'SENTRY_DSN',
  'service_role',
  'YOUR_GEMINI_API_KEY_SERVER_ONLY',
  'YOUR_SUPABASE_SERVICE_ROLE_KEY_SERVER_ONLY',
];

function walkFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error(`[security:check] Missing build directory: ${DIST_DIR}. Run npm run build first.`);
  process.exit(1);
}

const files = walkFiles(DIST_DIR);
const sourceMaps = files.filter((f) => f.endsWith('.map'));
if (sourceMaps.length > 0) {
  console.error(
    `[security:check] Source maps must be disabled in production build: ${sourceMaps.join(', ')}`
  );
  process.exit(1);
}

const textAssets = files.filter((f) => /\.(js|mjs|css|html|json|txt)$/i.test(f));
for (const filePath of textAssets) {
  const content = fs.readFileSync(filePath, 'utf8');
  for (const token of FORBIDDEN_BUNDLE_TOKENS) {
    if (content.includes(token)) {
      console.error(
        `[security:check] Forbidden server-only secret token "${token}" found in built bundle: ${path.relative(DIST_DIR, filePath)}`
      );
      process.exit(1);
    }
  }
}

console.log(
  `[security:check] Verified ${textAssets.length} built assets in frontend/dist: 0 source maps, 0 server-only secret leaks.`
);
