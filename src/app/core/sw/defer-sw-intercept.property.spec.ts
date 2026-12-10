import { describe, it } from 'vitest';
import * as fc from 'fast-check';
// @ts-ignore plain JS worker file
import core from '../../../../public/defer-sw-core.js';

// Feature: angular-defer-playground, Property 8: Interception only for same-origin JavaScript
// **Validates: Requirements 4.8**
describe('Property 8: Interception only for same-origin JavaScript', () => {
  const segment = fc.stringMatching(/^[a-z0-9_-]{1,8}$/);
  const origins = ['https://example.test', 'http://localhost:4200', 'https://cdn.test'];
  const origin = fc.constantFrom(...origins);
  const scope = fc.array(segment, { maxLength: 2 }).map((s) => '/' + s.map((x) => x + '/').join(''));
  const path = fc.array(segment, { minLength: 1, maxLength: 3 }).map((s) => s.join('/'));
  const ext = fc.constantFrom('.js', '.mjs', '.json', '.js.map', '.css', '.html', '.jsx', '');
  const suffix = fc.constantFrom('', '?v=1', '#frag', '?x=a.js');

  it('returns true iff same origin, under scope and path ends with .js', () => {
    fc.assert(
      fc.property(
        origin,
        origin,
        scope,
        fc.boolean(),
        path,
        ext,
        suffix,
        fc.constantFrom('script', 'document', 'cors', ''),
        (pageOrigin, otherOrigin, scopePath, underScope, p, e, s, dest) => {
          const urlOrigin = otherOrigin;
          const pathname = (underScope ? scopePath : '/') + p + e;
          const url = urlOrigin + pathname + s;

          const expected =
            urlOrigin === pageOrigin && pathname.startsWith(scopePath) && pathname.endsWith('.js');
          return core.shouldIntercept(url, dest, pageOrigin, scopePath) === expected;
        },
      ),
      { numRuns: 100 },
    );
  });

  it('never intercepts unparseable or non-JS requests', () => {
    fc.assert(
      fc.property(fc.string(), (junk) => {
        const o = 'https://example.test';
        const result = core.shouldIntercept(junk, 'script', o, '/');
        if (!result) return true;
        const u = new URL(junk, o);
        return u.origin === o && u.pathname.endsWith('.js');
      }),
      { numRuns: 100 },
    );
  });
});
