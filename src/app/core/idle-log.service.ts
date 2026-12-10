import { Injectable, signal } from '@angular/core';

export interface IdleLogEntry {
  readonly id: number;
  readonly requestedAt: number;
  readonly extraDelayMs: number;
  readonly timeout: number | null;
  status: 'requested' | 'run' | 'cancelled';
}

/** Records every idle request made through the CustomIdleService, for display in the Advanced demo. */
@Injectable({ providedIn: 'root' })
export class IdleLogService {
  private readonly _entries = signal<readonly IdleLogEntry[]>([]);
  readonly entries = this._entries.asReadonly();

  add(entry: IdleLogEntry): void {
    this._entries.update((list) => [...list, entry]);
  }

  setStatus(id: number, status: IdleLogEntry['status']): void {
    this._entries.update((list) => list.map((e) => (e.id === id ? { ...e, status } : e)));
  }

  clear(): void {
    this._entries.set([]);
  }
}
