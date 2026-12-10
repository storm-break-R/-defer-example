import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import {
  EMPTY_STATS_STATE,
  StatsContext,
  StatsEvent,
  StatsState,
  deferredBytes,
  initialBytes,
  reduce,
  total,
} from './chunk-stats.reducer';

// Feature: angular-defer-playground, Property 2: Initial plus deferred equals total
describe('Property 2: Initial plus deferred equals total', () => {
  const names = ['main', 'chunk-a', 'chunk-b', 'chunk-c', 'chunk-d'];
  const url = fc.constantFrom(...names).map((n) => `http://localhost/${n}.js`);
  const t = fc.integer({ min: 0, max: 10_000 });
  const size = fc.integer({ min: 0, max: 5_000_000 });

  const swMsg = fc.oneof(
    fc.record({ type: fc.constant('start' as const), url, t }),
    fc.record({
      type: fc.constant('progress' as const),
      url,
      t,
      bytes: size,
      total: fc.option(size, { nil: null }),
    }),
    fc.record({ type: fc.constant('end' as const), url, t, bytes: size, durationMs: t }),
    fc.record({ type: fc.constant('fail' as const), url, t, status: fc.constantFrom(404, 500) }),
  );
  const perfEntry = fc.record({
    name: url,
    startTime: t,
    responseEnd: t,
    decodedBodySize: size,
    encodedBodySize: size,
    transferSize: size,
  });
  const event: fc.Arbitrary<StatsEvent> = fc.oneof(
    swMsg.map((msg) => ({ source: 'sw', msg }) as StatsEvent),
    perfEntry.map((entry) => ({ source: 'perf', entry }) as StatsEvent),
    fc.record({
      source: fc.constant('state' as const),
      demoId: fc.constantFrom('d1', 'd2'),
      state: fc.constantFrom('placeholder' as const, 'loading' as const, 'complete' as const, 'error' as const),
      t,
    }),
  );
  const context: fc.Arbitrary<StatsContext> = fc.record({
    manifest: fc.option(
      fc.record({
        initial: fc.subarray(names.map((n) => `${n}.js`)),
        chunks: fc.constant({}),
      }),
      { nil: null },
    ),
    baseHref: fc.constant('/'),
    bootTime: t,
  });

  /**
   * **Validates: Requirements 2.5, 3.5, 13.7**
   */
  it('initialBytes + deferredBytes equals total for any event sequence and context', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), context, (events, ctx) => {
        const state: StatsState = events.reduce((s, ev) => reduce(s, ev, ctx), EMPTY_STATS_STATE);
        return initialBytes(state) + deferredBytes(state) === total(state);
      }),
      { numRuns: 100 },
    );
  });
});
