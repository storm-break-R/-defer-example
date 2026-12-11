import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DeferStateService } from '../core/defer-state.service';
import { DemoLive } from './demo-live';
import { DemoSection } from './demo-section';
import { EagerBlocksCallout } from './eager-blocks-callout';
import { LifecycleStepper } from './lifecycle-stepper';

@Component({
  imports: [LifecycleStepper],
  template: `<app-lifecycle-stepper demoId="d1" />`,
})
class StepperHost {}

let created = 0;
@Component({ selector: 'app-probe', template: 'probe' })
class Probe {
  constructor() {
    created++;
  }
}

@Component({
  imports: [DemoSection, DemoLive, Probe],
  template: `
    <app-demo-section title="t" demoId="d2" code="c" notice="n">
      <ng-template appDemoLive><app-probe /></ng-template>
    </app-demo-section>
  `,
})
class ResetHost {}

describe('LifecycleStepper', () => {
  it('highlights only the current state and follows changes', async () => {
    await TestBed.configureTestingModule({ imports: [StepperHost] }).compileComponents();
    const svc = TestBed.inject(DeferStateService);
    const fixture = TestBed.createComponent(StepperHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.step.active').length).toBe(0);

    svc.report('d1', 'placeholder', 1);
    svc.report('other', 'error', 2);
    await fixture.whenStable();
    expect(el.querySelector('.step.active')?.getAttribute('data-state')).toBe('placeholder');

    svc.report('d1', 'complete', 3);
    await fixture.whenStable();
    const active = el.querySelectorAll('.step.active');
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('data-state')).toBe('complete');
  });

  it('highlights the most recently received state even when it arrives out of order', async () => {
    await TestBed.configureTestingModule({ imports: [StepperHost] }).compileComponents();
    const svc = TestBed.inject(DeferStateService);
    const fixture = TestBed.createComponent(StepperHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    svc.report('d1', 'complete', 10);
    // Late report (earlier timestamp) from a destroyed defer block instance.
    svc.report('d1', 'loading', 5);
    await fixture.whenStable();

    expect(svc.current('d1')).toBe('loading');
    const active = el.querySelectorAll('.step.active');
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('data-state')).toBe('loading');
  });
});

describe('DemoSection reset', () => {
  it('re-creates the live demo and clears its state', async () => {
    created = 0;
    await TestBed.configureTestingModule({ imports: [ResetHost] }).compileComponents();
    const svc = TestBed.inject(DeferStateService);
    const fixture = TestBed.createComponent(ResetHost);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(created).toBe(1);

    svc.report('d2', 'complete', 1);
    await fixture.whenStable();
    expect(el.querySelector('.step.active')).toBeTruthy();

    (el.querySelector('button.reset-demo') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(created).toBe(2);
    expect(el.querySelectorAll('app-probe').length).toBe(1);
    expect(el.querySelector('.step.active')).toBeNull();
  });
});

describe('EagerBlocksCallout', () => {
  it('explains that placeholder, loading and error are loaded eagerly', async () => {
    await TestBed.configureTestingModule({ imports: [EagerBlocksCallout] }).compileComponents();
    const fixture = TestBed.createComponent(EagerBlocksCallout);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('@placeholder');
    expect(text).toContain('@loading');
    expect(text).toContain('@error');
    expect(text).toContain('eagerly');
  });
});
