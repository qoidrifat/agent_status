import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const indexPath = resolve(__dirname, '..', 'dist', 'index.js');

let content = readFileSync(indexPath, 'utf8');
// tsup/esbuild strips `node:` prefix from unrecognised builtins.
// Restore it so Node picks up the built-in module at runtime.
if (content.includes('from "sqlite"')) {
  content = content.replace('from "sqlite"', 'from "node:sqlite"');
  writeFileSync(indexPath, content, 'utf8');
  console.log('[fix-imports] Restored node:sqlite import specifier');
} else {
  console.log('[fix-imports] Import specifier is already correct');
}
