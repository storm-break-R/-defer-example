/**
 * @defer-demo section=basics demo=placeholder-min trigger=on interaction; @placeholder (minimum 500ms)
 */
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, OnDestroy } from '@angular/core';
import { AdapterHandle, renderGsap } from './adapters/gsap.adapter';

/** Heavy component (GSAP) for the @placeholder (minimum) demo. */
@Component({
  selector: 'app-placeholder-min-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="boxes">
      <span class="box">A</span><span class="box">B</span><span class="box">C</span>
    </div>
  `,
  styles: `
    .boxes { display: flex; gap: 0.5rem; }
    .box { display: inline-block; padding: 0.75rem 1rem; background: #3f51b5; color: #fff; border-radius: 4px; }
  `,
})
export class PlaceholderMinCard implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: AdapterHandle | undefined;
  constructor() {
    afterNextRender(() => {
      const targets = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.box'));
      this.handle = renderGsap(targets);
    });
  }
  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
