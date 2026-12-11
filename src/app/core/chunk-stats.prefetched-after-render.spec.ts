import { describe, expect, it } from 'vitest';
import { ChunkManifest, EMPTY_STATS_STATE, StatsContext, StatsEvent, reduce } from './chunk-stats.reducer';

describe('prefetched flag after render', () => {
  const KEY = 'chunk-A.js';
  const manifest: ChunkManifest = {
    initial: [],
    chunks: { [KEY]: { kind: 'component', demoId: 'demo-x', triggerLabel: 'on interaction; prefetch on hover' } },
  };
  const ctx: StatsContext = { manifest, baseHref: 'http://h/', bootTime: 0 };

  /** Validates: Requirements 2.6 */
  it('keeps prefetched=true after the demo later moves to loading and complete', () => {
    const events: StatsEvent[] = [
      { source: 'state', demoId: 'demo-x', state: 'placeholder', t: 0 },
      { source: 'sw', msg: { type: 'end', url: `http://h/${KEY}`, t: 10, bytes: 100, durationMs: 5 } },
      { source: 'state', demoId: 'demo-x', state: 'loading', t: 20 },
      { source: 'state', demoId: 'demo-x', state: 'complete', t: 30 },
    ];
    let s = EMPTY_STATS_STATE;
    for (const ev of events) {
      s = reduce(s, ev, ctx);
      if (ev.source === 'sw' || ev.source === 'state') {
        // flag is set once the end event is known, and never cleared by later states
        if (s.records[KEY]) expect(s.records[KEY].prefetched).toBe(true);
      }
    }
    expect(s.records[KEY].prefetched).toBe(true);
  });
});
