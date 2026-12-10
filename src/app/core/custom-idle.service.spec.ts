import { TestBed } from '@angular/core/testing';
import { CustomIdleService } from './custom-idle.service';
import { IdleLogService } from './idle-log.service';

describe('CustomIdleService', () => {
  let service: CustomIdleService;
  let log: IdleLogService;
  let ric: ReturnType<typeof vi.fn>;
  let cic: ReturnType<typeof vi.fn>;
  let pendingCb: ((d?: IdleDeadline) => void) | undefined;
  const g = globalThis as Record<string, unknown>;
  const original = { ric: g['requestIdleCallback'], cic: g['cancelIdleCallback'] };

  beforeEach(() => {
    vi.useFakeTimers();
    pendingCb = undefined;
    ric = vi.fn((cb: (d?: IdleDeadline) => void) => {
      pendingCb = cb;
      return 42;
    });
    cic = vi.fn();
    g['requestIdleCallback'] = ric;
    g['cancelIdleCallback'] = cic;
    service = TestBed.inject(CustomIdleService);
    log = TestBed.inject(IdleLogService);
  });

  afterEach(() => {
    vi.useRealTimers();
    g['requestIdleCallback'] = original.ric;
    g['cancelIdleCallback'] = original.cic;
  });

  it('delegates to requestIdleCallback and logs the request', () => {
    const cb = vi.fn();
    const id = service.requestOnIdle(cb, { timeout: 500 });
    expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: 500 });
    expect(log.entries()).toHaveLength(1);
    expect(log.entries()[0]).toMatchObject({ id, timeout: 500, extraDelayMs: 0, status: 'requested' });
    pendingCb!();
    expect(cb).toHaveBeenCalledTimes(1);
    expect(log.entries()[0].status).toBe('run');
  });

  it('adds the extra delay before running the callback', () => {
    service.idleDelayMs.set(1000);
    const cb = vi.fn();
    service.requestOnIdle(cb);
    pendingCb!();
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(999);
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(log.entries()[0].extraDelayMs).toBe(1000);
  });

  it('cancels the native request and logs it', () => {
    const id = service.requestOnIdle(vi.fn());
    service.cancelOnIdle(id);
    expect(cic).toHaveBeenCalledWith(42);
    expect(log.entries()[0].status).toBe('cancelled');
  });

  it('falls back to setTimeout without requestIdleCallback', () => {
    g['requestIdleCallback'] = undefined;
    const cb = vi.fn();
    service.requestOnIdle(cb);
    vi.advanceTimersByTime(5);
    expect(cb).toHaveBeenCalledTimes(1);
  });
});
