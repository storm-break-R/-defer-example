/* @defer-demo section=pitfalls demo=pit-barrel trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderGsap } from '../adapters/gsap.adapter';

/** Card used inside the `@defer` block of `pit-barrel`, but imported through the barrel file. */
@Component({
  selector: 'app-pit-barrel-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card" data-testid="pit-barrel-content"><span class="tile">Barrel import</span></div>`,
})
export class PitBarrelCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderGsap(Array.from(host.querySelectorAll<HTMLElement>('.tile')));
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}