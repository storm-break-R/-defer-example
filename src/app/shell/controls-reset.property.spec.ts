import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ChunkRecord, StatsState } from '../core/chunk-stats.reducer';
import { ControlsState, resetControls } from './controls-reset';

const nullableNum = fc.option(fc.double({ min: 0, max: 1e7, noNaN: true }), { nil: null });

const record: fc.Arbitrary<ChunkRecord> = fc.record({
  key: fc.string({ minLength: 1 }),
  kind: fc.constantFrom('initial', 'deferred'),
  status: fc.constantFrom('downloading', 'done', 'failed'),
  startedAt: nullableNum,
  endedAt: nullableNum,
  bytesReceived: fc.nat(),
  totalBytes: fc.option(fc.nat(), { nil: null }),
  sizeBytes: fc.option(fc.nat(), { nil: null }),
  transferBytes: fc.option(fc.nat(), { nil: null }),
  compressed: fc.boolean(),
  prefetched: fc.boolean(),
  seenBy: fc.subarray(['sw', 'perf'] as const) as fc.Arbitrary<('sw' | 'perf')[]>,
  swBytes: fc.option(fc.nat(), { nil: null }),
}) as fc.Arbitrary<ChunkRecord>;

const stats: fc.Arbitrary<StatsState> = fc.record({
  records: fc.dictionary(fc.string({ minLength: 1 }), record),
  stateHistory: fc.dictionary(
    fc.string({ minLength: 1 }),
    fc.array(
      fc.record({
        state: fc.constantFrom('placeholder', 'loading', 'complete', 'error'),
        t: fc.double({ min: 0, max: 1e7, noNaN: true }),
      }),
    ),
  ),
}) as fc.Arbitrary<StatsState>;

const controls: fc.Arbitrary<ControlsState> = fc.record({
  delayMs: fc.integer({ min: 0, max: 5000 }),
  broken: fc.array(fc.string()),
  stats,
});

// Feature: angular-defer-playground, Property 11: Reset preserves delay and clears the rest
describe('Property 11: Reset preserves delay and clears the rest', () => {
  /**
   * **Validates: Requirements 5.6, 5.7**
   */
  it('keeps the delay, empties the broken set and the statistics', () => {
    fc.assert(
      fc.property(controls, (state) => {
        const result = resetControls(state);
        expect(result.delayMs).toBe(state.delayMs);
        expect(result.broken).toEqual([]);
        expect(result.stats.records).toEqual({});
        expect(result.stats.stateHistory).toEqual({});
      }),
      { numRuns: 100 },
    );
  });
});
