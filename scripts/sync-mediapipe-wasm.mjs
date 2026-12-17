import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const sourceDir = path.join(repoRoot, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const targetDir = path.join(repoRoot, 'frontend', 'public', 'mediapipe', 'wasm');

if (!existsSync(sourceDir)) {
  console.warn(
    '[sync-mediapipe-wasm] @mediapipe/tasks-vision wasm directory not found:',
    sourceDir
  );
  process.exit(0);
}

mkdirSync(targetDir, { recursive: true });
let copied = 0;

for (const entry of readdirSync(sourceDir)) {
  if (entry.endsWith('.js') || entry.endsWith('.wasm')) {
    copyFileSync(path.join(sourceDir, entry), path.join(targetDir, entry));
    copied += 1;
  }
}

console.log(`[sync-mediapipe-wasm] Synced ${copied} MediaPipe WASM files to ${targetDir}`);
