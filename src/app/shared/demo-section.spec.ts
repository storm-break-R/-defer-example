import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DemoSection } from './demo-section';

@Component({
  imports: [DemoSection],
  template: `
    <app-demo-section
      title="on hover"
      demoId="trig-hover-implicit"
      [code]="code"
      notice="Watch the Stats Panel."
    >
      <p explanation>Loads when hovered.</p>
      <button id="live">Live demo</button>
    </app-demo-section>
  `,
})
class Host {
  code = '@defer (on hover) { <x /> }';
}

describe('DemoSection', () => {
  async function render(): Promise<HTMLElement> {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the title', async () => {
    const el = await render();
    expect(el.querySelector('h2')?.textContent).toContain('on hover');
  });

  it('projects the explanation and the live demo', async () => {
    const el = await render();
    expect(el.querySelector('.demo-explanation')?.textContent).toContain('Loads when hovered.');
    expect(el.querySelector('.demo-live #live')).toBeTruthy();
  });

  it('renders the code snippet', async () => {
    const el = await render();
    expect(el.querySelector('app-code-snippet code')?.textContent).toContain('@defer (on hover)');
  });

  it('renders the "What to notice" note', async () => {
    const el = await render();
    const note = el.querySelector('app-callout');
    expect(note?.textContent).toContain('What to notice');
    expect(note?.textContent).toContain('Watch the Stats Panel.');
  });
});
