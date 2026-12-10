// Build smoke check: run after `npm run build:demo`.
// Reads chunk-manifest.json and asserts which demos did, and did not, get their own deferred chunk.
// Usage: node scripts/verify-chunks.mjs [--out dist/angular-defer-playground]
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Demos that are deferred correctly (plus pit-direct): each must own a chunk. */
export const EXPECTED_CHUNKS = [
  'basic-idle',
  'placeholder-min',
  'loading-params',
  'error-block',
  'trig-immediate',
  'trig-timer',
  'trig-idle-timeout',
  'trig-interaction-implicit',
  'trig-interaction-ref',
  'trig-hover-implicit',
  'trig-hover-ref',
  'vp-implicit',
  'vp-ref',
  'vp-options',
  'when-condition',
  'prefetch-idle',
  'prefetch-idle-timeout',
  'prefetch-hover',
  'multi-trigger',
  'nested-same',
  'nested-different',
  'pit-direct',
  'custom-idle',
  'aria-live',
];

/** Pitfall demos whose defer is defeated: none may own a chunk. */
export const FORBIDDEN_CHUNKS = ['pit-barrel', 'pit-ngmodule', 'pit-outside', 'pit-viewchild'];

/** Pure check. Returns a list of problem messages (empty when the manifest is as expected). */
export function checkManifest(manifest) {
  const problems = [];
  const demos = new Set(
    Object.values(manifest?.chunks ?? {})
      .filter((c) => c && c.kind === 'component' && c.demoId)
      .map((c) => c.demoId),
  );
  for (const id of EXPECTED_CHUNKS) {
    if (!demos.has(id)) problems.push(`expected a deferred chunk for "${id}" but the manifest has none`);
  }
  for (const id of FORBIDDEN_CHUNKS) {
    if (demos.has(id)) problems.push(`"${id}" must not have its own deferred chunk, but the manifest lists one`);
  }
  return problems;
}

/** Runs the check. Returns the process exit code. */
export function run({ outDir = 'dist/angular-defer-playground', cwd = process.cwd(), log = console } = {}) {
  const file = path.resolve(cwd, outDir, 'browser', 'chunk-manifest.json');
  if (!existsSync(file)) {
    log.error(`verify-chunks: ${file} not found. Run "npm run build:demo" first.`);
    return 1;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    log.error(`verify-chunks: cannot parse ${file}: ${e.message}`);
    return 1;
  }
  const problems = checkManifest(manifest);
  if (problems.length) {
    for (const p of problems) log.error(`verify-chunks: ${p}`);
    return 1;
  }
  log.log(
    `verify-chunks: OK (${EXPECTED_CHUNKS.length} demos have chunks, ${FORBIDDEN_CHUNKS.length} pitfalls have none)`,
  );
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--out');
  process.exit(run({ outDir: i >= 0 ? args[i + 1] : undefined }));
}
