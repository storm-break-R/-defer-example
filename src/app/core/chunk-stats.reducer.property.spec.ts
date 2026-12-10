import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import {
  EMPTY_STATS_STATE,
  reduce,
  files,
  waterfall,
  type StatsContext,
  type StatsEvent,
} from './chunk-stats.reducer';

const ctx: StatsContext = { manifest: null, baseHref: 'http://localhost/', bootTime: 1000 };

const url = fc.constantFrom('a.js', 'b.js', 'c.js', 'd.js', 'e.js', 'f.js').map((n) => `http://localhost/${n}`);
const t = fc.integer({ min: 0, max: 100_000 });
const bytes = fc.integer({ min: 0, max: 1_000_000 });

const swEvent: fc.Arbitrary<StatsEvent> = fc.oneof(
  fc.record({ source: fc.constant('sw' as const), msg: fc.record({ type: fc.constant('start' as const), url, t }) }),
  fc.record({
    source: fc.constant('sw' as const),
    msg: fc.record({
      type: fc.constant('progress' as const),
      url,
      t,
      bytes,
      total: fc.option(bytes, { nil: null }),
    }),
  }),
  fc.record({
    source: fc.constant('sw' as const),
    msg: fc.record({ type: fc.constant('end' as const), url, t, bytes, durationMs: fc.integer({ min: 0, max: 5000 }) }),
  }),
  fc.record({
    source: fc.constant('sw' as const),
    msg: fc.record({ type: fc.constant('fail' as const), url, t, status: fc.constantFrom(404, 500) }),
  }),
);

const perfEvent: fc.Arbitrary<StatsEvent> = fc.record({
  source: fc.constant('perf' as const),
  entry: fc
    .record({
      name: url,
      startTime: t,
      duration: fc.integer({ min: 0, max: 5000 }),
      decodedBodySize: bytes,
      encodedBodySize: bytes,
      transferSize: bytes,
    })
    .map(({ duration, ...e }) => ({ ...e, responseEnd: e.startTime + duration })),
});

const events = fc.array(fc.oneof(swEvent, perfEvent), { maxLength: 40 });

// Feature: angular-defer-playground, Property 5: Downloads are ordered by start time
describe('Property 5: Downloads are ordered by start time', () => {
  /**
   * **Validates: Requirements 12.3, 12.4**
   */
  it('files and waterfall are sorted by start, and every bar has end >= start within the span', () => {
    fc.assert(
      fc.property(events, (evs) => {
        const state = evs.reduce((s, e) => reduce(s, e, ctx), EMPTY_STATS_STATE);

        const list = files(state);
        for (let i = 1; i < list.length; i++) {
          if ((list[i - 1].startedAt ?? Infinity) > (list[i].startedAt ?? Infinity)) return false;
        }

        const { bars, spanStart, spanEnd } = waterfall(state);
        for (let i = 0; i < bars.length; i++) {
          const b = bars[i];
          if (b.end < b.start) return false;
          if (b.start < spanStart || b.end > spanEnd) return false;
          if (i > 0 && bars[i - 1].start > b.start) return false;
        }
        return true;
      }),
      { numRuns: 100 },
    );
  });

  /**
   * **Validates: Requirements 12.3, 12.4**
   */
  it('derived order does not depend on the order events are delivered', () => {
    fc.assert(
      fc.property(events, (evs) => {
        const run = (list: StatsEvent[]) =>
          waterfall(list.reduce((s, e) => reduce(s, e, ctx), EMPTY_STATS_STATE)).bars.map((b) => b.start);
        const forward = run(evs);
        const backward = run([...evs].reverse());
        return forward.every((v, i) => i === 0 || forward[i - 1] <= v) &&
          backward.every((v, i) => i === 0 || backward[i - 1] <= v);
      }),
      { numRuns: 100 },
    );
  });
});
