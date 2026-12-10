import { IdleService, Injectable, inject, signal } from '@angular/core';
import { IdleLogService } from './idle-log.service';

/**
 * Custom idle scheduler used by `@defer (on idle)`. Delegates to `requestIdleCallback`
 * (or `setTimeout` when unavailable). When `idleDelayMs` is above 0 the callback runs
 * after an additional timeout. Every request is recorded in IdleLogService.
 */
@Injectable({ providedIn: 'root' })
export class CustomIdleService implements IdleService {
  private readonly log = inject(IdleLogService);
  /** Extra delay (ms) added before idle callbacks run. Set by the Advanced demo toggle. */
  readonly idleDelayMs = signal(0);

  private nextId = 1;
  private readonly pending = new Map<number, { native?: number; timer?: ReturnType<typeof setTimeout> }>();

  requestOnIdle(callback: (deadline?: IdleDeadline) => void, options?: IdleRequestOptions): number {
    const id = this.nextId++;
    const extra = this.idleDelayMs();
    this.log.add({ id, requestedAt: Date.now(), extraDelayMs: extra, timeout: options?.timeout ?? null, status: 'requested' });
    const slot: { native?: number; timer?: ReturnType<typeof setTimeout> } = {};
    this.pending.set(id, slot);

    const run = (deadline?: IdleDeadline) => {
      const finish = () => {
        this.pending.delete(id);
        this.log.setStatus(id, 'run');
        callback(deadline);
      };
      if (extra > 0) {
        slot.native = undefined;
        slot.timer = setTimeout(finish, extra);
      } else {
        finish();
      }
    };

    const ric = (globalThis as { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback;
    if (typeof ric === 'function') {
      slot.native = ric(run, options);
    } else {
      slot.timer = setTimeout(() => run(), 1);
    }
    return id;
  }

  cancelOnIdle(id: number): void {
    const slot = this.pending.get(id);
    if (!slot) return;
    this.pending.delete(id);
    if (slot.timer !== undefined) clearTimeout(slot.timer);
    const cic = (globalThis as { cancelIdleCallback?: typeof cancelIdleCallback }).cancelIdleCallback;
    if (slot.native !== undefined && typeof cic === 'function') cic(slot.native);
    this.log.setStatus(id, 'cancelled');
  }
}
