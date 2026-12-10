import { afterEach, beforeEach, describe, expect, it } from 'vitest';
// @ts-ignore @types/node is not installed
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
// @ts-ignore @types/node is not installed
import { tmpdir } from 'node:os';
// @ts-ignore @types/node is not installed
import path from 'node:path';
// @ts-ignore plain JS script
import { buildManifest, run } from '../../../../scripts/build-manifest.mjs';

describe('buildManifest with an Angular-style metafile', () => {
  // Angular's esbuild metafile marks lazy chunks with `entryPoint` (the deferred component file).
  // Seen in a real production build during task 7.
  it('treats a dynamic-import target as deferred even when it has entryPoint', () => {
    const manifest = buildManifest({
      inputs: {},
      outputs: {
        'main-AAA.js': {
          entryPoint: 'src/main.ts',
          imports: [
            { path: 'chunk-SHARED.js', kind: 'import-statement' },
            { path: 'chunk-LAZY.js', kind: 'dynamic-import' },
          ],
          inputs: { 'src/main.ts': { bytesInOutput: 10 } },
        },
        'chunk-LAZY.js': {
          entryPoint: 'src/app/heavy/demo.card.ts',
          imports: [{ path: 'chunk-SHARED.js', kind: 'import-statement' }],
          inputs: { 'src/app/heavy/demo.card.ts': { bytesInOutput: 5 } },
        },
        'chunk-SHARED.js': { imports: [], inputs: { 'node_modules/@angular/core/fesm2022/core.mjs': { bytesInOutput: 50 } } },
      },
    });
    expect(manifest.initial).toEqual(['chunk-SHARED.js', 'main-AAA.js']);
    expect(Object.keys(manifest.chunks)).toEqual(['chunk-LAZY.js']);
  });
});

/** Requirements 6.1, 6.5 */
describe('build-manifest script run()', () => {
  let cwd: string;
  const messages: string[] = [];
  const log = {
    log: (m: string) => messages.push(m),
    error: (m: string) => messages.push(m),
  };

  beforeEach(() => {
    cwd = mkdtempSync(path.join(tmpdir(), 'build-manifest-'));
    messages.length = 0;
  });
  afterEach(() => rmSync(cwd, { recursive: true, force: true }));

  it('writes the expected manifest from a fixture metafile', () => {
    const outDir = path.join(cwd, 'dist');
    mkdirSync(path.join(outDir, 'browser'), { recursive: true });
    mkdirSync(path.join(cwd, 'src/app/heavy'), { recursive: true });
    writeFileSync(
      path.join(cwd, 'src/app/heavy/chart.card.ts'),
      '/* @defer-demo section=viewport demo=chart trigger=on viewport */\nexport class ChartCard {}\n',
    );
    writeFileSync(
      path.join(outDir, 'stats.json'),
      JSON.stringify({
        inputs: {},
        outputs: {
          'main-AAA.js': {
            entryPoint: 'src/main.ts',
            imports: [{ path: 'chunk-BBB.js', kind: 'dynamic-import' }],
            inputs: { 'src/main.ts': { bytesInOutput: 10 } },
          },
          'chunk-BBB.js': {
            imports: [],
            inputs: { 'src/app/heavy/chart.card.ts': { bytesInOutput: 5 } },
          },
        },
      }),
    );

    const code = run({ outDir, srcDir: 'src/app/heavy', cwd, log });

    expect(code).toBe(0);
    const manifest = JSON.parse(readFileSync(path.join(outDir, 'browser', 'chunk-manifest.json'), 'utf8'));
    expect(manifest).toEqual({
      initial: ['main-AAA.js'],
      chunks: {
        'chunk-BBB.js': {
          kind: 'component',
          sectionId: 'viewport',
          demoId: 'chart',
          triggerLabel: 'on viewport',
          componentName: 'ChartCard',
        },
      },
    });
  });

  it('returns non-zero and names the missing metafile path', () => {
    const outDir = path.join(cwd, 'dist');
    mkdirSync(outDir, { recursive: true });

    const code = run({ outDir, cwd, log });

    expect(code).not.toBe(0);
    expect(messages.join('\n')).toContain(path.join(outDir, 'stats.json'));
  });
});
