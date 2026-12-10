// jsdom has no canvas. lottie-web draws on a canvas while its module loads, so give it a
// minimal 2D context before the cards (and lottie-web) are imported.
vi.hoisted(() => {
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeferStateService } from '../../core/defer-state.service';
import { TriggersSection } from './triggers-section';

describe('TriggersSection', () => {
  let fixture: ComponentFixture<TriggersSection>;
  let root: HTMLElement;
  let state: DeferStateService;

  const demo = (id: string) => root.querySelector<HTMLElement>(`[data-demo-id="${id}"]`)!;
  const live = (id: string) => demo(id).querySelector<HTMLElement>('.demo-live')!;

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function create(): Promise<void> {
    await TestBed.configureTestingModule({ imports: [TriggersSection] }).compileComponents();
    fixture = TestBed.createComponent(TriggersSection);
    root = fixture.nativeElement as HTMLElement;
    state = TestBed.inject(DeferStateService);
    fixture.detectChanges();
  }

  /** Waits (real time) until the demo reports `complete`. */
  async function untilComplete(id: string): Promise<void> {
    for (let i = 0; i < 50 && state.current(id) !== 'complete'; i++) {
      await new Promise((r) => setTimeout(r, 10));
      await settle();
    }
    expect(state.current(id)).toBe('complete');
  }

  describe('without timers', () => {
    beforeEach(create);

    it('renders all seven demos with a placeholder', () => {
      const ids = [
        'trig-immediate', 'trig-timer', 'trig-idle-timeout', 'trig-interaction-implicit',
        'trig-interaction-ref', 'trig-hover-implicit', 'trig-hover-ref',
      ];
      for (const id of ids) expect(demo(id), id).toBeTruthy();
      expect(state.current('trig-interaction-implicit')).toBe('placeholder');
      expect(state.current('trig-hover-ref')).toBe('placeholder');
    });

    it('states the single-root rule on both implicit demos', () => {
      for (const id of ['trig-interaction-implicit', 'trig-hover-implicit']) {
        expect(demo(id).querySelector('.demo-explanation')?.textContent).toContain('single root element');
      }
    });

    it('loads on immediate', async () => {
      await untilComplete('trig-immediate');
      expect(live('trig-immediate').querySelector('app-trig-immediate-card')).toBeTruthy();
    });

    it('does not load on interaction before an event, then loads on click', async () => {
      await settle();
      expect(state.current('trig-interaction-implicit')).toBe('placeholder');
      live('trig-interaction-implicit').querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await untilComplete('trig-interaction-implicit');
      expect(live('trig-interaction-implicit').querySelector('app-trig-interaction-implicit-card')).toBeTruthy();
    });

    it('loads on interaction(ref) after keydown on the referenced button', async () => {
      live('trig-interaction-ref').querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await untilComplete('trig-interaction-ref');
      expect(live('trig-interaction-ref').querySelector('app-trig-interaction-ref-card')).toBeTruthy();
    });

    it('loads on hover (implicit) after mouseover', async () => {
      await settle();
      expect(state.current('trig-hover-implicit')).toBe('placeholder');
      live('trig-hover-implicit').querySelector('[tabindex]')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      await untilComplete('trig-hover-implicit');
    });

    it('loads on hover(ref) after focusin', async () => {
      live('trig-hover-ref').querySelector('button')!.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await untilComplete('trig-hover-ref');
      expect(live('trig-hover-ref').querySelector('app-trig-hover-ref-card')).toBeTruthy();
    });
  });

  describe('with fake timers', () => {
    beforeEach(async () => {
      vi.useFakeTimers();
      await create();
    });
    afterEach(() => vi.useRealTimers());

    it('on timer(2s) stays in placeholder until two seconds have passed', async () => {
      await vi.advanceTimersByTimeAsync(1900);
      expect(state.current('trig-timer')).toBe('placeholder');
      await vi.advanceTimersByTimeAsync(200);
      vi.useRealTimers();
      await untilComplete('trig-timer');
      expect(live('trig-timer').querySelector('app-trig-timer-card')).toBeTruthy();
    });

    it('on idle(500) loads once the idle timeout has passed', async () => {
      await vi.advanceTimersByTimeAsync(600);
      vi.useRealTimers();
      await untilComplete('trig-idle-timeout');
    });
  });
});
