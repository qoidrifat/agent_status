#!/usr/bin/env node
// Rebuild the bundled plugin bin and fail if the committed copy is stale.
//
// The Claude Code plugin ships packages/cli/dist/cli.js as a tracked artifact
// (it runs from a bare checkout with no `npm install`). That means the file in
// git must always match what `npm run build` produces from source — otherwise
// the plugin ships behaviour that no longer matches the code. This guard is run
// by the pre-commit hook and can be run manually via `npm run verify:bin`.

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const BIN = 'packages/cli/dist/cli.js';
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

function read(path) {
  try {
    return readFileSync(path);
  } catch {
    return null;
  }
}

const before = read(BIN);

// Rebuild only the CLI workspace (fast; produces the single bundled file).
try {
  execSync('npm run build --workspace @claude-status/cli', {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
} catch {
  console.error('\n✗ verify:bin — build failed. Fix the build before committing.');
  process.exit(1);
}

const after = read(BIN);

if (!after) {
  console.error(`\n✗ verify:bin — expected ${BIN} to exist after build.`);
  process.exit(1);
}

if (!before || sha(before) !== sha(after)) {
  console.error(
    [
      '',
      `✗ verify:bin — ${BIN} is out of date with the source.`,
      '  The bundled plugin bin was rebuilt and differs from the committed copy.',
      '  Stage the fresh build and commit again:',
      '',
      `    git add ${BIN}`,
      '',
    ].join('\n')
  );
  process.exit(1);
}

console.log(`✓ verify:bin — ${BIN} matches source.`);
