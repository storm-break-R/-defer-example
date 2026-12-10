/* @defer-demo section=pitfalls demo=pit-ngmodule trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderLottie } from '../adapters/lottie.adapter';

/** Non-standalone card declared in `LegacyModule`. */
@Component({
  selector: 'app-legacy-card',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card" data-testid="pit-ngmodule-content"><span>NgModule-based card</span><div class="anim"></div></div>`,
})
export class LegacyCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const target = host.querySelector<HTMLElement>('.anim');
      if (!target) return;
      const handle = renderLottie(target);
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}