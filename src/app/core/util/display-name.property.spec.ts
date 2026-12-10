import fc from 'fast-check';
import { describe, it } from 'vitest';
import { displayName } from './display-name';

// Feature: angular-defer-playground, Property 6: Display name resolution
// **Validates: Requirements 2.2, 6.3, 6.4**
describe('Property 6: Display name resolution', () => {
  const fileName = fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s !== '__proto__');
  const componentName = fc.string({ minLength: 1, maxLength: 20 });
  const entry = fc.record(
    { componentName: componentName },
    { requiredKeys: [] },
  );
  const chunks = fc.dictionary(fileName, entry, { maxKeys: 8 });

  it('returns the component name as primary and the file as secondary when an entry has one', () => {
    fc.assert(
      fc.property(fileName, componentName, chunks, (file, name, others) => {
        const manifest = { chunks: { ...others, [file]: { componentName: name } } };
        const result = displayName(file, manifest);
        return result.primary === name && result.secondary === file;
      }),
      { numRuns: 100 },
    );
  });

  it('returns the file name and null when there is no manifest, no entry, or no component name', () => {
    fc.assert(
      fc.property(fileName, chunks, (file, others) => {
        const without = { ...others };
        delete without[file];
        const noEntry = displayName(file, { chunks: without });
        const noName = displayName(file, { chunks: { ...others, [file]: {} } });
        const noManifest = displayName(file, null);
        return [noEntry, noName, noManifest].every(
          (r) => r.primary === file && r.secondary === null,
        );
      }),
      { numRuns: 100 },
    );
  });
});
