import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { ChunkStatsService } from '../chunk-stats.service';
import type { SwToPage } from '../chunk-stats.reducer';
import { normalizeUrl } from '../util/normalize-url';

/** The browser's ServiceWorkerContainer, or null when unsupported. Overridable in tests. */
export const SERVICE_WORKER_CONTAINER = new InjectionToken<ServiceWorkerContainer | null>(
  'SERVICE_WORKER_CONTAINER',
  {
    providedIn: 'root',
    factory: () => {
      const nav = inject(DOCUMENT).defaultView?.navigator;
      return nav && 'serviceWorker' in nav ? nav.serviceWorker : null;
    },
  },
);

export interface SwConfig {
  delayMs: number;
  /** Chunk keys as used by the manifest (path relative to the base href). */
  broken: string[];
}

const SW_MESSAGE_TYPES = ['start', 'progress', 'end', 'fail'];

/**
 * Registers the demo Service Worker, forwards its messages to ChunkStatsService
 * and pushes the delay / broken-chunk config to it.
 */
@Injectable({ providedIn: 'root' })
export class SwBridgeService {
  private readonly container = inject(SERVICE_WORKER_CONTAINER);
  private readonly stats = inject(ChunkStatsService);
  private readonly baseURI = inject(DOCUMENT).baseURI ?? '';

  private readonly _supported = signal(this.container !== null);
  private readonly _controlled = signal(this.container?.controller != null);
  private readonly _registrationFailed = signal(false);
  private readonly _registrationError = signal<string | null>(null);
  private config: SwConfig = { delayMs: 0, broken: [] };
  private started = false;
  private registration: ServiceWorkerRegistration | null = null;

  /** False when the browser has no Service Worker support or registration failed. */
  readonly supported = this._supported.asReadonly();
  /** True when a Service Worker controls this page. */
  readonly controlled = this._controlled.asReadonly();
  readonly registrationFailed = this._registrationFailed.asReadonly();
  /** Message of the registration error, when one is available. */
  readonly registrationError = this._registrationError.asReadonly();

  /** Registers the worker and starts listening. Idempotent. */
  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    const sw = this.container;
    if (!sw) {
      this._supported.set(false);
      return;
    }

    sw.addEventListener('message', (e: MessageEvent) => {
      const data = e.data as SwToPage | undefined;
      if (data && typeof data === 'object' && SW_MESSAGE_TYPES.includes(data.type)) {
        this.stats.ingest(data);
      }
    });
    sw.addEventListener('controllerchange', () => {
      this._controlled.set(sw.controller != null);
      this.sendConfig();
    });

    try {
      this.registration = await sw.register(new URL('defer-sw.js', this.baseURI).href);
      this._controlled.set(sw.controller != null);
      this.sendConfig();
    } catch (err) {
      this._supported.set(false);
      this._registrationFailed.set(true);
      this._registrationError.set(err instanceof Error ? err.message : null);
    }
  }

  /** Stores the config and sends it to the worker (again after each controller change). */
  setConfig(config: SwConfig): void {
    this.config = { delayMs: config.delayMs, broken: [...config.broken] };
    this.sendConfig();
  }

  private sendConfig(): void {
    const target = this.container?.controller ?? this.registration?.active ?? null;
    if (!target) return;
    target.postMessage({
      type: 'config',
      delayMs: this.config.delayMs,
      // Same key format as normalizeUrl: path relative to the base, no leading slashes.
      broken: this.config.broken.map((k) => normalizeUrl(k, this.baseURI)),
    });
  }
}
