/** @defer-demo section=nested demo=nested-different trigger=on viewport (outer, contains an inner on interaction) */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeferStateDirective } from '../core/defer-state.directive';
import { NestedDifferentInnerCard } from './nested-different-inner.card';

/**
 * Outer card of the "different triggers" demo. Its inner block waits for a click,
 * so the inner chunk is not requested together with the outer one.
 */
@Component({
  selector: 'app-nested-different-outer-card',
  imports: [NestedDifferentInnerCard, DeferStateDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card outer" data-testid="nested-different-outer">
      <strong>Outer card (loaded on viewport)</strong>
      @defer (on interaction) {
        <span deferState="complete" deferDemo="nested-different-inner"></span>
        <app-nested-different-inner-card />
      } @placeholder {
        <button type="button" deferState="placeholder" deferDemo="nested-different-inner" data-testid="nested-different-inner-placeholder">
          Click to load the inner chart
        </button>
      } @loading {
        <span deferState="loading" deferDemo="nested-different-inner">Inner loading…</span>
      } @error {
        <span deferState="error" deferDemo="nested-different-inner">Inner failed to load</span>
      }
    </div>
  `,
  styles: `
    .card {
      display: grid;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid #64748b;
      border-radius: 4px;
    }
  `,
})
export class NestedDifferentOuterCard {}
