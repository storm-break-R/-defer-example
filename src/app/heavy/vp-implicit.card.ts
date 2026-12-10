/* @defer-demo section=viewport-when demo=vp-implicit trigger=on viewport */
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderGsap } from './adapters/gsap.adapter';

/** Deferred card for `on viewport` (placeholder is watched). Animates three tiles with GSAP. */
@Component({
  selector: 'app-vp-implicit-card',
  template: `
    <div class="tiles" data-testid="vp-implicit-content">
      <div class="tile">Loaded</div>
      <div class="tile">when the</div>
      <div class="tile">placeholder scrolled in</div>
    </div>
  `,
  styles: `
    .tiles { display: flex; gap: 0.5rem; }
    .tile { padding: 1rem; background: #e0e7ff; border-radius: 6px; }
  `,
})
export class VpImplicitCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const handle = renderGsap(Array.from(host.querySelectorAll<HTMLElement>('.tile')));
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
