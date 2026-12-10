import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import {
  ChunkManifest,
  EMPTY_STATS_STATE,
  StatsContext,
  StatsEvent,
  StatsState,
  reduce,
} from './chunk-stats.reducer';
import type { DeferBlockState } from './defer-state.service';

// Feature: angular-defer-playground, Property 4: Prefetched label rule
describe('Property 4: Prefetched label rule', () => {
  const KEY = 'chunk-A.js';
  const DEMO = 'demo-x';
  const ctxBase = { baseHref: 'http://h/', bootTime: 0 };

  const label = fc.constantFrom(
    'on viewport; prefetch on idle',
    'on interaction; prefetch on hover',
    'on idle',
    'on viewport',
    'when cond',
    undefined,
  );
  const hasDemo = fc.boolean();
  const stateArb = fc.constantFrom<DeferBlockState>('placeholder', 'loading', 'complete', 'error');
  const historyArb = fc.array(fc.record({ state: stateArb, t: fc.integer({ min: 0, max: 100 }) }), {
    maxLength: 12,
  });
  const endT = fc.integer({ min: 0, max: 100 });

  /**
   * **Validates: Requirements 2.6, 11.4**
   */
  it('is prefetched iff the label contains "prefetch" and the demo state at the end time is placeholder', () => {
    fc.assert(
      fc.property(
        label,
        hasDemo,
        historyArb,
        endT,
        fc.integer({ min: 0, max: 12 }),
        (triggerLabel, withDemo, history, t, endPos) => {
          const manifest: ChunkManifest = {
            initial: [],
            chunks: {
              [KEY]: {
                kind: 'component',
                demoId: withDemo ? DEMO : undefined,
                triggerLabel,
              },
            },
          };
          const ctx: StatsContext = { ...ctxBase, manifest };

          const events: StatsEvent[] = history.map((h) => ({
            source: 'state',
            demoId: DEMO,
            state: h.state,
            t: h.t,
          }));
          const end: StatsEvent = {
            source: 'sw',
            msg: { type: 'end', url: `http://h/${KEY}`, t, bytes: 100, durationMs: 0 },
          };
          // The end event may arrive at any position relative to state reports.
          events.splice(Math.min(endPos, events.length), 0, end);

          let s: StatsState = EMPTY_STATS_STATE;
          for (const ev of events) s = reduce(s, ev, ctx);

          // Oracle: latest state with t <= end time; later arrival wins ties.
          let latest: { state: DeferBlockState; t: number } | null = null;
          for (const h of history) {
            if (h.t <= t && (latest === null || h.t >= latest.t)) latest = h;
          }
          const expected =
            !!triggerLabel?.includes('prefetch') && withDemo && latest?.state === 'placeholder';

          return s.records[KEY].prefetched === expected;
        },
      ),
      { numRuns: 200 },
    );
  });
});
