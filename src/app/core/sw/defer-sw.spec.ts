import { describe, expect, it } from 'vitest';
// @ts-ignore plain JS worker files
import wiring from '../../../../public/defer-sw.js';
// @ts-ignore plain JS worker files
import core from '../../../../public/defer-sw-core.js';

type Handler = (event: any) => void;

function makeScope(initialCache?: Record<string, string>) {
  const handlers: Record<string, Handler> = {};
  const store = new Map<string, string>(Object.entries(initialCache ?? {}));
  const posted: any[] = [];
  const calls = { skipWaiting: 0, claim: 0, fetch: 0 };
  const scope: any = {
    location: { origin: 'https://example.test' },
    registration: { scope: 'https://example.test/app/' },
    addEventListener: (type: string, h: Handler) => (handlers[type] = h),
    skipWaiting: () => {
      calls.skipWaiting++;
      return Promise.resolve();
    },
    clients: {
      claim: () => {
        calls.claim++;
        return Promise.resolve();
      },
      matchAll: () => Promise.resolve([{ postMessage: (m: any) => posted.push(m) }]),
    },
    caches: {
      open: () =>
        Promise.resolve({
          put: (url: string, res: Response) => res.text().then((t) => void store.set(url, t)),
          match: (url: string) =>
            Promise.resolve(store.has(url) ? new Response(store.get(url)) : undefined),
        }),
    },
    fetch: () => {
      calls.fetch++;
      return Promise.resolve(new Response('ok', { status: 200 }));
    },
  };
  return { scope, handlers, store, posted, calls };
}

function dispatch(handler: Handler, extra: object = {}) {
  const waits: Promise<unknown>[] = [];
  let responded: Promise<Response> | null = null;
  const event = {
    ...extra,
    waitUntil: (p: Promise<unknown>) => waits.push(p),
    respondWith: (p: Promise<Response>) => (responded = p),
  };
  handler(event);
  return { waits, responded: () => responded };
}

describe('defer-sw wiring', () => {
  it('install calls skipWaiting', async () => {
    const t = makeScope();
    wiring.setup(t.scope, core);
    await Promise.all(dispatch(t.handlers['install']).waits);
    expect(t.calls.skipWaiting).toBe(1);
  });

  it('activate calls clients.claim', async () => {
    const t = makeScope();
    wiring.setup(t.scope, core);
    await Promise.all(dispatch(t.handlers['activate']).waits);
    expect(t.calls.claim).toBe(1);
  });

  it('clear-broken clears the broken set, keeps the delay and acknowledges', async () => {
    const t = makeScope();
    const sw = wiring.setup(t.scope, core);
    await Promise.all(
      dispatch(t.handlers['message'], { data: { type: 'config', delayMs: 250, broken: ['a.js'] } }).waits,
    );
    await Promise.all(dispatch(t.handlers['message'], { data: { type: 'clear-broken' } }).waits);
    expect(sw.getConfig()).toEqual({ delayMs: 250, broken: [] });
    expect(t.posted).toContainEqual({ type: 'cleared' });
  });

  it('message stores config and persists it to cache', async () => {
    const t = makeScope();
    const sw = wiring.setup(t.scope, core);
    await Promise.all(
      dispatch(t.handlers['message'], { data: { type: 'config', delayMs: 250, broken: ['a.js'] } }).waits,
    );
    expect(sw.getConfig()).toEqual({ delayMs: 250, broken: ['a.js'] });
    const saved = JSON.parse([...t.store.values()][0]);
    expect(saved).toEqual({ delayMs: 250, broken: ['a.js'] });
  });

  it('restores persisted config on wake and applies it to fetches', async () => {
    const key = 'https://example.test/__defer-playground-config__';
    const t = makeScope({ [key]: JSON.stringify({ delayMs: 0, broken: ['chunk-x.js'] }) });
    wiring.setup(t.scope, core);
    const d = dispatch(t.handlers['fetch'], {
      request: { url: 'https://example.test/app/chunk-x.js', method: 'GET', destination: 'script' },
    });
    const res = await d.responded()!;
    expect(res.status).toBe(500);
    expect(t.calls.fetch).toBe(0);
    expect(t.posted.map((m) => m.type)).toEqual(['start', 'fail']);
  });

  it('passes non-JS requests through without respondWith', () => {
    const t = makeScope();
    wiring.setup(t.scope, core);
    const d = dispatch(t.handlers['fetch'], {
      request: { url: 'https://example.test/app/styles.css', method: 'GET', destination: 'style' },
    });
    expect(d.responded()).toBeNull();
    expect(t.calls.fetch).toBe(0);
  });
});
