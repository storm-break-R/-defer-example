import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import { countUp } from './count-up';

// Feature: angular-defer-playground, Property 16: Count-up interpolation
describe('Property 16: Count-up interpolation', () => {
  const value = fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true });
  const progress = fc.double({ min: 0, max: 1, noNaN: true });

  /**
   * **Validates: Requirements 15.4**
   */
  it('stays between from and to, hits both endpoints, and is monotonic in p', () => {
    fc.assert(
      fc.property(value, value, progress, progress, (from, to, p1, p2) => {
        const lo = Math.min(from, to);
        const hi = Math.max(from, to);
        const a = countUp(from, to, Math.min(p1, p2));
        const b = countUp(from, to, Math.max(p1, p2));

        if (a < lo || a > hi || b < lo || b > hi) return false;
        if (countUp(from, to, 0) !== from) return false;
        if (countUp(from, to, 1) !== to) return false;
        // monotonic: moves toward `to` as p grows
        return from <= to ? a <= b : a >= b;
      }),
      { numRuns: 200 },
    );
  });
});
