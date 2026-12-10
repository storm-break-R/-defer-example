/* @defer-demo section=advanced demo=aria-live trigger=on timer(2s) */
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderLottie } from './adapters/lottie.adapter';

/** Deferred card for the `aria-live` demo. Plays a Lottie animation. */
@Component({
  selector: 'app-aria-live-card',
  template: `
    <div class="lottie" style="width: 80px; height: 80px"></div>
    <p>Content loaded and announced to screen readers.</p>
  `,
})
export class AriaLiveCard {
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
