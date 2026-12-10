/**
 * @defer-demo section=basics demo=loading-params trigger=on interaction; @loading (after 100ms; minimum 1s)
 */
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, OnDestroy } from '@angular/core';
import { AdapterHandle, renderLottie } from './adapters/lottie.adapter';

/** Heavy component (lottie-web) for the @loading (after; minimum) demo. */
@Component({
  selector: 'app-loading-params-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="lottie-host" aria-label="Lottie animation" role="img"></div>`,
  styles: `.lottie-host { width: 100px; height: 100px; }`,
})
export class LoadingParamsCard implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: AdapterHandle | undefined;
  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement.querySelector<HTMLElement>('.lottie-host');
      if (el) this.handle = renderLottie(el);
    });
  }
  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
