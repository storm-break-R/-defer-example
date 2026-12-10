/* @defer-demo section=triggers demo=trig-idle-timeout trigger=on idle(500) */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderGsap } from './adapters/gsap.adapter';

/** Deferred card for the `trig-idle-timeout` demo. */
@Component({
  selector: 'app-trig-idle-timeout-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Idle with timeout</h4><div class="box">A</div><div class="box">B</div><div class="box">C</div></div>`,
})
export class TrigIdleTimeoutCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const targets = Array.from(this.el.nativeElement.querySelectorAll<HTMLElement>('.box'));
      const handle = renderGsap(targets);
      this.destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
