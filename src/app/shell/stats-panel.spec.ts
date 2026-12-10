import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChunkStatsService } from '../core/chunk-stats.service';
import { ChunkManifestService } from '../core/manifest/chunk-manifest.service';
import { DeferStateService } from '../core/defer-state.service';
import { StatsPanel } from './stats-panel';

const U = (f: string) => `http://localhost/${f}`;

describe('StatsPanel', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function setup() {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([]);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const fixture = TestBed.createComponent(StatsPanel);
    const stats = TestBed.inject(ChunkStatsService);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const q = (id: string) => el.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
    const qa = (id: string) => Array.from(el.querySelectorAll(`[data-testid="${id}"]`)) as HTMLElement[];
    const settle = async () => {
      TestBed.tick();
      await fixture.whenStable();
    };
    return { fixture, stats, q, qa, settle };
  }

  async function loadManifest(manifest: unknown) {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => manifest }));
    await TestBed.inject(ChunkManifestService).load();
  }

  it('shows idle and zero total with no events', async () => {
    const { q } = await setup();
    expect(q('total')!.textContent!.trim()).toBe('0 B');
    expect(q('idle')).not.toBeNull();
    expect(q('current')).toBeNull();
    expect(q('split-initial')!.style.width).toMatch(/^0(%|px)?$/);
  });

  it('shows the current chunk with determinate progress, then returns to idle', async () => {
    const { stats, q, settle } = await setup();
    stats.markBoot(1);
    stats.ingest({ type: 'start', url: U('chunk-A.js'), t: 10 });
    stats.ingest({ type: 'progress', url: U('chunk-A.js'), t: 11, bytes: 250, total: 1000 });
    await settle();
    expect(q('idle')).toBeNull();
    expect(q('current-name')!.textContent).toContain('chunk-A.js');
    const bar = q('current-progress') as HTMLProgressElement;
    expect(bar.getAttribute('value')).toBe('25');
    expect(q('current-bytes')!.textContent).toContain('250 B');

    stats.ingest({ type: 'end', url: U('chunk-A.js'), t: 20, bytes: 1000, durationMs: 10 });
    await settle();
    expect(q('current')).toBeNull();
    expect(q('idle')).not.toBeNull();
  });

  it('shows indeterminate progress when total is null', async () => {
    const { stats, q, settle } = await setup();
    stats.markBoot(1);
    stats.ingest({ type: 'start', url: U('chunk-B.js'), t: 10 });
    stats.ingest({ type: 'progress', url: U('chunk-B.js'), t: 11, bytes: 300, total: null });
    await settle();
    const bar = q('current-progress')!;
    expect(bar.hasAttribute('value')).toBe(false);
    expect(q('current-bytes')!.textContent).toContain('300 B');
  });

  it('lists files with badges, names, sizes, total and split bar', async () => {
    await loadManifest({
      initial: ['main.js'],
      chunks: {
        'chunk-A.js': { kind: 'component', componentName: 'ChartCard' },
        'chunk-P.js': {
          kind: 'component',
          componentName: 'PrefCard',
          demoId: 'pref',
          triggerLabel: 'on interaction; prefetch on idle',
        },
      },
    });
    const { stats, q, qa, settle } = await setup();
    TestBed.inject(DeferStateService).report('pref', 'placeholder', 1);
    stats.markBoot(1);
    stats.ingest({ type: 'start', url: U('main.js'), t: 2 });
    stats.ingest({ type: 'end', url: U('main.js'), t: 3, bytes: 3000, durationMs: 1 });
    stats.ingest({ type: 'start', url: U('chunk-A.js'), t: 10 });
    stats.ingest({ type: 'end', url: U('chunk-A.js'), t: 20, bytes: 1000, durationMs: 10 });
    stats.ingest({ type: 'start', url: U('chunk-P.js'), t: 30 });
    stats.ingest({ type: 'end', url: U('chunk-P.js'), t: 40, bytes: 0, durationMs: 10 });
    stats.ingest({ type: 'start', url: U('chunk-F.js'), t: 50 });
    stats.ingest({ type: 'fail', url: U('chunk-F.js'), t: 60, status: 500 });
    await settle();

    const rows = qa('file');
    expect(rows.map((r) => r.getAttribute('data-key'))).toEqual([
      'main.js',
      'chunk-A.js',
      'chunk-P.js',
      'chunk-F.js',
    ]);
    const byKey = (k: string) => rows.find((r) => r.getAttribute('data-key') === k)!;
    const kind = (k: string) => byKey(k).querySelector('[data-testid="badge-kind"]')!.textContent!.trim();
    expect(kind('main.js')).toBe('initial');
    expect(kind('chunk-A.js')).toBe('deferred');
    // component name primary, raw file name secondary
    expect(byKey('chunk-A.js').querySelector('[data-testid="file-name"]')!.textContent).toBe('ChartCard');
    expect(byKey('chunk-A.js').querySelector('[data-testid="file-raw"]')!.textContent).toBe('chunk-A.js');
    // no manifest entry: raw name only
    expect(byKey('main.js').querySelector('[data-testid="file-name"]')!.textContent).toBe('main.js');
    expect(byKey('main.js').querySelector('[data-testid="file-raw"]')).toBeNull();
    expect(byKey('main.js').querySelector('[data-testid="file-size"]')!.textContent).toContain('2.9 KB');
    expect(byKey('chunk-P.js').querySelector('[data-testid="badge-prefetched"]')).not.toBeNull();
    expect(byKey('chunk-A.js').querySelector('[data-testid="badge-prefetched"]')).toBeNull();
    expect(byKey('chunk-F.js').querySelector('[data-testid="badge-failed"]')).not.toBeNull();

    // totals (reduced motion stub makes count-up immediate)
    expect(q('total')!.getAttribute('data-bytes')).toBe('4000');
    expect(q('total')!.textContent!.trim()).toBe('3.9 KB');
    expect(q('split-initial')!.style.width).toBe('75%');
    expect(q('split-deferred')!.style.width).toBe('25%');
    expect(q('split-legend')!.textContent).toContain('Initial 2.9 KB');
  });

  it('renders waterfall bars ordered by start, within 0-100%', async () => {
    const { stats, qa, settle } = await setup();
    stats.markBoot(1);
    stats.ingest({ type: 'start', url: U('chunk-2.js'), t: 50 });
    stats.ingest({ type: 'end', url: U('chunk-2.js'), t: 100, bytes: 10, durationMs: 50 });
    stats.ingest({ type: 'start', url: U('chunk-1.js'), t: 0 });
    stats.ingest({ type: 'end', url: U('chunk-1.js'), t: 60, bytes: 10, durationMs: 60 });
    await settle();
    const rows = qa('wf-row');
    expect(rows.map((r) => r.getAttribute('data-key'))).toEqual(['chunk-1.js', 'chunk-2.js']);
    for (const bar of qa('wf-bar')) {
      const left = parseFloat(bar.style.left);
      const width = parseFloat(bar.style.width);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(100.0001);
    }
    expect(parseFloat(qa('wf-bar')[1].style.left)).toBeCloseTo(50, 1);
  });

  it('counts the total up toward the target when motion is allowed', async () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([]);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const fixture = TestBed.createComponent(StatsPanel);
    const stats = TestBed.inject(ChunkStatsService);
    await fixture.whenStable();
    stats.ingest({ type: 'end', url: U('main.js'), t: 3, bytes: 2048, durationMs: 1 });
    TestBed.tick();
    const total = fixture.nativeElement.querySelector('[data-testid="total"]') as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(total.textContent!.trim()).toBe('2.0 KB');
    });
  });
});


