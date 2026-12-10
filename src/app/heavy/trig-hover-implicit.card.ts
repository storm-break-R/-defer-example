/* @defer-demo section=triggers demo=trig-hover-implicit trigger=on hover */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderMarkdown } from './adapters/markdown.adapter';

/** Deferred card for the `trig-hover-implicit` demo. */
@Component({
  selector: 'app-trig-hover-implicit-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Hover (implicit)</h4><div class="out"></div></div>`,
})
export class TrigHoverImplicitCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.out')!;
      const handle = renderMarkdown(host, '**Loaded** by the trigger.\n\n- one\n- two');
      this.destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
