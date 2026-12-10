import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { DeferStateService } from '../../core/defer-state.service';
import { NestedSection } from './nested-section';

describe('NestedSection', () => {
  async function setup() {
    TestBed.configureTestingModule({
      imports: [NestedSection],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(NestedSection);
    await fixture.whenStable();
    const states = TestBed.inject(DeferStateService);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, states, el };
  }

  function order(states: DeferStateService, demoId: string): string[] {
    return states
      .events()
      .filter((e) => e.demoId === demoId)
      .map((e) => e.state);
  }

  it('shows the different-trigger demo placeholder, both waterfalls and the best-practice note', async () => {
    const { el } = await setup();
    expect(el.querySelector('[data-testid="nested-different-placeholder"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="nested-best-practice"]')?.textContent).toContain(
      'different triggers for nested blocks',
    );
    expect(el.querySelectorAll('[data-testid="nested-waterfall"]').length).toBe(2);
  });

  it('same trigger: the inner block can only be rendered after the outer block completed', async () => {
    const { fixture, states, el } = await setup();
    const blocks = await fixture.getDeferBlocks();
    // The inner block does not exist until the outer content is rendered.
    expect(el.querySelector('[data-testid="nested-same-inner"]')).toBeNull();

    await blocks[0].render(DeferBlockState.Complete);
    expect(el.querySelector('[data-testid="nested-same-outer"]')).toBeTruthy();
    const nested = await blocks[0].getDeferBlocks();
    expect(nested).toHaveLength(1);
    expect(el.querySelector('[data-testid="nested-same-inner"]')).toBeNull();

    await nested[0].render(DeferBlockState.Complete);
    expect(el.querySelector('[data-testid="nested-same-inner"]')).toBeTruthy();

    const log = states.events().map((e) => e.demoId + ':' + e.state);
    expect(log.indexOf('nested-same-inner:complete')).toBeGreaterThan(log.indexOf('nested-same:complete'));
    expect(log.indexOf('nested-same:complete')).toBeGreaterThanOrEqual(0);
  });
  it('different triggers: inner block stays a placeholder until it is rendered on its own', async () => {
    const { fixture, states, el } = await setup();
    const blocks = await fixture.getDeferBlocks();
    await blocks[1].render(DeferBlockState.Complete);

    expect(el.querySelector('[data-testid="nested-different-outer"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="nested-different-inner"]')).toBeNull();
    expect(order(states, 'nested-different')).toEqual(['placeholder', 'complete']);
    expect(order(states, 'nested-different-inner')).toEqual(['placeholder']);

    const nested = await blocks[1].getDeferBlocks();
    await nested[0].render(DeferBlockState.Complete);
    expect(el.querySelector('[data-testid="nested-different-inner"]')).toBeTruthy();
    expect(order(states, 'nested-different-inner')).toEqual(['placeholder', 'complete']);
  });
});
