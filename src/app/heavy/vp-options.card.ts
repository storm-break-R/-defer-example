/* @defer-demo section=viewport-when demo=vp-options trigger=on viewport({rootMargin, threshold, scrollMargin}) */
import { Component, DestroyRef, afterNextRender, inject } from '@angular/core';
import { renderConfetti } from './adapters/confetti.adapter';

/** Deferred card for `on viewport` with an options object. Fires a confetti burst. */
@Component({
  selector: 'app-vp-options-card',
  template: `<p data-testid="vp-options-content">Loaded with custom rootMargin, threshold and scrollMargin.</p>`,
})
export class VpOptionsCard {
  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderConfetti();
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
