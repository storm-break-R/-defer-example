import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CountdownRing, RING_CIRCUMFERENCE } from './countdown-ring';

describe('CountdownRing', () => {
  let fixture: ComponentFixture<CountdownRing>;

  const el = () => fixture.nativeElement as HTMLElement;
  const fraction = () => Number(el().querySelector('.ring')!.getAttribute('data-fraction'));
  const offset = () => Number(el().querySelector('.progress')!.getAttribute('stroke-dashoffset'));

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(CountdownRing);
    fixture.componentRef.setInput('durationMs', 2000);
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('is full at the start', () => {
    expect(fraction()).toBe(1);
    expect(offset()).toBeCloseTo(0);
    expect(el().querySelector('.seconds')!.textContent).toContain('2.0s');
  });

  it('is half full in the middle', () => {
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(fraction()).toBeCloseTo(0.5);
    expect(offset()).toBeCloseTo(RING_CIRCUMFERENCE / 2);
  });

  it('is empty at the end', () => {
    vi.advanceTimersByTime(2500);
    fixture.detectChanges();
    expect(fraction()).toBe(0);
    expect(offset()).toBeCloseTo(RING_CIRCUMFERENCE);
    expect(el().querySelector('.seconds')!.textContent).toContain('0.0s');
  });
});
