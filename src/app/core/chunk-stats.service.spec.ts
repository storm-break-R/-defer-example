import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChunkStatsService } from './chunk-stats.service';
import { DeferStateService } from './defer-state.service';

const entry = (name: string, startTime: number, size: number) =>
  ({
    name,
    startTime,
    responseEnd: startTime + 10,
    decodedBodySize: size,
    encodedBodySize: size,
    transferSize: size,
  }) as unknown as PerformanceEntry;

describe('ChunkStatsService', () => {
  let observe: ReturnType<typeof vi.fn>;
  let callback: ((list: { getEntries(): PerformanceEntry[] }) => void) | null;

  beforeEach(() => {
    callback = null;
    observe = vi.fn();
    class FakeObserver {
      constructor(cb: (list: { getEntries(): PerformanceEntry[] }) => void) {
        callback = cb;
      }
      observe = observe;
      disconnect = vi.fn();
    }
    vi.stubGlobal('PerformanceObserver', FakeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reads resource entries (js only) and observes resources with buffered: true', () => {
    const spy = vi
      .spyOn(performance, 'getEntriesByType')
      .mockReturnValue([entry('http://localhost/main.js', 1, 500), entry('http://localhost/a.css', 2, 99)]);
    const svc = TestBed.inject(ChunkStatsService);
    svc.start();

    expect(spy).toHaveBeenCalledWith('resource');
    expect(observe).toHaveBeenCalledWith({ type: 'resource', buffered: true });
    expect(svc.files().map((f) => f.key)).toEqual(['main.js']);
    expect(svc.totalBytes()).toBe(500);

    callback!({ getEntries: () => [entry('http://localhost/chunk-X.js', 5, 200)] });
    expect(svc.files().length).toBe(2);
    expect(svc.totalBytes()).toBe(700);
  });

  it('ingests Service Worker events and exposes current', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([]);
    const svc = TestBed.inject(ChunkStatsService);
    svc.markBoot(1);
    svc.ingest({ type: 'start', url: 'http://localhost/chunk-Y.js', t: 10 });
    expect(svc.current()?.key).toBe('chunk-Y.js');
    svc.ingest({ type: 'end', url: 'http://localhost/chunk-Y.js', t: 20, bytes: 300, durationMs: 10 });
    expect(svc.current()).toBeNull();
    expect(svc.deferredBytes()).toBe(300);
  });

  it('classifies with the manifest and reclassifies when it is set later', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([]);
    const svc = TestBed.inject(ChunkStatsService);
    svc.ingest({ type: 'end', url: 'http://localhost/main.js', t: 20, bytes: 100, durationMs: 10 });
    svc.setManifest({ initial: ['main.js'], chunks: {} });
    expect(svc.initialBytes()).toBe(100);
    expect(svc.deferredBytes()).toBe(0);
  });

  it('merges DeferStateService events into the history', () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([]);
    const svc = TestBed.inject(ChunkStatsService);
    TestBed.inject(DeferStateService).report('demo-a', 'loading', 7);
    TestBed.tick();
    expect(svc.state().stateHistory['demo-a']).toEqual([{ state: 'loading', t: 7 }]);
    TestBed.tick();
    expect(svc.state().stateHistory['demo-a'].length).toBe(1);
  });
});
