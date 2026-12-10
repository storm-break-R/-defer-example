import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ChunkStatsService } from '../../core/chunk-stats.service';
import { PitfallsSection } from './pitfalls-section';

// lottie-web and canvas-confetti need a canvas 2D context, which jsdom does not provide.
vi.mock('lottie-web', () => ({ default: { loadAnimation: () => ({ destroy: () => undefined }) } }));
vi.mock('canvas-confetti', () => ({
  default: Object.assign(() => Promise.resolve(null), { reset: () => undefined }),
}));

const IDS = ['pit-barrel', 'pit-direct', 'pit-ngmodule', 'pit-outside', 'pit-viewchild'];

describe('PitfallsSection', () => {
  async function setup() {
    TestBed.configureTestingModule({
      imports: [PitfallsSection],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(PitfallsSection);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders five demos with a placeholder and a plain-language cause each', async () => {
    const { el } = await setup();
    for (const id of IDS) {
      expect(el.querySelector(`[data-testid="${id}-placeholder"]`), id).toBeTruthy();
      expect(el.querySelector(`app-pit-status[data-demo-id="${id}"], .pit-status[data-demo-id="${id}"]`), id).toBeTruthy();
    }
    expect(el.querySelectorAll('[data-testid="pit-cause"]').length).toBe(5);
    expect(el.querySelectorAll('[data-testid="pit-initial-size"]').length).toBe(5);
    expect(el.querySelector('[data-testid="pit-barrel-other"]')).toBeTruthy();
  });

  it('shows "No separate chunk was downloaded" after render when the stats have no chunk', async () => {
    const { fixture, el } = await setup();
    expect(el.querySelector('[data-testid="pit-no-chunk"]')).toBeNull();
    const blocks = await fixture.getDeferBlocks();
    expect(blocks).toHaveLength(5);
    await blocks[0].render(DeferBlockState.Complete);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="pit-barrel-content"]')).toBeTruthy();
    const badge = el.querySelector('[data-testid="pit-no-chunk"]');
    expect(badge?.textContent).toContain('No separate chunk was downloaded');
    expect(badge?.textContent).toContain('Initial bundle');
  });

  it('shows a chunk badge for the direct import when a deferred chunk was recorded', async () => {
    const { fixture, el } = await setup();
    const stats = TestBed.inject(ChunkStatsService);
    stats.setManifest({
      initial: ['main.js'],
      chunks: { 'chunk-D.js': { kind: 'component', componentName: 'PitDirectCard', demoId: 'pit-direct' } },
    });
    stats.ingest({ type: 'start', url: 'http://localhost/chunk-D.js', t: 10 });
    stats.ingest({ type: 'end', url: 'http://localhost/chunk-D.js', t: 20, bytes: 1000, durationMs: 10 });
    const blocks = await fixture.getDeferBlocks();
    await blocks[1].render(DeferBlockState.Complete);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="pit-chunk-badge"]')).toBeTruthy();
  });
});