/**
 * @defer-demo section=basics demo=basic-idle trigger=on idle
 */
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, OnDestroy } from '@angular/core';
import { AdapterHandle, renderChart } from './adapters/chart.adapter';

/** Heavy component (Chart.js) for the default-idle @defer demo. */
@Component({
  selector: 'app-basic-idle-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Chart.js is loaded and rendered.</p>`,
  styles: `:host { display: block; max-width: 420px; }`,
})
export class BasicIdleCard implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: AdapterHandle | undefined;
  constructor() {
    afterNextRender(() => {
      this.handle = renderChart(this.host.nativeElement);
    });
  }
  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
