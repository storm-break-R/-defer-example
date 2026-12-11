import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChunkManifestService } from '../manifest/chunk-manifest.service';
import { ChunkStatsService } from '../chunk-stats.service';
import { SERVICE_WORKER_CONTAINER, SwBridgeService } from './sw-bridge.service';

class FakeContainer {
  controller: { postMessage: ReturnType<typeof vi.fn> } | null = null;
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  register = vi.fn(async (_url: string) => ({ active: null }));
  addEventListener(type: string, fn: (e: unknown) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  emit(type: string, e: unknown = {}) {
    (this.listeners[type] ?? []).forEach((f) => f(e));
  }
}

function setup(container: FakeContainer | null) {
  TestBed.configureTestingModule({
    providers: [{ provide: SERVICE_WORKER_CONTAINER, useValue: container }],
  });
  return TestBed.inject(SwBridgeService);
}

describe('SwBridgeService', () => {
  it('registers defer-sw.js relative to the base URI', async () => {
    const c = new FakeContainer();
    const bridge = setup(c);
    await bridge.start();
    expect(c.register).toHaveBeenCalledTimes(1);
    expect(c.register.mock.calls[0][0]).toBe(new URL('defer-sw.js', document.baseURI).href);
    expect(bridge.supported()).toBe(true);
  });

  it('reports unsupported browsers (fallback notice state)', async () => {
    const bridge = setup(null);
    await bridge.start();
    expect(bridge.supported()).toBe(false);
    expect(bridge.controlled()).toBe(false);
  });

  it('reports unsupported when registration fails', async () => {
    const c = new FakeContainer();
    c.register.mockRejectedValue(new Error('nope'));
    const bridge = setup(c);
    await bridge.start();
    expect(bridge.supported()).toBe(false);
    expect(bridge.registrationFailed()).toBe(true);
  });

  it('is uncontrolled until a controller exists, then sends config on controllerchange', async () => {
    const c = new FakeContainer();
    const bridge = setup(c);
    await bridge.start();
    expect(bridge.controlled()).toBe(false);

    bridge.setConfig({ delayMs: 1500, broken: ['/chunk-A.js'] });
    c.controller = { postMessage: vi.fn() };
    c.emit('controllerchange');

    expect(bridge.controlled()).toBe(true);
    expect(c.controller.postMessage).toHaveBeenCalledWith({
      type: 'config',
      delayMs: 1500,
      broken: ['chunk-A.js'],
    });
  });

  it('clearBroken resolves only after the worker sends "cleared"', async () => {
    const c = new FakeContainer();
    c.controller = { postMessage: vi.fn() };
    const bridge = setup(c);
    await bridge.start();
    let resolved = false;
    const p = bridge.clearBroken().then(() => (resolved = true));
    expect(c.controller.postMessage).toHaveBeenCalledWith({ type: 'clear-broken' });
    await Promise.resolve();
    expect(resolved).toBe(false);
    c.emit('message', { data: { type: 'cleared' } });
    await p;
    expect(resolved).toBe(true);
  });

  it('clearBroken resolves immediately without a worker', async () => {
    const bridge = setup(null);
    await expect(bridge.clearBroken()).resolves.toBeUndefined();
  });

  it('forwards worker messages to ChunkStatsService.ingest and ignores others', async () => {
    const c = new FakeContainer();
    const bridge = setup(c);
    const ingest = vi.spyOn(TestBed.inject(ChunkStatsService), 'ingest');
    await bridge.start();
    const msg = { type: 'start', url: 'http://localhost/chunk-A.js', t: 1 };
    c.emit('message', { data: msg });
    c.emit('message', { data: { type: 'other' } });
    expect(ingest).toHaveBeenCalledTimes(1);
    expect(ingest).toHaveBeenCalledWith(msg);
  });
});

describe('ChunkManifestService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches chunk-manifest.json and pushes it to ChunkStatsService', async () => {
    const manifest = { initial: ['main.js'], chunks: {} };
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => manifest }));
    vi.stubGlobal('fetch', fetchMock);
    const stats = TestBed.inject(ChunkStatsService);
    const spy = vi.spyOn(stats, 'setManifest');
    const result = await TestBed.inject(ChunkManifestService).load();
    expect((fetchMock.mock.calls[0] as unknown[])[0]).toMatch(/\/chunk-manifest\.json$/);
    expect(result).toEqual(manifest);
    expect(spy).toHaveBeenCalledWith(manifest);
  });

  it('treats a missing file as null', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })));
    const spy = vi.spyOn(TestBed.inject(ChunkStatsService), 'setManifest');
    expect(await TestBed.inject(ChunkManifestService).load()).toBeNull();
    expect(spy).toHaveBeenCalledWith(null);
  });
});
