import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import {
  EMPTY_STATS_STATE,
  reduce,
  total,
  type StatsContext,
  type StatsEvent,
  type StatsState,
} from './chunk-stats.reducer';

const BASE = 'http://localhost/';
const ctx: StatsContext = { manifest: null, baseHref: BASE, bootTime: 1000 };

interface FileSpec {
  name: string;
  swBytes: number | null;
  perfBytes: number | null;
  swCopies: number;
  perfCopies: number;
  query: string[];
}

// Each file has at least one source (Service Worker end event and/or Performance entry).
const fileSpec = (name: string) =>
  fc
    .record({
      swBytes: fc.option(fc.integer({ min: 1, max: 5_000_000 }), { nil: null }),
      perfBytes: fc.option(fc.integer({ min: 1, max: 5_000_000 }), { nil: null }),
      swCopies: fc.integer({ min: 1, max: 3 }),
      perfCopies: fc.integer({ min: 1, max: 3 }),
      query: fc.array(fc.constantFrom('', '?v=1', '?v=2', '#x'), { minLength: 6, maxLength: 6 }),
    })
    .filter((f) => f.swBytes !== null || f.perfBytes !== null)
    .map((f): FileSpec => ({ name, ...f }));

const names = ['main-A1.js', 'chunk-B2.js', 'chunk-C3.js', 'chunk-D4.js'];

const scenario = fc
  .subarray(names, { minLength: 1 })
  .chain((picked) => fc.tuple(...picked.map(fileSpec)))
  .chain((specs) => {
    const events: StatsEvent[] = [];
    for (const f of specs) {
      let q = 0;
      if (f.swBytes !== null) {
        for (let i = 0; i < f.swCopies; i++) {
          events.push({
            source: 'sw',
            msg: { type: 'end', url: BASE + f.name + f.query[q++ % 6], t: 100 + i, bytes: f.swBytes, durationMs: 10 },
          });
        }
      }
      if (f.perfBytes !== null) {
        for (let i = 0; i < f.perfCopies; i++) {
          events.push({
            source: 'perf',
            entry: {
              name: BASE + f.name + f.query[q++ % 6],
              startTime: 90,
              responseEnd: 110,
              decodedBodySize: f.perfBytes,
              encodedBodySize: f.perfBytes,
              transferSize: f.perfBytes,
            },
          });
        }
      }
    }
    return fc.tuple(fc.constant(specs), fc.shuffledSubarray(events, { minLength: events.length }));
  });

const run = (events: StatsEvent[]): StatsState => events.reduce((s, e) => reduce(s, e, ctx), EMPTY_STATS_STATE);

// Feature: angular-defer-playground, Property 1: Totals count each file once
describe('Property 1: Totals count each file once', () => {
  /**
   * **Validates: Requirements 2.1, 2.4, 3.4**
   */
  it('total equals the sum of one size per distinct normalized file, regardless of duplicates, query strings and order', () => {
    fc.assert(
      fc.property(scenario, ([specs, events]) => {
        const state = run(events);
        // Performance sizes take precedence over Service Worker bytes (Requirement 3.4).
        const expected = specs.reduce((sum, f) => sum + (f.perfBytes ?? f.swBytes ?? 0), 0);
        return Object.keys(state.records).length === specs.length && total(state) === expected;
      }),
      { numRuns: 100 },
    );
  });

  it('example: conflicting sizes for the same file keep the Performance size and count it once, in either order', () => {
    const perf: StatsEvent = {
      source: 'perf',
      entry: { name: BASE + 'a.js?x=1', startTime: 1, responseEnd: 5, decodedBodySize: 900, encodedBodySize: 300, transferSize: 350 },
    };
    const sw: StatsEvent = { source: 'sw', msg: { type: 'end', url: BASE + 'a.js', t: 5, bytes: 300, durationMs: 4 } };
    for (const events of [[perf, sw], [sw, perf]]) {
      const s = run(events);
      if (Object.keys(s.records).length !== 1 || total(s) !== 900) {
        throw new Error(`unexpected total ${total(s)}`);
      }
    }
  });
});
