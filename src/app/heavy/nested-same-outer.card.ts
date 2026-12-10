/** @defer-demo section=nested demo=nested-same trigger=on immediate (outer, contains an inner on immediate) */
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, viewChild } from '@angular/core';
import { DeferStateDirective } from '../core/defer-state.directive';
import { renderMarkdown } from './adapters/markdown.adapter';
import { NestedSameInnerCard } from './nested-same-inner.card';

/**
 * Outer card of the "same trigger" demo. Its template holds the inner `@defer (on immediate)`.
 * The inner block only exists once this component renders, so the inner chunk is requested
 * after the outer chunk has arrived (a cascade).
 */
@Component({
  selector: 'app-nested-same-outer-card',
  imports: [NestedSameInnerCard, DeferStateDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card outer" data-testid="nested-same-outer">
      <strong>Outer card (markdown)</strong>
      <div #host></div>
      @defer (on immediate) {
        <span deferState="complete" deferDemo="nested-same-inner"></span>
        <app-nested-same-inner-card />
      } @placeholder {
        <span deferState="placeholder" deferDemo="nested-same-inner" data-testid="nested-same-inner-placeholder">
          Inner placeholder
        </span>
      } @loading {
        <span deferState="loading" deferDemo="nested-same-inner">Inner loading…</span>
      } @error {
        <span deferState="error" deferDemo="nested-same-inner">Inner failed to load</span>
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
export class NestedSameOuterCard {
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');

  constructor() {
    afterNextRender(() => {
      const handle = renderMarkdown(this.host().nativeElement, '**Outer** content.');
      if (!handle.ok) console.error('markdown adapter failed in NestedSameOuterCard');
    });
  }
}
