import { TestBed } from '@angular/core/testing';
import { LayoutShell } from './layout-shell';
import { SECTION_IDS, SECTIONS } from './section-registry';

describe('LayoutShell', () => {
  async function render() {
    await TestBed.configureTestingModule({ imports: [LayoutShell] }).compileComponents();
    const fixture = TestBed.createComponent(LayoutShell);
    await fixture.whenStable();
    return fixture;
  }

  it('renders the demo column before the stats panel as two columns', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const layout = el.querySelector('.layout') as HTMLElement;
    const children = Array.from(layout.children);
    expect(children.length).toBe(2);
    expect(children[0].matches('[data-testid="demo-column"]')).toBe(true);
    expect(children[1].matches('[data-testid="stats-column"]')).toBe(true);
    expect(children[1].querySelector('app-stats-panel')).not.toBeNull();
  });

  it('renders sections in registry order from basic to advanced', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const ids = Array.from(el.querySelectorAll('[data-section-id]')).map((n) =>
      n.getAttribute('data-section-id'),
    );
    expect(ids).toEqual([
      'basics',
      'triggers',
      'viewport-when',
      'prefetch',
      'nested',
      'pitfalls',
      'advanced',
    ]);
    expect(ids).toEqual([...SECTION_IDS]);
    expect(SECTIONS.length).toBe(7);
  });

  it('toggles the collapsible panel state', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector('[data-testid="panel-toggle"]') as HTMLButtonElement;
    const column = el.querySelector('[data-testid="stats-column"]') as HTMLElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    await fixture.whenStable();
    expect(column.classList.contains('open')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('renders the information cards in the advanced section', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const cards = el.querySelector('[data-section-id="advanced"] app-info-cards') as HTMLElement;
    expect(cards).not.toBeNull();
    expect(cards.textContent).toContain('--no-hmr');
    expect(cards.textContent).toContain('placeholder');
  });

  it('renders the testing card with the Manual excerpt and spec path', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const card = el.querySelector('[data-testid="info-testing"]') as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain('DeferBlockBehavior.Manual');
    expect(card.textContent).toContain('only moves forward');
    expect(card.textContent).toContain('Error');
    expect(card.querySelector('[data-testid="info-testing-spec"]')!.textContent).toContain(
      'src/app/sections/basics/defer-block-behavior-manual.spec.ts',
    );
  });

  it('restores the stats panel into view when it becomes hidden', async () => {
    const original = globalThis.IntersectionObserver;
    const callbacks = new Map<Element, IntersectionObserverCallback>();
    class FakeObserver {
      constructor(private readonly cb: IntersectionObserverCallback) {}
      observe(el: Element) {
        callbacks.set(el, this.cb);
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    }
    globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
    try {
      const fixture = await render();
      const column = (fixture.nativeElement as HTMLElement).querySelector(
        '[data-testid="stats-column"]',
      ) as HTMLElement;
      const scrollSpy = vi.fn();
      column.scrollIntoView = scrollSpy;
      const callback = callbacks.get(column);
      expect(callback).toBeDefined();

      callback!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
      expect(scrollSpy).not.toHaveBeenCalled();

      callback!([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
      expect(scrollSpy).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });});


