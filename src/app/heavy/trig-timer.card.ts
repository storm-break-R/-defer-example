/* @defer-demo section=triggers demo=trig-timer trigger=on timer(2s) */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderChart } from './adapters/chart.adapter';

/** Deferred card for the `trig-timer` demo. */
@Component({
  selector: 'app-trig-timer-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Timer</h4><div class="out"></div></div>`,
})
export class TrigTimerCard {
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
