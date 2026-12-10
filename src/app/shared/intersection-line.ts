import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { formatRootMargin, parseRootMargin } from '../core/util';
import type { MarginValue } from '../core/util';

/** CSS inset for one side: a positive rootMargin grows the area, a negative one shrinks it. */
function inset(v: MarginValue): string {
  return `${v.value === 0 ? 0 : -v.value}${v.unit}`;
}

/**
 * Visualises the viewport and the `rootMargin` offset used by `on viewport` options.
 * The solid frame is the viewport; the dashed frame is the area the observer uses.
 */
@Component({
  selector: 'app-intersection-line',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="line" data-testid="intersection-line">
      <div class="viewport" data-testid="il-viewport">
        <span class="label">viewport</span>
        <div
          class="root"
          data-testid="il-root"
          [style.top]="offsets().top"
          [style.right]="offsets().right"
          [style.bottom]="offsets().bottom"
          [style.left]="offsets().left"
        >
          <span class="label">rootMargin area</span>
        </div>
      </div>
      <figcaption data-testid="il-caption">rootMargin: {{ normalized() }}</figcaption>
    </figure>
  `,
  styles: `
    .line { margin: 1rem 0; }
    .viewport { position: relative; height: 140px; margin: 40px; border: 2px solid #334155; border-radius: 6px; }
    .root { position: absolute; border: 2px dashed #2563eb; background: rgba(37, 99, 235, 0.08); }
    .label { position: absolute; top: 2px; left: 6px; font-size: 0.75rem; color: #475569; }
    figcaption { font-family: monospace; font-size: 0.85rem; text-align: center; }
  `,
})
export class IntersectionLine {
  readonly rootMargin = input('0px');

  private readonly margin = computed(() => parseRootMargin(this.rootMargin()));

  protected readonly offsets = computed(() => {
    const m = this.margin();
    return {
      top: inset(m.top),
      right: inset(m.right),
      bottom: inset(m.bottom),
      left: inset(m.left),
    };
  });

  protected readonly normalized = computed(() => formatRootMargin(this.margin()));
}
