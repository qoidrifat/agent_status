import { defineConfig } from 'tsup';

// Two outputs:
//  - index.js: the library entry (deps stay external, resolved normally)
//  - cli.js: a self-contained bin. All deps are inlined (noExternal) so the
//    binary runs from a bare plugin checkout with no `npm install`. Only Node
//    built-ins remain external.
export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: 'esm',
    dts: true,
    clean: true,
  },
  {
    entry: ['src/cli.ts'],
    format: 'esm',
    dts: false,
    clean: false,
    // Bundle everything: workspace pkg + its transitive deps (MCP SDK, zod,
    // chalk, commander, …). Node core modules are external by default.
    // Source already starts with a shebang, so no banner needed here.
    noExternal: [/.*/],
    // Single self-contained file — no hashed chunks to track in git.
    splitting: false,
    // Bundled CJS deps (commander, …) call require() for node built-ins, but
    // the ESM output has no require. Banner injects one via createRequire.
    // Also carries the shebang (removed from source so it stays line 1).
    banner: {
      js: "#!/usr/bin/env node\nimport { createRequire as __cr } from 'module';\nconst require = __cr(import.meta.url);",
    },
  },
]);
