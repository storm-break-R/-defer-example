import fc from 'fast-check';
import { describe, it } from 'vitest';
import { resolveAsset } from './resolve-asset';

// Feature: angular-defer-playground, Property 17: Asset path resolution
// **Validates: Requirements 18.2**
describe('Property 17: Asset path resolution', () => {
  const segment = fc.stringMatching(/^[a-z0-9_-]{1,8}$/);
  const normalizedBase = fc
    .tuple(fc.boolean(), fc.array(segment, { maxLength: 4 }))
    .map(([leading, parts]) => (leading ? '/' : '') + parts.join('/'))
    .filter((b) => b !== '');
  const file = fc.stringMatching(/^[a-z0-9_-]{1,12}(\.[a-z0-9]{1,4})?$/);

  it('starts with the normalized base, ends with the file name, and has no duplicated slash at the join', () => {
    fc.assert(
      fc.property(normalizedBase, fc.boolean(), file, (base, trailing, name) => {
        const baseHref = trailing && !base.endsWith('/') ? `${base}/` : base;
        const normalized = baseHref.replace(/\/+$/, '');
        const result = resolveAsset(baseHref, name);
        return (
          result.startsWith(normalized) &&
          result.endsWith(name) &&
          result === `${normalized}/${name}` &&
          !result.slice(normalized.length).includes('//')
        );
      }),
      { numRuns: 100 },
    );
  });
});
