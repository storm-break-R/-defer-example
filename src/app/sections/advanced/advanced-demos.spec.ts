vi.mock('lottie-web', () => ({
  default: { loadAnimation: () => ({ destroy: () => undefined }) },
}));
vi.mock('canvas-confetti', () => ({ default: () => Promise.resolve(null) }));
vi.hoisted(() => {
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdvancedDemos } from './advanced-demos';

describe('AdvancedDemos', () => {
  let fixture: ComponentFixture<AdvancedDemos>;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AdvancedDemos] }).compileComponents();
    fixture = TestBed.createComponent(AdvancedDemos);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('wraps the timer defer in an aria-live polite, atomic region with placeholder text', () => {
    const region = root.querySelector('[data-demo-id="aria-live"] [aria-live]')!;
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.getAttribute('aria-atomic')).toBe('true');
    expect(region.textContent).toContain('Content will load in 2 seconds.');
  });

  it('renders the custom-idle demo with an empty-or-filled log and a toggle', () => {
    expect(root.querySelector('[data-demo-id="custom-idle"]')).toBeTruthy();
    expect(root.querySelector('[data-testid="idle-log"]')).toBeTruthy();
    expect(root.querySelector('[data-testid="idle-delay-toggle"]')).toBeTruthy();
  });
});
