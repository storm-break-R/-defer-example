/* @defer-demo section=triggers demo=trig-interaction-implicit trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderLottie } from './adapters/lottie.adapter';

/** Deferred card for the `trig-interaction-implicit` demo. */
@Component({
  selector: 'app-trig-interaction-implicit-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Interaction (implicit)</h4><div class="out"></div></div>`,
})
export class TrigInteractionImplicitCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.out')!;
      const handle = renderLottie(host);
      this.destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
