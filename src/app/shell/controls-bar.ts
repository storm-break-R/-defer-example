import { Component, InjectionToken, computed, inject, signal } from '@angular/core';
import { ChunkManifestService } from '../core/manifest/chunk-manifest.service';
import { ChunkStatsService } from '../core/chunk-stats.service';
import { SwBridgeService } from '../core/sw/sw-bridge.service';
import { resetControls } from './controls-reset';

export const DELAY_STORAGE_KEY = 'defer-playground:delay';
export const MAX_DELAY_MS = 5000;
export const DELAY_STEP_MS = 250;

/** Page reload function. Overridable in tests. */
export const PAGE_RELOAD = new InjectionToken<() => void>('PAGE_RELOAD', {
  providedIn: 'root',
  factory: () => () => location.reload(),
});

function readStoredDelay(): number {
  try {
    const raw = localStorage.getItem(DELAY_STORAGE_KEY);
    if (raw === null) return 0;
    const n = Number(raw);
    if (!Number.isFinite(n)) return 0;
    return Math.min(MAX_DELAY_MS, Math.max(0, Math.round(n / DELAY_STEP_MS) * DELAY_STEP_MS));
  } catch {
    return 0;
  }
}

@Component({
  selector: 'app-controls-bar',
  template: `
    <section class="controls" aria-label="Simulation controls">
      <label class="delay">
        <span>Delay: <output data-testid="delay-value">{{ delaySeconds() }} s</output></span>
        <input
          type="range"
          data-testid="delay-slider"
          min="0"
          max="5"
          step="0.25"
          [value]="delaySeconds()"
          [attr.aria-valuetext]="delaySeconds() + ' seconds'"
          [disabled]="!bridge.supported()"
          (input)="onDelayInput($event)"
        />
      </label>

      <div class="breaks">
        @if (chunkKeys().length) {
          @for (key of chunkKeys(); track key) {
            <label>
              <input
                type="checkbox"
                data-testid="break-toggle"
                [checked]="isBroken(key)"
                [disabled]="!bridge.supported()"
                (change)="toggleBroken(key)"
              />
              Break {{ labelFor(key) }}
            </label>
          }
        } @else {
          <p class="hint" data-testid="break-hint">Run <code>npm run demo</code> for named chunks</p>
        }
      </div>

      <div class="broken-list" data-testid="broken-list">
        Broken chunks:
        @if (broken().length) {
          <ul>
            @for (key of broken(); track key) {
              <li>{{ labelFor(key) }}</li>
            }
          </ul>
        } @else {
          <span>none</span>
        }
      </div>

      <button type="button" data-testid="reset-button" aria-label="Reset stats and reload the page" (click)="reset()">Reset</button>
    </section>
  `,
  styles: `
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: flex-start;
      padding: 0.75rem;
      border: 1px solid #ccc;
      border-radius: 6px;
    }
    .breaks {
      display: flex;
      flex-direction: column;
    }
    .hint {
      margin: 0;
      color: #475569;
    }
    button:focus-visible,
    input:focus-visible {
      outline: 2px solid #1d4ed8;
      outline-offset: 2px;
    }
  `,
})
export class ControlsBar {
  protected readonly bridge = inject(SwBridgeService);
  private readonly stats = inject(ChunkStatsService);
  private readonly manifestService = inject(ChunkManifestService);
  private readonly reload = inject(PAGE_RELOAD);

  readonly delayMs = signal(readStoredDelay());
  readonly broken = signal<string[]>([]);

  protected readonly delaySeconds = computed(() => this.delayMs() / 1000);
  protected readonly chunkKeys = computed(() => {
    const manifest = this.manifestService.manifest();
    if (!manifest) return [];
    return Object.entries(manifest.chunks)
      .filter(([, entry]) => entry.kind === 'component')
      .map(([key]) => key);
  });

  constructor() {
    this.send();
  }

  protected isBroken(key: string): boolean {
    return this.broken().includes(key);
  }

  protected labelFor(key: string): string {
    return this.manifestService.manifest()?.chunks[key]?.componentName ?? key;
  }

  protected onDelayInput(event: Event): void {
    const seconds = Number((event.target as HTMLInputElement).value);
    this.setDelay(Math.round(seconds * 1000));
  }

  setDelay(ms: number): void {
    const clamped = Math.min(MAX_DELAY_MS, Math.max(0, ms));
    this.delayMs.set(clamped);
    try {
      localStorage.setItem(DELAY_STORAGE_KEY, String(clamped));
    } catch {
      // storage unavailable: keep in memory only
    }
    this.send();
  }

  protected toggleBroken(key: string): void {
    this.broken.update((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
    this.send();
  }

  protected async reset(): Promise<void> {
    const next = resetControls({ delayMs: this.delayMs(), broken: this.broken(), stats: this.stats.state() });
    this.stats.reset();
    this.broken.set([...next.broken]);
    this.delayMs.set(next.delayMs);
    this.send();
    try {
      await this.bridge.clearBroken();
    } catch {
      // reset must still reload without a working Service Worker
    }
    this.reload();
  }

  private send(): void {
    this.bridge.setConfig({ delayMs: this.delayMs(), broken: this.broken() });
  }
}
