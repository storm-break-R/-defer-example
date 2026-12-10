import { Injectable, Signal, computed, signal } from '@angular/core';

export type DeferBlockState = 'placeholder' | 'loading' | 'complete' | 'error';

export interface DeferStateEvent {
  demoId: string;
  state: DeferBlockState;
  t: number;
}

export interface DeferStateEntry {
  state: DeferBlockState;
  t: number;
}

/**
 * Collects the @defer block state reported by `deferState` directives.
 * `events` is a flat, append-only log that ChunkStatsService can consume
 * (as `{ source: 'state', ...event }`) without this service knowing about it.
 */
@Injectable({ providedIn: 'root' })
export class DeferStateService {
  private readonly _events = signal<readonly DeferStateEvent[]>([]);

  /** All reports in arrival order. */
  readonly events: Signal<readonly DeferStateEvent[]> = this._events.asReadonly();

  /** Per-demo history in arrival order (matches `StatsState.stateHistory`). */
  readonly history: Signal<Record<string, DeferStateEntry[]>> = computed(() => {
    const out: Record<string, DeferStateEntry[]> = {};
    for (const { demoId, state, t } of this._events()) {
      (out[demoId] ??= []).push({ state, t });
    }
    return out;
  });

  report(demoId: string, state: DeferBlockState, t: number): void {
    this._events.update((list) => [...list, { demoId, state, t }]);
  }

  /** Latest reported state for a demo, or null if none. Reactive. */
  current(demoId: string): DeferBlockState | null {
    const list = this._events();
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].demoId === demoId) return list[i].state;
    }
    return null;
  }

  /** Clears the history of one demo (used by "Reset this demo"). */
  clear(demoId: string): void {
    this._events.update((list) => list.filter((e) => e.demoId !== demoId));
  }

  /** Clears all history (used by global reset). */
  reset(): void {
    this._events.set([]);
  }
}
