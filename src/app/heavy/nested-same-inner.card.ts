/** @defer-demo section=nested demo=nested-same trigger=on immediate (inner, nested in outer) */
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { renderMarkdown } from './adapters/markdown.adapter';

/** Inner card of the "same trigger" nested demo. Rendered by an inner `@defer (on immediate)`. */
@Component({
  selector: 'app-nested-same-inner-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card inner" data-testid="nested-same-inner">
      <strong>Inner card (markdown)</strong>
      <div #host></div>
    </div>
  `,
  styles: `
    .card {
      padding: 0.5rem 0.75rem;
      border: 1px solid #94a3b8;
      border-radius: 4px;
      background: #f8fafc;
    }
  `,
})
export class NestedSameInnerCard {
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');

  constructor() {
    afterNextRender(() => {
      const handle = renderMarkdown(this.host().nativeElement, '**Inner** content, loaded after the outer chunk.');
      if (!handle.ok) console.error('markdown adapter failed in NestedSameInnerCard');
    });
  }
}
