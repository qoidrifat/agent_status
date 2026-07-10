#!/usr/bin/env node
// Agents-Status — cross-platform launcher (API + Dashboard + optional Collector).
//
// Replaces scripts/start.sh so `npm run start` works on Windows, macOS, and
// Linux without bash/WSL. Uses only Node built-ins.
//
// Usage:
//   node scripts/start.mjs              # API + Dashboard + Collector
//   node scripts/start.mjs --all        # same as above
//   node scripts/start.mjs --api-only   # API only
//   node scripts/start.mjs --dash-only  # Dashboard only

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_PORT = process.env.PORT ?? '3001';
const DASH_PORT = process.env.DASHBOARD_PORT ?? '5678';
const isWin = process.platform === 'win32';

const children = [];

/** Spawn a long-running child in a package dir; track it for shutdown. */
function launch(label, cwd, command, args, { shell = false } = {}) {
  const child = spawn(command, args, {
    cwd: join(ROOT, cwd),
    stdio: 'inherit',
    shell,
  });
  child.on('error', (err) => {
    console.error(`  ✕ ${label} failed to start: ${err.message}`);
  });
  child.on('exit', (code) => {
    // If any core service dies, bring everything down so it's not a silent half-up state.
    if (code !== 0 && code !== null && !shuttingDown) {
      console.error(`  ✕ ${label} exited with code ${code}`);
      shutdown(1);
    }
  });
  children.push({ label, child });
  console.log(`  ✓ ${label} starting...`);
  return child;
}

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n⏹  Shutting down Agents-Status...');
  for (const { label, child } of children) {
    try {
      child.kill(isWin ? undefined : 'SIGTERM');
      console.log(`   ✕ ${label} stopped`);
    } catch {
      /* already gone */
    }
  }
  // Give children a moment, then exit.
  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// `npm` is a shell script/batch file — on Windows it must be run through a shell.
function startApi() {
  console.log(`■ Starting API server on port ${API_PORT}...`);
  launch('API server', 'packages/api', process.execPath, ['dist/index.js']);
}
function startDashboard() {
  console.log(`■ Starting Dashboard on port ${DASH_PORT}...`);
  launch('Dashboard', 'packages/dashboard', 'npm', ['run', 'dev'], { shell: isWin });
}
function startCollector() {
  console.log('■ Starting Data Collector...');
  launch('Collector', 'packages/collector', process.execPath, ['dist/index.js']);
}

const mode = process.argv[2] ?? '--all';

console.log('\n╔════════════════════╗');
console.log('║   Agents-Status              ║');
console.log('║   Local observability        ║');
console.log('╚════════════════════╝\n');

switch (mode) {
  case '--api-only':
    startApi();
    console.log(`\n  API:      http://localhost:${API_PORT}`);
    console.log(`  WS:       ws://localhost:${API_PORT}/ws\n`);
    break;
  case '--dash-only':
    startDashboard();
    console.log(`\n  Dashboard: http://localhost:${DASH_PORT}\n`);
    break;
  default: // --all
    startApi();
    startDashboard();
    startCollector();
    console.log(`\n  API:        http://localhost:${API_PORT}`);
    console.log(`  WS:         ws://localhost:${API_PORT}/ws`);
    console.log(`  Dashboard:  http://localhost:${DASH_PORT}`);
    console.log('\n  Press Ctrl+C to stop all services\n');
    break;
}
