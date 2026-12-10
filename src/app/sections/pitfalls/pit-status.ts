import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChunkStatsService } from '../../core/chunk-stats.service';
import { DeferStateService } from '../../core/defer-state.service';
import { formatBytes } from '../../core/util/format-bytes';

/**
 * Result line under a pitfall demo: the plain-language cause, the initial bundle size and,
 * once the block rendered, whether a separate chunk was downloaded for this demo.
 */
@Component({
  selector: 'app-pit-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pit-status" [attr.data-demo-id]="demoId()">
      <p class="cause" data-testid="pit-cause"><strong>Why:</strong> {{ cause() }}</p>
      <p class="size" data-testid="pit-initial-size">Initial bundle size: {{ initialSize() }}</p>
      @if (rendered()) {
        @if (hasChunk()) {
          <p class="badge ok" data-testid="pit-chunk-badge">A separate chunk was downloaded for this demo.</p>
        } @else {
          <p class="badge warn" data-testid="pit-no-chunk">
            No separate chunk was downloaded. Initial bundle: {{ initialSize() }}
          </p>
        }
      } @else {
        <p class="hint" data-testid="pit-hint">Trigger the block to see whether a chunk is downloaded.</p>
      }
    </div>
  `,
  styles: `
    p { margin: 0.25rem 0; }
    .badge { padding: 0.25rem 0.5rem; border-radius: 4px; display: inline-block; }
    .ok { background: #dcfce7; color: #14532d; }
    .warn { background: #fef3c7; color: #78350f; }
    .hint { color: #555; }
  `,
})
export class PitStatus {
  private readonly stats = inject(ChunkStatsService);
  private readonly deferState = inject(DeferStateService);

  readonly demoId = input.required<string>();
  readonly cause = input.required<string>();

  protected readonly rendered = computed(() => this.deferState.current(this.demoId()) === 'complete');
  protected readonly initialSize = computed(() => formatBytes(this.stats.initialBytes()));
  protected readonly hasChunk = computed(() => {
    const manifest = this.stats.manifest();
    const id = this.demoId();
    return this.stats
      .files()
      .some(
        (f) =>
          f.kind === 'deferred' &&
          f.status === 'done' &&
          (manifest ? manifest.chunks[f.key]?.demoId === id : true),
      );
  });
}