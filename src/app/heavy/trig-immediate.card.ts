/* @defer-demo section=triggers demo=trig-immediate trigger=on immediate */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderMarkdown } from './adapters/markdown.adapter';

/** Deferred card for the `trig-immediate` demo. */
@Component({
  selector: 'app-trig-immediate-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card"><h4>Immediate</h4><div class="out"></div></div>`,
})
export class TrigImmediateCard {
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
