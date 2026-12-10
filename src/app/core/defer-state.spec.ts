import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DeferStateDirective } from './defer-state.directive';
import { DeferStateService } from './defer-state.service';

@Component({
  imports: [DeferStateDirective],
  template: `<div deferState="placeholder" deferDemo="demo-a"></div>`,
})
class HostComponent {}

describe('DeferStateService', () => {
  it('returns null before any report', () => {
    expect(TestBed.inject(DeferStateService).current('x')).toBeNull();
  });

  it('current returns the latest state per demo and keeps history', () => {
    const s = TestBed.inject(DeferStateService);
    s.report('a', 'placeholder', 1);
    s.report('b', 'loading', 2);
    s.report('a', 'complete', 3);
    expect(s.current('a')).toBe('complete');
    expect(s.current('b')).toBe('loading');
    expect(s.history()['a']).toEqual([
      { state: 'placeholder', t: 1 },
      { state: 'complete', t: 3 },
    ]);
    expect(s.events().length).toBe(3);
  });

  it('directive reports its state on init', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const s = TestBed.inject(DeferStateService);
    expect(s.current('demo-a')).toBe('placeholder');
    expect(s.events()[0].t).toBeGreaterThanOrEqual(0);
  });
});
