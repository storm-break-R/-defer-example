import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChunkStatsService } from '../../core/chunk-stats.service';
import { displayName } from '../../core/util/display-name';

/**
 * Waterfall of the chunks that belong to one demo. It reuses the stats waterfall
 * (`ChunkStatsService.waterfall`) and keeps only the bars whose manifest entry has this demo id.
 * The time axis spans only these bars so the cascade or the gap is easy to see.
 */
@Component({
  selector: 'app-nested-waterfall',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="wf" [attr.data-demo-id]="demoId()" data-testid="nested-waterfall">
      <figcaption>{{ heading() }}</figcaption>
      @for (b of bars(); track b.key) {
        <div class="row" data-testid="nested-wf-row" [attr.data-key]="b.key">
          <span class="label">{{ b.label }}</span>
          <span class="track">
            <span class="bar" data-testid="nested-wf-bar" [style.left.%]="b.left" [style.width.%]="b.width"></span>
          </span>
          <span class="start">{{ b.startText }}</span>
        </div>
      } @empty {
        <p class="empty" data-testid="nested-wf-empty">
          {{ stats.manifest() ? 'No chunk downloaded yet.' : 'Run npm run demo to see named chunks here.' }}
        </p>
      }
    </figure>
  `,
  styles: `
    .wf {
      margin: 0;
      padding: 0.5rem;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
    }
    figcaption {
      font-weight: 600;
      margin-bottom: 0.5rem;
    }
    .row {
      display: grid;
      grid-template-columns: 7rem 1fr 4rem;
      gap: 0.5rem;
      align-items: center;
      font-size: 0.75rem;
    }
    .label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .track {
      position: relative;
      height: 0.6rem;
      background: #f0f0f0;
    }
    .bar {
      position: absolute;
      top: 0;
      bottom: 0;
      background: #2e9d6b;
    }
    .empty {
      margin: 0;
      color: #555;
      font-size: 0.8rem;
    }
  `,
})
export class NestedWaterfall {
  protected readonly stats = inject(ChunkStatsService);

  readonly demoId = input.required<string>();
  readonly heading = input.required<string>();

  protected readonly bars = computed(() => {
    const manifest = this.stats.manifest();
    if (!manifest) return [];
    const mine = this.stats
      .waterfall()
      .bars.filter((b) => manifest.chunks[b.key]?.demoId === this.demoId())
      .sort((a, b) => a.start - b.start);
    if (mine.length === 0) return [];
    const spanStart = Math.min(...mine.map((b) => b.start));
    const spanEnd = Math.max(...mine.map((b) => b.end));
    const span = spanEnd - spanStart;
    return mine.map((b) => {
      const width = span > 0 ? Math.max(1, ((b.end - b.start) / span) * 100) : 100;
      const left = span > 0 ? ((b.start - spanStart) / span) * 100 : 0;
      return {
        key: b.key,
        label: displayName(b.key, manifest).primary,
        left: Math.min(left, 100 - Math.min(width, 100)),
        width: Math.min(width, 100),
        startText: `+${Math.round(b.start - spanStart)} ms`,
      };
    });
  });
}
