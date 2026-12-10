/** @defer-demo section=nested demo=nested-different trigger=on interaction (inner, nested in outer on viewport) */
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, viewChild } from '@angular/core';
import { renderChart } from './adapters/chart.adapter';

/** Inner card of the "different triggers" nested demo. Loads on a click inside the outer card. */
@Component({
  selector: 'app-nested-different-inner-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card inner" data-testid="nested-different-inner">
      <strong>Inner card (chart)</strong>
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
export class NestedDifferentInnerCard {
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');

  constructor() {
    afterNextRender(() => {
      const handle = renderChart(this.host().nativeElement);
      if (!handle.ok) console.error('chart adapter failed in NestedDifferentInnerCard');
    });
  }
}
