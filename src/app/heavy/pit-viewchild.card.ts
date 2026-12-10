/* @defer-demo section=pitfalls demo=pit-viewchild trigger=on interaction */
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderMarkdown } from './adapters/markdown.adapter';

/** Card used in a `@defer` block and also queried with `viewChild()` by its host. */
@Component({
  selector: 'app-pit-viewchild-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="card" data-testid="pit-viewchild-content"><div class="out"></div></div>`,
})
export class PitViewChildCard {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const out = el.querySelector<HTMLElement>('.out');
      if (!out) return;
      const handle = renderMarkdown(out, '**Queried** with `viewChild()`.');
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}