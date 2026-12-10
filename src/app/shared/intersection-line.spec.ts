import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IntersectionLine } from './intersection-line';

@Component({
  imports: [IntersectionLine],
  template: `<app-intersection-line [rootMargin]="margin()" />`,
})
class Host {
  readonly margin = signal('0px 0px -100px 0px');
}

describe('IntersectionLine', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const root = () => el.querySelector('[data-testid="il-root"]') as HTMLElement;
    return { fixture, el, root };
  }

  it('draws the viewport and shrinks the bottom for a negative bottom margin', async () => {
    const { el, root } = await setup();
    expect(el.querySelector('[data-testid="il-viewport"]')).toBeTruthy();
    expect(root().style.top).toBe('0px');
    expect(root().style.right).toBe('0px');
    expect(root().style.bottom).toBe('100px');
    expect(root().style.left).toBe('0px');
    expect(el.querySelector('[data-testid="il-caption"]')?.textContent).toContain(
      '0px 0px -100px',
    );
  });

  it('expands the area for positive margins and keeps percent units', async () => {
    const { fixture, root } = await setup();
    fixture.componentInstance.margin.set('20px 10%');
    await fixture.whenStable();
    expect(root().style.top).toBe('-20px');
    expect(root().style.bottom).toBe('-20px');
    expect(root().style.left).toBe('-10%');
    expect(root().style.right).toBe('-10%');
  });
});
