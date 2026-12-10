import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ChunkStatsService } from '../core/chunk-stats.service';
import { ChunkManifestService } from '../core/manifest/chunk-manifest.service';
import { countUp } from '../core/util/count-up';
import { displayName } from '../core/util/display-name';
import { formatBytes } from '../core/util/format-bytes';
import { progressPercent } from '../core/util/progress-percent';

const COUNT_UP_MS = 400;
const MIN_BAR_PERCENT = 0.5;

/** Live Stats_Panel: totals, current download, file list, split bar and waterfall. */
@Component({
  selector: 'app-stats-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="panel-title">Downloaded JavaScript</h2>
    <p class="panel-total" data-testid="total" [attr.data-bytes]="stats.totalBytes()">
      {{ totalText() }}
    </p>

    <section aria-label="Current download" data-testid="current-section">
      @if (currentView(); as cur) {
        <div class="current" data-testid="current">
          <span class="name" data-testid="current-name">{{ cur.name.primary }}</span>
          @if (cur.name.secondary) {
            <span class="raw" data-testid="current-raw">{{ cur.name.secondary }}</span>
          }
          @if (cur.percent === null) {
            <progress data-testid="current-progress" aria-label="Download progress"></progress>
          } @else {
            <progress
              data-testid="current-progress"
              aria-label="Download progress"
              max="100"
              [value]="cur.percent"
            ></progress>
          }
          <span class="bytes" data-testid="current-bytes">{{ cur.bytesText }}</span>
        </div>
      } @else {
        <p class="panel-idle" data-testid="idle">Idle: no chunk is downloading.</p>
      }
    </section>

    <section aria-label="Initial versus deferred" data-testid="split">
      <div class="split-bar" role="img" [attr.aria-label]="splitLabel()">
        <span class="seg initial" data-testid="split-initial" [style.width.%]="split().initialPct"></span>
        <span class="seg deferred" data-testid="split-deferred" [style.width.%]="split().deferredPct"></span>
      </div>
      <p class="split-legend" data-testid="split-legend">{{ splitLabel() }}</p>
    </section>

    <ul class="panel-files" data-testid="files">
      @for (f of fileViews(); track f.key) {
        <li class="file" data-testid="file" [attr.data-key]="f.key">
          <span class="name" data-testid="file-name">{{ f.name.primary }}</span>
          @if (f.name.secondary) {
            <span class="raw" data-testid="file-raw">{{ f.name.secondary }}</span>
          }
          <span class="badge" [class]="'badge ' + f.kind" data-testid="badge-kind">{{ f.kind }}</span>
          @if (f.prefetched) {
            <span class="badge prefetched" data-testid="badge-prefetched">prefetched</span>
          }
          @if (f.status === 'failed') {
            <span class="badge failed" data-testid="badge-failed">failed</span>
          }
          <span class="size" data-testid="file-size">{{ f.sizeText }}</span>
        </li>
      }
    </ul>

    <section aria-label="Waterfall" data-testid="waterfall">
      @for (b of waterfallBars(); track b.key) {
        <div class="wf-row" data-testid="wf-row" [attr.data-key]="b.key">
          <span class="wf-label">{{ b.label }}</span>
          <span class="wf-track">
            <span
              class="wf-bar"
              [class]="'wf-bar ' + b.kind + ' ' + b.status"
              data-testid="wf-bar"
              [style.left.%]="b.left"
              [style.width.%]="b.width"
            ></span>
          </span>
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
      padding: 1rem;
    }
    .panel-title {
      margin: 0 0 0.5rem;
      font-size: 1rem;
    }
    .panel-total {
      margin: 0;
      font-variant-numeric: tabular-nums;
      font-size: 1.75rem;
      font-weight: 600;
    }
    .panel-idle {
      color: #555;
    }
    .current {
      display: grid;
      gap: 0.25rem;
    }
    .raw {
      color: #666;
      font-size: 0.8rem;
    }
    progress {
      width: 100%;
    }
    .split-bar {
      display: flex;
      height: 0.75rem;
      background: #e5e5e5;
      border-radius: 0.375rem;
      overflow: hidden;
    }
    progress {
      appearance: none;
      height: 0.6rem;
      border: 0;
      border-radius: 0.3rem;
      overflow: hidden;
      background: #e5e5e5;
      accent-color: #2e9d6b;
    }
    progress::-webkit-progress-bar {
      background: #e5e5e5;
    }
    progress::-webkit-progress-value {
      background: #2e9d6b;
      transition: width 0.25s ease-out;
    }
    progress::-moz-progress-bar {
      background: #2e9d6b;
    }
    .seg {
      transition: width 0.4s ease;
    }
    /* Initial bundle: grows from the left as soon as it is measured. */
    .seg.initial {
      background: #3b6fd4;
      transform-origin: left center;
      animation: seg-grow 0.5s ease-out both;
    }
    /* Deferred chunks: fade and slide in after the initial segment, then pulse once. */
    .seg.deferred {
      background: #2e9d6b;
      animation:
        seg-slide-in 0.5s ease-out 0.15s both,
        seg-pulse 0.6s ease-out 0.65s 1;
    }
    @keyframes seg-grow {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    @keyframes seg-slide-in {
      from {
        opacity: 0;
        transform: translateX(-0.75rem);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    @keyframes seg-pulse {
      50% {
        filter: brightness(1.3);
      }
    }
    .split-legend {
      font-size: 0.8rem;
      margin: 0.25rem 0 0.75rem;
    }
    .panel-files {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .file {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 0.5rem;
      align-items: baseline;
      padding: 0.25rem 0;
      animation: file-fly-in 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }
    @keyframes file-fly-in {
      from {
        opacity: 0;
        transform: translateX(2rem) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translateX(0) scale(1);
      }
    }
    .badge {
      font-size: 0.7rem;
      padding: 0 0.4rem;
      border-radius: 0.5rem;
      background: #ddd;
    }
    .badge.initial {
      background: #cfdcf5;
    }
    .badge.deferred {
      background: #cdeedd;
    }
    .badge.prefetched {
      background: #f3e3b3;
    }
    .badge.failed {
      background: #f5c2c2;
      color: #8a1010;
    }
    .size {
      margin-left: auto;
    }
    .wf-row {
      display: grid;
      grid-template-columns: 8rem 1fr;
      gap: 0.5rem;
      align-items: center;
      font-size: 0.75rem;
    }
    .wf-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .wf-track {
      position: relative;
      height: 0.6rem;
      background: #f0f0f0;
    }
    .wf-bar {
      position: absolute;
      top: 0;
      bottom: 0;
      background: #2e9d6b;
      transform-origin: left center;
      transition:
        left 0.3s ease,
        width 0.3s ease;
      animation: wf-grow 0.4s ease-out both;
    }
    @keyframes wf-grow {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    .wf-bar.initial {
      background: #3b6fd4;
    }
    .wf-bar.failed {
      background: #c33;
    }
  `,
})
export class StatsPanel {
  protected readonly stats = inject(ChunkStatsService);
  private readonly manifestService = inject(ChunkManifestService);

  private readonly manifest = this.manifestService.manifest;

  /** Animated total shown in the panel; follows `totalBytes` with a short count-up. */
  private readonly shownBytes = signal(0);
  protected readonly totalText = computed(() => formatBytes(this.shownBytes()));

  protected readonly currentView = computed(() => {
    const r = this.stats.current();
    if (!r) return null;
    const pct = progressPercent(r.bytesReceived, r.totalBytes, r.compressed);
    return {
      name: displayName(r.key, this.manifest()),
      percent: pct,
      bytesText:
        pct === null
          ? `${formatBytes(r.bytesReceived)} received`
          : `${formatBytes(r.bytesReceived)} of ${formatBytes(r.totalBytes ?? 0)}`,
    };
  });

  protected readonly fileViews = computed(() =>
    this.stats.files().map((r) => ({
      key: r.key,
      kind: r.kind,
      status: r.status,
      prefetched: r.prefetched,
      name: displayName(r.key, this.manifest()),
      sizeText: r.sizeBytes === null ? '—' : formatBytes(r.sizeBytes),
    })),
  );

  protected readonly split = computed(() => {
    const i = this.stats.initialBytes();
    const d = this.stats.deferredBytes();
    const sum = i + d;
    return sum > 0
      ? { initial: i, deferred: d, initialPct: (i / sum) * 100, deferredPct: (d / sum) * 100 }
      : { initial: 0, deferred: 0, initialPct: 0, deferredPct: 0 };
  });

  protected readonly splitLabel = computed(
    () =>
      `Initial ${formatBytes(this.split().initial)} · Deferred ${formatBytes(this.split().deferred)}`,
  );

  protected readonly waterfallBars = computed(() => {
    const w = this.stats.waterfall();
    const span = w.spanEnd - w.spanStart;
    return w.bars.map((b) => {
      const left = span > 0 ? ((b.start - w.spanStart) / span) * 100 : 0;
      const width = span > 0 ? Math.max(MIN_BAR_PERCENT, ((b.end - b.start) / span) * 100) : 100;
      return {
        key: b.key,
        kind: b.kind,
        status: b.status,
        label: displayName(b.key, this.manifest()).primary,
        left: Math.min(left, 100 - Math.min(width, 100)),
        width: Math.min(width, 100),
      };
    });
  });

  constructor() {
    effect((onCleanup) => {
      const target = this.stats.totalBytes();
      const from = untracked(() => this.shownBytes());
      const reduced =
        typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (from === target || reduced) {
        this.shownBytes.set(target);
        return;
      }
      // A timer (not requestAnimationFrame) so the final value is reached even in hidden tabs.
      const start = performance.now();
      const id = setInterval(() => {
        const p = (performance.now() - start) / COUNT_UP_MS;
        this.shownBytes.set(Math.round(countUp(from, target, p)));
        if (p >= 1) clearInterval(id);
      }, 16);
      onCleanup(() => clearInterval(id));
    });
  }
}
