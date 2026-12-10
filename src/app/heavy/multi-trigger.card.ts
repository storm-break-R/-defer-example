/**
 * @defer-demo section=prefetch demo=multi-trigger trigger="on hover; on timer(5s)"
 */
import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';
import { renderConfetti } from './adapters/confetti.adapter';

@Component({
  selector: 'app-multi-trigger-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" data-testid="multi-trigger-card">
      <strong>Multiple triggers</strong>
      <p>Whichever trigger fired first (hover or the 5 s timer) loaded this content.</p>
      <div class="host"></div>
    </div>
  `,
  styles: `.card { padding: 1rem; border: 1px solid #3f51b5; border-radius: 8px; } .host { min-height: 40px; }`,
})
export class MultiTriggerCard implements OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: { destroy(): void } | undefined;

  constructor() {
    afterNextRender(() => {
      const host = this.el.nativeElement.querySelector<HTMLElement>('.host');
      const card = this.el.nativeElement.querySelector<HTMLElement>('.card');
      if (!host || !card) return;
      this.handle = renderConfetti();
    });
  }

  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
