// Post-build step: esbuild metafile -> chunk-manifest.json
// Usage: node scripts/build-manifest.mjs [--out dist/angular-defer-playground] [--src src/app/heavy]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const normalize = (p) => p.replace(/\\/g, '/').replace(/^\.\//, '');
const isJs = (f) => /\.m?js$/.test(f);

/** Package name for an input path under node_modules, or null. */
function packageOf(input) {
  const m = /(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(normalize(input));
  return m ? m[1] : null;
}

/**
 * Parse a `@defer-demo section=… demo=… trigger=…` header comment from file text.
 * Returns null when the header is absent or incomplete.
 */
export function parseAnnotation(text) {
  const m = /@defer-demo\s+section=(\S+)\s+demo=(\S+)\s+trigger=([^\r\n]*)/.exec(text);
  if (!m) return null;
  const triggerLabel = m[3].replace(/\*\/\s*$/, '').trim().replace(/^(["'])(.*)\1$/, '$2');
  const cls = /export\s+class\s+(\w+)/.exec(text);
  return {
    sectionId: m[1],
    demoId: m[2],
    triggerLabel,
    ...(cls ? { componentName: cls[1] } : {}),
  };
}

/**
 * Build the chunk manifest.
 * @param metafile esbuild metafile ({ inputs, outputs })
 * @param annotations Array<{ file, componentName?, sectionId?, demoId?, triggerLabel? }>
 *   where `file` is the source path as it appears in metafile inputs.
 * @returns {{ initial: string[], chunks: Record<string, object> }}
 */
export function buildManifest(metafile, annotations = []) {
  const outputs = metafile?.outputs ?? {};
  const keys = Object.keys(outputs).filter(isJs);
  const keyByNorm = new Map(keys.map((k) => [normalize(k), k]));
  const resolve = (p) => {
    const n = normalize(p);
    if (keyByNorm.has(n)) return keyByNorm.get(n);
    const base = n.split('/').pop();
    for (const [kn, k] of keyByNorm) if (kn === base || kn.endsWith('/' + base)) return k;
    return null;
  };
  const edges = (key, kind) =>
    (outputs[key].imports ?? [])
      .filter((i) => i.kind === kind && !i.external)
      .map((i) => resolve(i.path))
      .filter(Boolean);
  const fileName = (k) => normalize(k).split('/').pop();

  // Initial: entry points plus everything reachable through static imports.
  const initialSet = new Set();
  // Angular's metafile also flags lazy chunks (targets of a dynamic import) with `entryPoint`,
  // so those are excluded here. They are found by the dynamic-import walk below.
  const dynamicTargets = new Set(keys.flatMap((k) => edges(k, 'dynamic-import')));
  const queue = keys.filter((k) => outputs[k].entryPoint && !dynamicTargets.has(k));
  while (queue.length) {
    const k = queue.pop();
    if (initialSet.has(k)) continue;
    initialSet.add(k);
    queue.push(...edges(k, 'import-statement'));
  }

  // Deferred: reached through a dynamic import from an initial or deferred file.
  const deferred = new Set();
  const dq = [...initialSet];
  const seen = new Set(initialSet);
  while (dq.length) {
    const k = dq.pop();
    for (const t of edges(k, 'dynamic-import')) {
      if (initialSet.has(t)) continue;
      deferred.add(t);
      if (!seen.has(t)) {
        seen.add(t);
        dq.push(t);
      }
    }
    // Static imports of a deferred chunk can themselves contain dynamic imports.
    if (deferred.has(k)) {
      for (const t of edges(k, 'import-statement')) {
        if (!seen.has(t) && !initialSet.has(t)) {
          seen.add(t);
          dq.push(t);
        }
      }
    }
  }

  const annByFile = new Map(annotations.map((a) => [normalize(a.file), a]));
  const libraryOf = (key) => {
    const inputs = outputs[key].inputs ?? {};
    const names = Object.keys(inputs);
    if (names.length === 0) return null;
    const bytes = new Map();
    for (const n of names) {
      const pkg = packageOf(n);
      if (!pkg) return null; // contains app code
      bytes.set(pkg, (bytes.get(pkg) ?? 0) + (inputs[n].bytesInOutput ?? 0));
    }
    return [...bytes.entries()].sort((a, b) => b[1] - a[1])[0][0];
  };

  const chunks = {};
  for (const key of deferred) {
    const ann = Object.keys(outputs[key].inputs ?? {})
      .map((i) => annByFile.get(normalize(i)))
      .find(Boolean);
    if (ann) {
      const { file: _file, ...rest } = ann;
      chunks[fileName(key)] = { kind: 'component', ...rest };
      continue;
    }
    const lib = libraryOf(key);
    chunks[fileName(key)] = lib ? { kind: 'shared-library', library: lib } : { kind: 'component' };
  }

  // Shared chunks reachable only through static imports from deferred chunks.
  const sq = [...deferred];
  const visited = new Set(deferred);
  while (sq.length) {
    const k = sq.pop();
    for (const t of edges(k, 'import-statement')) {
      if (visited.has(t) || initialSet.has(t)) continue;
      visited.add(t);
      sq.push(t);
      const lib = libraryOf(t);
      if (lib) chunks[fileName(t)] = { kind: 'shared-library', library: lib };
    }
  }

  return { initial: [...initialSet].map(fileName).sort(), chunks };
}

function scanAnnotations(srcDir) {
  if (!existsSync(srcDir)) return [];
  const result = [];
  for (const name of readdirSync(srcDir).filter((n) => n.endsWith('.card.ts'))) {
    const ann = parseAnnotation(readFileSync(path.join(srcDir, name), 'utf8'));
    if (ann) result.push({ file: normalize(path.join(srcDir, name)), ...ann });
  }
  return result;
}

/** Runs the script. Returns the process exit code. */
export function run({ outDir = 'dist/angular-defer-playground', srcDir = 'src/app/heavy', cwd = process.cwd(), log = console } = {}) {
  const out = path.resolve(cwd, outDir);
  const candidates = ['stats.json', 'browser-stats.json'].map((n) => path.join(out, n));
  const metaPath = candidates.find((p) => existsSync(p));
  if (!metaPath) {
    log.error(`build-manifest: metafile not found. Expected ${candidates.join(' or ')}. Run "ng build --stats-json" first.`);
    return 1;
  }
  let metafile;
  try {
    metafile = JSON.parse(readFileSync(metaPath, 'utf8'));
  } catch (e) {
    log.error(`build-manifest: cannot parse ${metaPath}: ${e.message}`);
    return 1;
  }
  const absSrc = path.resolve(cwd, srcDir);
  const annotations = scanAnnotations(absSrc).map((a) => ({
    ...a,
    file: normalize(path.relative(cwd, a.file)),
  }));
  const manifest = buildManifest(metafile, annotations);
  const target = path.join(out, 'browser', 'chunk-manifest.json');
  writeFileSync(target, JSON.stringify(manifest, null, 2) + '\n');
  log.log(`build-manifest: wrote ${target} (${Object.keys(manifest.chunks).length} deferred chunks)`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n) => {
    const i = args.indexOf(n);
    return i >= 0 ? args[i + 1] : undefined;
  };
  process.exit(run({ outDir: opt('--out'), srcDir: opt('--src') }));
}
