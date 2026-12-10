/**
 * @defer-demo section=prefetch demo=prefetch-idle-timeout trigger="on interaction; prefetch on idle(500)"
 */
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';
import { renderGsap } from './adapters/gsap.adapter';

@Component({
  selector: 'app-prefetch-idle-timeout-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" data-testid="prefetch-idle-timeout-card">
      <strong>Prefetched on idle(500)</strong>
      <p>The idle callback had a 500 ms timeout, so the download started at the latest after that.</p>
      <div class="host"></div>
    </div>
  `,
  styles: `.card { padding: 1rem; border: 1px solid #3f51b5; border-radius: 8px; } .host { min-height: 40px; }`,
})
export class PrefetchIdleTimeoutCard implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: { destroy(): void } | undefined;

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.host');
      const card = this.el.nativeElement.querySelector<HTMLElement>('.card');
      if (!host || !card) return;
      this.handle = renderGsap([card]);
    });
  }

  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
