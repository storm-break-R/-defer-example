import { TestBed } from '@angular/core/testing';
import { IdleIndicator } from './idle-indicator';

describe('IdleIndicator', () => {
  it('starts busy and becomes idle', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(IdleIndicator);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.idle-indicator')!.getAttribute('data-state')).toBe('busy');
    await vi.advanceTimersByTimeAsync(600);
    fixture.detectChanges();
    expect(el.querySelector('.idle-indicator')!.getAttribute('data-state')).toBe('idle');
    vi.useRealTimers();
  });
});
