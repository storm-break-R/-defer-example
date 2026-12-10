import { describe, it } from 'vitest';
import * as fc from 'fast-check';
// @ts-ignore plain JS worker files
import core from '../../../../public/defer-sw-core.js';

// Feature: angular-defer-playground, Property 9: Delay is applied before delivery
// **Validates: Requirements 5.3**

/** Fake clock: sleep(ms) resolves only once the clock has been advanced by ms. */
function makeFakeClock() {
  let current = 0;
  const waiters: { at: number; resolve: () => void }[] = [];
  return {
    now: () => current,
    sleep: (ms: number) =>
      new Promise<void>((resolve) => {
        waiters.push({ at: current + ms, resolve });
      }),
    advance(ms: number) {
      current += ms;
      for (const w of waiters) if (w.at <= current) w.resolve();
    },
  };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
};

describe('buildResponse delay (Property 9)', () => {
  it('does not resolve before the delay has elapsed and resolves once it has', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 5000 }),
        fc.nat(),
        async (delayMs, seed) => {
          const clock = makeFakeClock();
          let settled = false;
          const before = seed % delayMs; // strictly less than delayMs

          const p = core
            .buildResponse({
              request: { url: 'https://example.test/main.js' },
              config: { delayMs, broken: [] },
              now: clock.now,
              sleep: clock.sleep,
              post: () => undefined,
              fetchFn: () => Promise.resolve(new Response('ok', { status: 200 })),
            })
            .then((res: Response) => {
              settled = true;
              return res;
            });

          await flush();
          if (settled) return false;

          clock.advance(before);
          await flush();
          if (settled) return false;

          clock.advance(delayMs - before);
          const res: Response = await p;
          return settled && res.status === 200;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('resolves without waiting when the delay is 0', async () => {
    const clock = makeFakeClock();
    const res: Response = await core.buildResponse({
      request: { url: 'https://example.test/main.js' },
      config: { delayMs: 0, broken: [] },
      now: clock.now,
      sleep: clock.sleep,
      post: () => undefined,
      fetchFn: () => Promise.resolve(new Response('ok', { status: 200 })),
    });
    if (res.status !== 200) throw new Error('expected 200');
  });
});
