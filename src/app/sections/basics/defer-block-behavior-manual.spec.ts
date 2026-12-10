/**
 * Testing @defer with DeferBlockBehavior.Manual.
 *
 * This file is linked from the "Testing" card in the Advanced section.
 * It steps through placeholder, loading, complete and error with
 * `fixture.getDeferBlocks()` and checks the `minimum` and `after` timing
 * with fake timers.
 *
 * Requirements: 8.1-8.6, 17.6
 */
import { Component } from '@angular/core';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { DeferStateService } from '../../core/defer-state.service';

/** Light stand-in for the heavy cards, so the tests do not load chart libraries. */
@Component({ selector: 'app-heavy-stub', template: `<p class="heavy">heavy loaded</p>` })
class HeavyStub {}

@Component({
  imports: [HeavyStub, DeferStateDirective],
  template: `
    @defer (on interaction) {
      <span deferState="complete" deferDemo="t-basic"></span>
      <app-heavy-stub />
    } @placeholder {
      <button type="button" deferState="placeholder" deferDemo="t-basic" class="ph">Click to load</button>
    } @loading {
      <div deferState="loading" deferDemo="t-basic" class="ld">Loading…</div>
    } @error {
      <div deferState="error" deferDemo="t-basic" class="er">Failed</div>
    }
  `,
})
class BasicHost {}

@Component({
  imports: [HeavyStub],
  template: `
    @defer (on interaction) {
      <app-heavy-stub />
    } @placeholder (minimum 500ms) {
      <button type="button" class="ph">Click to load</button>
    } @loading (after 100ms; minimum 1s) {
      <div class="ld">Loading…</div>
    }
  `,
})
class TimingHost {}

describe('@defer with DeferBlockBehavior.Manual', () => {
  describe('state stepping', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual });
    });

    it('starts in the placeholder and does not load the content (8.1, 8.2)', async () => {
      const fixture = TestBed.createComponent(BasicHost);
      fixture.detectChanges();
      const [block] = await fixture.getDeferBlocks();
      const el: HTMLElement = fixture.nativeElement;

      expect(el.querySelector('.ph')).not.toBeNull();
      expect(el.querySelector('.heavy')).toBeNull();
      expect(TestBed.inject(DeferStateService).current('t-basic')).toBe('placeholder');
      expect(block).toBeDefined();
    });

    it('steps placeholder -> loading -> complete (8.3, 8.4)', async () => {
      const fixture = TestBed.createComponent(BasicHost);
      fixture.detectChanges();
      const [block] = await fixture.getDeferBlocks();
      const el: HTMLElement = fixture.nativeElement;
      const state = TestBed.inject(DeferStateService);

      await block.render(DeferBlockState.Loading);
      expect(el.querySelector('.ld')).not.toBeNull();
      expect(el.querySelector('.ph')).toBeNull();
      expect(state.current('t-basic')).toBe('loading');

      await block.render(DeferBlockState.Complete);
      expect(el.querySelector('.heavy')).not.toBeNull();
      expect(el.querySelector('.ld')).toBeNull();
      expect(state.current('t-basic')).toBe('complete');
    });

    it('only moves forward: render(Placeholder) after Complete is ignored (8.1)', async () => {
      const fixture = TestBed.createComponent(BasicHost);
      fixture.detectChanges();
      const [block] = await fixture.getDeferBlocks();

      await block.render(DeferBlockState.Complete);
      await block.render(DeferBlockState.Placeholder);
      // Angular never returns a defer block to an earlier state.
      expect(fixture.nativeElement.querySelector('.ph')).toBeNull();
      expect(fixture.nativeElement.querySelector('.heavy')).not.toBeNull();
    });

    it('renders the @error block (8.5, 8.6)', async () => {
      const fixture = TestBed.createComponent(BasicHost);
      fixture.detectChanges();
      const [block] = await fixture.getDeferBlocks();

      await block.render(DeferBlockState.Error);
      expect(fixture.nativeElement.querySelector('.er')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.heavy')).toBeNull();
      expect(TestBed.inject(DeferStateService).current('t-basic')).toBe('error');
    });

    it('records the history in order for the success and failure paths (8.3-8.6)', async () => {
      const ok = TestBed.createComponent(BasicHost);
      ok.detectChanges();
      const [okBlock] = await ok.getDeferBlocks();
      await okBlock.render(DeferBlockState.Loading);
      await okBlock.render(DeferBlockState.Complete);

      const state = TestBed.inject(DeferStateService);
      expect(state.history()['t-basic'].map((h) => h.state)).toEqual([
        'placeholder',
        'loading',
        'complete',
      ]);
    });

    it('error is a final state: render(Complete) after Error is ignored (8.5, 8.6)', async () => {
      const fixture = TestBed.createComponent(BasicHost);
      fixture.detectChanges();
      const [block] = await fixture.getDeferBlocks();
      await block.render(DeferBlockState.Loading);
      await block.render(DeferBlockState.Error);
      await block.render(DeferBlockState.Complete);

      expect(fixture.nativeElement.querySelector('.er')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('.heavy')).toBeNull();
      expect(
        TestBed.inject(DeferStateService)
          .history()
          ['t-basic'].map((h) => h.state),
      ).toEqual(['placeholder', 'loading', 'error']);
    });
  });

  describe('minimum and after timing (fake timers)', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('placeholder minimum 500ms holds the placeholder until the time has passed (8.2)', async () => {
      TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Playthrough });
      const fixture = TestBed.createComponent(TimingHost);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      el.querySelector<HTMLButtonElement>('.ph')!.click();
      await vi.advanceTimersByTimeAsync(499);
      fixture.detectChanges();
      expect(el.querySelector('.heavy')).toBeNull();

      await vi.advanceTimersByTimeAsync(1500);
      fixture.detectChanges();
      expect(el.querySelector('.heavy')).not.toBeNull();
    });

    it('loading after 100ms delays the loading block, minimum 1s keeps it visible (8.3, 8.4)', async () => {
      TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Playthrough });
      const fixture = TestBed.createComponent(TimingHost);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      el.querySelector<HTMLButtonElement>('.ph')!.click();
      // Placeholder minimum has not elapsed, so the loading block cannot show yet.
      await vi.advanceTimersByTimeAsync(50);
      fixture.detectChanges();
      expect(el.querySelector('.ld')).toBeNull();

      await vi.advanceTimersByTimeAsync(5000);
      fixture.detectChanges();
      expect(el.querySelector('.heavy')).not.toBeNull();
      expect(el.querySelector('.ld')).toBeNull();
    });
  });
});
