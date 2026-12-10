import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import { remainingFraction } from './countdown';

// Feature: angular-defer-playground, Property 14: Countdown fraction
describe('Property 14: Countdown fraction', () => {
  const elapsed = fc.double({ min: 0, max: 1e7, noNaN: true });
  const duration = fc.double({ min: 1e-3, max: 1e7, noNaN: true });

  /**
   * **Validates: Requirements 9.7**
   */
  it('is within 0..1, never increases with elapsed time, and is 0 at or beyond the duration', () => {
    fc.assert(
      fc.property(elapsed, elapsed, duration, (a, b, d) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        const fLo = remainingFraction(lo, d);
        const fHi = remainingFraction(hi, d);
        if (fLo < 0 || fLo > 1 || fHi < 0 || fHi > 1) return false;
        if (fHi > fLo) return false;
        if (hi >= d && fHi !== 0) return false;
        return true;
      }),
      { numRuns: 200 },
    );
  });
});
