/* @defer-demo section=advanced demo=custom-idle trigger=on idle (Custom_Idle_Service) */
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderChart } from './adapters/chart.adapter';

/** Deferred card for the `custom-idle` demo. Renders a Chart.js chart. */
@Component({
  selector: 'app-custom-idle-card',
  template: `<p>Loaded through the custom idle service.</p>`,
  styles: `:host { display: block; max-width: 420px; }`,
})
export class CustomIdleCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderChart(host);
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
