/* @defer-demo section=triggers demo=trig-hover-ref trigger=on hover(ref) */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderChart } from './adapters/chart.adapter';

/** Deferred card for the `trig-hover-ref` demo. */
@Component({
  selector: 'app-trig-hover-ref-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Hover (ref)</h4><div class="out"></div></div>`,
})
export class TrigHoverRefCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.out')!;
      const handle = renderChart(host);
      this.destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
