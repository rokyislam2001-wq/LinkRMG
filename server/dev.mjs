import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const apiProcess = spawn(process.execPath, [path.join(__dirname, 'index.mjs')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
});

const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const viteProcess = spawn(process.execPath, [viteBin, ...process.argv.slice(2)], {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
});

function shutdown(code = 0) {
  if (!apiProcess.killed) apiProcess.kill();
  if (!viteProcess.killed) viteProcess.kill();
  process.exit(code);
}

apiProcess.on('exit', (code) => {
  if (code !== null && code !== 0) shutdown(code);
});

viteProcess.on('exit', (code) => {
  shutdown(code ?? 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
