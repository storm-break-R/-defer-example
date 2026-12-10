/**
 * @defer-demo section=prefetch demo=prefetch-idle trigger="on interaction; prefetch on idle"
 */
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';
import { renderChart } from './adapters/chart.adapter';

@Component({
  selector: 'app-prefetch-idle-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" data-testid="prefetch-idle-card">
      <strong>Prefetched on idle</strong>
      <p>This chunk was downloaded when the browser went idle, before you clicked.</p>
      <div class="host"></div>
    </div>
  `,
  styles: `.card { padding: 1rem; border: 1px solid #3f51b5; border-radius: 8px; } .host { min-height: 40px; }`,
})
export class PrefetchIdleCard implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: { destroy(): void } | undefined;

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.host');
      const card = this.el.nativeElement.querySelector<HTMLElement>('.card');
      if (!host || !card) return;
      this.handle = renderChart(host);
    });
  }

  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
