import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ViewportWhenSection } from './viewport-when.section';

// lottie-web and canvas-confetti need a canvas 2D context, which jsdom does not provide.
vi.mock('lottie-web', () => ({ default: { loadAnimation: () => ({ destroy: () => undefined }) } }));

vi.mock('canvas-confetti', () => ({
  default: Object.assign(() => Promise.resolve(null), { reset: () => undefined }),
}));

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  readonly observed = new Set<Element>();
  constructor(
    private readonly cb: Callback,
    readonly options?: IntersectionObserverInit,
  ) {
    MockIntersectionObserver.instances.push(this);
  }
  observe(el: Element): void { this.observed.add(el); }
  unobserve(el: Element): void { this.observed.delete(el); }
  disconnect(): void { this.observed.clear(); }
  takeRecords(): IntersectionObserverEntry[] { return []; }
  /** Reports every observed element as intersecting. */
  fire(): void {
    this.cb([...this.observed].map((target) => ({ target, isIntersecting: true })));
  }
}

describe('ViewportWhenSection', () => {
  const original = globalThis.IntersectionObserver;

  beforeEach(() => {
    MockIntersectionObserver.instances = [];
    globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
  });
  afterEach(() => {
    globalThis.IntersectionObserver = original;
  });

  async function render() {
    await TestBed.configureTestingModule({
      imports: [ViewportWhenSection],
    }).compileComponents();
    const fixture = TestBed.createComponent(ViewportWhenSection);
    await fixture.whenStable();
    return fixture;
  }

  async function settle(fixture: { whenStable(): Promise<unknown> }) {
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 20));
      await fixture.whenStable();
    }
  }

  function demo(fixture: { nativeElement: HTMLElement }, id: string): HTMLElement {
    return fixture.nativeElement.querySelector(`[data-demo-id="${id}"]`) as HTMLElement;
  }

  it('renders a spacer before the viewport demos and four demo sections', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const spacer = el.querySelector('[data-testid="vp-spacer"]');
    const first = demo(fixture, 'vp-implicit');
    expect(spacer).toBeTruthy();
    expect(spacer!.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const id of ['vp-implicit', 'vp-ref', 'vp-options', 'when-condition']) {
      expect(demo(fixture, id)).toBeTruthy();
    }
  });

  it('keeps viewport content unloaded until the observer reports intersection', async () => {
    const fixture = await render();
    await settle(fixture);
    expect(demo(fixture, 'vp-implicit').querySelector('[data-testid="vp-implicit-content"]')).toBeNull();
    expect(demo(fixture, 'vp-ref').querySelector('[data-testid="vp-ref-content"]')).toBeNull();
    expect(demo(fixture, 'vp-options').querySelector('[data-testid="vp-options-content"]')).toBeNull();
    expect(MockIntersectionObserver.instances.length).toBeGreaterThan(0);
  });

  it('loads viewport content once the observed elements intersect', async () => {
    const fixture = await render();
    await settle(fixture);
    for (let round = 0; round < 3; round++) {
      MockIntersectionObserver.instances.forEach((o) => o.fire());
      await settle(fixture);
    }
    expect(demo(fixture, 'vp-implicit').querySelector('[data-testid="vp-implicit-content"]')).toBeTruthy();
    expect(demo(fixture, 'vp-ref').querySelector('[data-testid="vp-ref-content"]')).toBeTruthy();
    expect(demo(fixture, 'vp-options').querySelector('[data-testid="vp-options-content"]')).toBeTruthy();
  });

  it('states that when is a one-time operation', async () => {
    const fixture = await render();
    expect(demo(fixture, 'when-condition').textContent).toContain('one-time operation');
  });

  it('loads on true and keeps the content after the condition returns to false', async () => {
    const fixture = await render();
    const section = demo(fixture, 'when-condition');
    const toggle = () =>
      (section.querySelector('[data-testid="when-toggle"]') as HTMLButtonElement).click();
    expect(section.querySelector('[data-testid="when-content"]')).toBeNull();

    toggle();
    await settle(fixture);
    expect(section.querySelector('[data-testid="when-content"]')).toBeTruthy();

    toggle();
    await settle(fixture);
    expect(section.textContent).toContain('Condition: false');
    expect(section.querySelector('[data-testid="when-content"]')).toBeTruthy();
  });
});
