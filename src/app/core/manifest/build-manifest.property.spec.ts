import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
// @ts-ignore plain JS script
import { buildManifest } from '../../../../scripts/build-manifest.mjs';

/**
 * Feature: angular-defer-playground, Property 12: Manifest covers every deferred chunk
 * **Validates: Requirements 6.1, 6.2**
 */
describe('Property 12: Manifest covers every deferred chunk', () => {
  const ident = fc.stringMatching(/^[a-z]{1,8}$/);

  it('produces N component entries with annotation fields, disjoint from initial', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.tuple(ident, ident, ident, ident), {
          minLength: 1,
          maxLength: 8,
          selector: (t) => t[0],
        }),
        (specs) => {
          const outputs: Record<string, any> = {
            'main-INIT.js': {
              entryPoint: 'src/main.ts',
              imports: specs.map(([id], i) => ({
                path: `chunk-${id}${i}.js`,
                kind: 'dynamic-import',
              })),
              inputs: { 'src/main.ts': { bytesInOutput: 10 } },
            },
          };
          const annotations: any[] = [];
          specs.forEach(([id, section, demo, trigger], i) => {
            const file = `src/app/heavy/${id}${i}.card.ts`;
            outputs[`chunk-${id}${i}.js`] = {
              imports: [],
              inputs: { [file]: { bytesInOutput: 5 } },
            };
            annotations.push({
              file,
              componentName: `Comp${id}${i}`,
              sectionId: section,
              demoId: demo,
              triggerLabel: trigger,
            });
          });

          const manifest = buildManifest({ inputs: {}, outputs }, annotations);
          const entries = Object.entries<any>(manifest.chunks);

          expect(entries.length).toBe(specs.length);
          specs.forEach(([id, section, demo, trigger], i) => {
            const entry = manifest.chunks[`chunk-${id}${i}.js`];
            expect(entry.kind).toBe('component');
            expect(entry.componentName).toBe(`Comp${id}${i}`);
            expect(entry.sectionId).toBe(section);
            expect(entry.demoId).toBe(demo);
            expect(entry.triggerLabel).toBe(trigger);
          });
          const keys = new Set(Object.keys(manifest.chunks));
          expect(manifest.initial.some((f: string) => keys.has(f))).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});
