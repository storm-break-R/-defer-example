import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import { progressPercent } from './progress-percent';

// Feature: angular-defer-playground, Property 3: Progress is bounded and monotonic
describe('Property 3: Progress is bounded and monotonic', () => {
  /**
   * **Validates: Requirements 2.3**
   */
  it('returns null or 0..100, and never decreases as bytes grow', () => {
    const totals = fc.oneof(fc.constant(null), fc.integer({ min: -10, max: 100_000_000 }));
    const series = fc
      .array(fc.integer({ min: 0, max: 200_000_000 }), { minLength: 1, maxLength: 30 })
      .map((a) => [...a].sort((x, y) => x - y));

    fc.assert(
      fc.property(series, totals, fc.boolean(), (bytesSeries, total, compressed) => {
        let prev: number | null = null;
        for (const bytes of bytesSeries) {
          const p = progressPercent(bytes, total, compressed);
          if (p === null) {
            // null depends only on total/compressed, so it must be constant over the series
            if (prev !== null) return false;
            continue;
          }
          if (p < 0 || p > 100 || Number.isNaN(p)) return false;
          if (prev !== null && p < prev) return false;
          prev = p;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
