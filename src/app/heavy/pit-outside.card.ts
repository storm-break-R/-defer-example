/* @defer-demo section=pitfalls demo=pit-outside trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject } from '@angular/core';
import { renderConfetti } from './adapters/confetti.adapter';

/** Card used in a `@defer` block and also (hidden) outside it in the same template. */
@Component({
  selector: 'app-pit-outside-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card" data-testid="pit-outside-content">Referenced outside the block too</div>`,
})
export class PitOutsideCard {
  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderConfetti();
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}