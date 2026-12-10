import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  Injector,
  Signal,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import {
  ChunkManifest,
  EMPTY_STATS_STATE,
  PerfEntryLike,
  StatsContext,
  StatsEvent,
  StatsState,
  SwToPage,
  current as currentSelector,
  deferredBytes as deferredBytesSelector,
  files as filesSelector,
  initialBytes as initialBytesSelector,
  reduce,
  total as totalSelector,
  waterfall as waterfallSelector,
} from './chunk-stats.reducer';
import { DeferStateService } from './defer-state.service';

function isJs(name: string): boolean {
  const path = name.split(/[?#]/)[0];
  return path.endsWith('.js');
}

function toPerfEntry(e: PerformanceEntry): PerfEntryLike {
  const r = e as PerformanceResourceTiming;
  return {
    name: r.name,
    startTime: r.startTime,
    responseEnd: r.responseEnd,
    decodedBodySize: r.decodedBodySize ?? 0,
    encodedBodySize: r.encodedBodySize ?? 0,
    transferSize: r.transferSize ?? 0,
  };
}

/**
 * Owns the stats state and folds Performance API entries, Service Worker events
 * and DeferStateService events into it through the pure `reduce` function.
 */
@Injectable({ providedIn: 'root' })
export class ChunkStatsService {
  private readonly deferState = inject(DeferStateService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly baseHref = inject(DOCUMENT).baseURI ?? '';

  private readonly _state = signal<StatsState>(EMPTY_STATS_STATE);
  private readonly _manifest = signal<ChunkManifest | null>(null);
  private readonly _bootTime = signal<number>(Number.POSITIVE_INFINITY);

  private readonly log: StatsEvent[] = [];
  private readonly seenStateEvents = new WeakSet<object>();
  private started = false;
  private observer: PerformanceObserver | null = null;

  readonly state: Signal<StatsState> = this._state.asReadonly();
  readonly manifest: Signal<ChunkManifest | null> = this._manifest.asReadonly();
  /** First-render timestamp (performance.now()); Infinity until the first render happened. */
  readonly bootTime: Signal<number> = this._bootTime.asReadonly();

  readonly totalBytes = computed(() => totalSelector(this._state()));
  readonly initialBytes = computed(() => initialBytesSelector(this._state()));
  readonly deferredBytes = computed(() => deferredBytesSelector(this._state()));
  readonly files = computed(() => filesSelector(this._state()));
  readonly current = computed(() => currentSelector(this._state()));
  readonly waterfall = computed(() => waterfallSelector(this._state()));

  constructor() {
    // Merge DeferStateService events as { source: 'state', ... } events.
    effect(() => {
      const events = this.deferState.events();
      untracked(() => {
        for (const e of events) {
          if (this.seenStateEvents.has(e)) continue;
          this.seenStateEvents.add(e);
          this.push({ source: 'state', demoId: e.demoId, state: e.state, t: e.t });
        }
      });
    });
  }

  /** Provide (or replace) the chunk manifest. Everything is reclassified. */
  setManifest(manifest: ChunkManifest | null): void {
    this._manifest.set(manifest);
    this.refold();
  }

  /** Entry point for the Service Worker bridge. */
  ingest(msg: SwToPage): void {
    this.push({ source: 'sw', msg });
  }

  /** Records the boot time (first render). Called automatically by `start()`. */
  markBoot(t: number = performance.now()): void {
    this._bootTime.set(t);
    this.refold();
  }

  /** Reads existing JS resource entries, then observes new ones. Idempotent. */
  start(): void {
    if (this.started) return;
    this.started = true;

    afterNextRender(() => this.markBoot(), { injector: this.injector });

    if (typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function') {
      for (const e of performance.getEntriesByType('resource')) {
        if (isJs(e.name)) this.push({ source: 'perf', entry: toPerfEntry(e) });
      }
    }

    if (typeof PerformanceObserver !== 'undefined') {
      this.observer = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (isJs(e.name)) this.push({ source: 'perf', entry: toPerfEntry(e) });
        }
      });
      this.observer.observe({ type: 'resource', buffered: true });
      this.destroyRef.onDestroy(() => this.observer?.disconnect());
    }
  }

  /** Clears all collected stats (Service Worker, Performance and state history). */
  reset(): void {
    this.log.length = 0;
    this._state.set(EMPTY_STATS_STATE);
  }

  private get ctx(): StatsContext {
    return { manifest: this._manifest(), baseHref: this.baseHref, bootTime: this._bootTime() };
  }

  private push(ev: StatsEvent): void {
    this.log.push(ev);
    this._state.set(reduce(this._state(), ev, untracked(() => this.ctx)));
  }

  private refold(): void {
    const ctx = untracked(() => this.ctx);
    let s = EMPTY_STATS_STATE;
    for (const ev of this.log) s = reduce(s, ev, ctx);
    this._state.set(s);
  }
}
