import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import { formatRootMargin, MarginValue, parseRootMargin } from './root-margin';

const marginValue: fc.Arbitrary<MarginValue> = fc.record({
  value: fc.integer({ min: -2000, max: 2000 }).map((n) => n / 4),
  unit: fc.constantFrom<'px' | '%'>('px', '%'),
});

const margin = fc.record({
  top: marginValue,
  right: marginValue,
  bottom: marginValue,
  left: marginValue,
});

const fmt = (v: MarginValue) => `${v.value}${v.unit}`;

// Feature: angular-defer-playground, Property 15: Root margin round trip
describe('Property 15: Root margin round trip', () => {
  /**
   * **Validates: Requirements 10.6**
   */
  it('parseRootMargin(formatRootMargin(m)) equals m', () => {
    fc.assert(
      fc.property(margin, (m) => {
        const parsed = parseRootMargin(formatRootMargin(m));
        return JSON.stringify(parsed) === JSON.stringify(m);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * **Validates: Requirements 10.6**
   */
  it('expands one to four shorthand values to four sides following CSS rules', () => {
    fc.assert(
      fc.property(fc.array(marginValue, { minLength: 1, maxLength: 4 }), (vs) => {
        const m = parseRootMargin(vs.map(fmt).join(' '));
        const top = vs[0];
        const right = vs[1] ?? top;
        const bottom = vs[2] ?? top;
        const left = vs[3] ?? right;
        return (
          JSON.stringify(m) === JSON.stringify({ top, right, bottom, left })
        );
      }),
      { numRuns: 200 },
    );
  });
});
