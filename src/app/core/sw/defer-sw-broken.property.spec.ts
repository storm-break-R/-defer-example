import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
// @ts-ignore plain JS worker files
import core from '../../../../public/defer-sw-core.js';

/**
 * Feature: angular-defer-playground, Property 10: Broken chunks answer 500
 * **Validates: Requirements 5.5**
 */
describe('Property 10: Broken chunks answer 500', () => {
  const name = fc.stringMatching(/^[a-z0-9]{1,8}$/).map((s) => `chunk-${s}.js`);

  it('answers 500 iff the normalized URL is in the broken set', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uniqueArray(name, { maxLength: 6 }),
        name,
        fc.boolean(),
        fc.array(fc.boolean(), { maxLength: 6 }),
        async (brokenNames, requested, forceBroken, withScopePrefix) => {
          const target = forceBroken && brokenNames.length > 0 ? brokenNames[0] : requested;
          // Entries may be written with or without the scope prefix; both normalize equally.
          const broken = brokenNames.map((n, i) => (withScopePrefix[i] ? `app/${n}` : n));
          const expectedBroken = brokenNames.includes(target);

          const fetched = new Response('payload', { status: 200 });
          const res: Response = await core.buildResponse({
            request: { url: `https://example.test/app/${target}` },
            config: { delayMs: 0, broken, scopePath: '/app/' },
            fetchFn: () => Promise.resolve(fetched),
            now: () => 0,
            sleep: () => Promise.resolve(),
            post: () => undefined,
          });

          if (expectedBroken) {
            expect(res.status).toBe(500);
          } else {
            expect(res.status).toBe(200);
            expect(await res.text()).toBe('payload');
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
