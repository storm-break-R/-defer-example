/**
 * @defer-demo section=prefetch demo=prefetch-hover trigger="on interaction; prefetch on hover"
 */
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';
import { renderLottie } from './adapters/lottie.adapter';

@Component({
  selector: 'app-prefetch-hover-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" data-testid="prefetch-hover-card">
      <strong>Prefetched on hover</strong>
      <p>Hovering started the download. The click then rendered the content.</p>
      <div class="host"></div>
    </div>
  `,
  styles: `.card { padding: 1rem; border: 1px solid #3f51b5; border-radius: 8px; } .host { min-height: 40px; }`,
})
export class PrefetchHoverCard implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: { destroy(): void } | undefined;

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.host');
      const card = this.el.nativeElement.querySelector<HTMLElement>('.card');
      if (!host || !card) return;
      this.handle = renderLottie(host);
    });
  }

  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
