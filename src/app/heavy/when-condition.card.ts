/* @defer-demo section=viewport-when demo=when-condition trigger=when condition */
import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { renderMarkdown } from './adapters/markdown.adapter';

const SOURCE = `### Loaded by \`when\`

The condition became **true**, so this chunk was fetched and rendered.
It stays on screen even when the condition goes back to *false*.`;

/** Deferred card for `when condition`. Renders markdown. */
@Component({
  selector: 'app-when-condition-card',
  template: `<div class="md" data-testid="when-content"></div>`,
})
export class WhenConditionCard {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const target = host.querySelector<HTMLElement>('.md');
      if (!target) return;
      const handle = renderMarkdown(target, SOURCE);
      destroyRef.onDestroy(() => handle.destroy());
    });
  }
}
