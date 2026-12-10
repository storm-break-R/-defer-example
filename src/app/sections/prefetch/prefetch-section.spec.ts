import { DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { DeferStateService } from '../../core/defer-state.service';
import { PrefetchSection } from './prefetch-section';

// lottie-web touches canvas 2D context at import time, which jsdom does not implement.
vi.mock('lottie-web', () => ({ default: { loadAnimation: () => ({ destroy: () => undefined }) } }));

vi.mock('canvas-confetti', () => ({ default: Object.assign(() => undefined, { reset: () => undefined }) }));

describe('PrefetchSection', () => {
  async function create(behavior: DeferBlockBehavior) {
    await TestBed.configureTestingModule({
      imports: [PrefetchSection],
      deferBlockBehavior: behavior,
    }).compileComponents();
    const fixture = TestBed.createComponent(PrefetchSection);
    await fixture.whenStable();
    return fixture;
  }

  it('renders four demos with the prefetched note', async () => {
    const fixture = await create(DeferBlockBehavior.Manual);
    const el = fixture.nativeElement as HTMLElement;
    const ids = Array.from(el.querySelectorAll('[data-demo-id]')).map((n) => n.getAttribute('data-demo-id'));
    expect(ids).toEqual(['prefetch-idle', 'prefetch-idle-timeout', 'prefetch-hover', 'multi-trigger']);
    expect(el.textContent).toContain('prefetched');
    expect(el.textContent).toContain('without a new download');
  });

  it('shows the placeholder first and the content only after the block completes', async () => {
    const fixture = await create(DeferBlockBehavior.Manual);
    const state = TestBed.inject(DeferStateService);
    const el = fixture.nativeElement as HTMLElement;
    const blocks = await fixture.getDeferBlocks();
    expect(blocks.length).toBe(4);

    expect(el.querySelector('app-prefetch-idle-card')).toBeNull();
    expect(state.history()['prefetch-idle'].map((e) => e.state)).toEqual(['placeholder']);

    await blocks[0].render(DeferBlockState.Complete);
    expect(el.querySelector('app-prefetch-idle-card')).not.toBeNull();
    expect(state.history()['prefetch-idle'].map((e) => e.state)).toEqual(['placeholder', 'complete']);
  });

  it('loads multi-trigger content when hover fires, before the timer', async () => {
    const fixture = await create(DeferBlockBehavior.Playthrough);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-multi-trigger-card')).toBeNull();
    const placeholder = el.querySelector('[data-demo-id="multi-trigger"] .placeholder') as HTMLElement;
    placeholder.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('app-multi-trigger-card')).not.toBeNull();
    });
  });

  it('loads multi-trigger content when the timer fires without hover', async () => {
    vi.useFakeTimers();
    try {
      await TestBed.configureTestingModule({ imports: [PrefetchSection], deferBlockBehavior: DeferBlockBehavior.Playthrough }).compileComponents();
      const fixture = TestBed.createComponent(PrefetchSection);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('app-multi-trigger-card')).toBeNull();
      await vi.advanceTimersByTimeAsync(5100);
      vi.useRealTimers();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(el.querySelector('app-multi-trigger-card')).not.toBeNull();
      });
    } finally {
      vi.useRealTimers();
    }
  });
});



