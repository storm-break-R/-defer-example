/* @defer-demo section=pitfalls demo=pit-direct trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderGsap } from './adapters/gsap.adapter';

/** Deferred card for `pit-direct`: imported directly from its own file, so it gets its own chunk. */
@Component({
  selector: 'app-pit-direct-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card" data-testid="pit-direct-content"><span class="tile">Direct import</span></div>`,
})
export class PitDirectCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderGsap(Array.from(host.querySelectorAll<HTMLElement>('.tile')));
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}