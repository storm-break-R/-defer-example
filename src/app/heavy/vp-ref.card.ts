/* @defer-demo section=viewport-when demo=vp-ref trigger=on viewport(ref) */
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderLottie } from './adapters/lottie.adapter';

/** Deferred card for `on viewport(ref)` (a separate element is watched). Plays a Lottie animation. */
@Component({
  selector: 'app-vp-ref-card',
  template: `
    <div class="lottie-wrap" data-testid="vp-ref-content">
      <div class="lottie" style="width: 100px; height: 100px"></div>
      <p>Loaded because the referenced element entered the viewport.</p>
    </div>
  `,
})
export class VpRefCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const target = host.querySelector<HTMLElement>('.lottie');
      if (!target) return;
      const handle = renderLottie(target);
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
