import * as fc from 'fast-check';
import { describe, it } from 'vitest';
import { DeferBlockState, DeferStateService } from './defer-state.service';

// Feature: angular-defer-playground, Property 13: Latest reported state wins
describe('Property 13: Latest reported state wins', () => {
  const state = fc.constantFrom<DeferBlockState>('placeholder', 'loading', 'complete', 'error');
  const demoId = fc.constantFrom('demo-a', 'demo-b', 'demo-c');
  const report = fc.record({ demoId, state });

  /**
   * **Validates: Requirements 7.4**
   */
  it('current(demoId) equals the last state reported for that demo, unaffected by other demos', () => {
    fc.assert(
      fc.property(fc.array(report, { maxLength: 50 }), (reports) => {
        const service = new DeferStateService();
        reports.forEach((r, i) => service.report(r.demoId, r.state, i));

        for (const id of ['demo-a', 'demo-b', 'demo-c']) {
          const own = reports.filter((r) => r.demoId === id);
          const expected = own.length ? own[own.length - 1].state : null;
          if (service.current(id) !== expected) return false;
        }
        return true;
      }),
      { numRuns: 100 },
    );
  });
});
