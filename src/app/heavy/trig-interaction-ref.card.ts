/* @defer-demo section=triggers demo=trig-interaction-ref trigger=on interaction(ref) */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderConfetti } from './adapters/confetti.adapter';

/** Deferred card for the `trig-interaction-ref` demo. */
@Component({
  selector: 'app-trig-interaction-ref-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Interaction (ref)</h4><p>Confetti!</p></div>`,
})
export class TrigInteractionRefCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const handle = renderConfetti();
      this.destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
