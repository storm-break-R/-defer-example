import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { DeferStateService } from '../core/defer-state.service';
import { Callout } from './callout';
import { CodeSnippet } from './code-snippet';
import { DemoLive } from './demo-live';
import { EagerBlocksCallout } from './eager-blocks-callout';
import { LifecycleStepper } from './lifecycle-stepper';

/**
 * Wrapper for one demo: title, explanation slot, live demo slot,
 * lifecycle stepper, template code snippet and a "What to notice" note.
 *
 * Slots: `[explanation]` for the explanation, default slot for the live demo.
 * To make "Reset this demo" re-create the `@defer` block, wrap the live demo in
 * `<ng-template appDemoLive>`; the template is then rendered through an outlet that is
 * destroyed and re-created on reset. Plain projected content cannot be re-created.
 */
@Component({
  selector: 'app-demo-section',
  imports: [CodeSnippet, Callout, LifecycleStepper, EagerBlocksCallout, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="demo-section" [attr.data-demo-id]="demoId() || null">
      <h2 class="demo-title">{{ title() }}</h2>
      <div class="demo-explanation"><ng-content select="[explanation]" /></div>
      @if (demoId()) {
        <app-lifecycle-stepper [demoId]="demoId()" />
      }
      <div class="demo-live">
        @if (live(); as l) {
          @for (k of [resetCount()]; track k) {
            <ng-container [ngTemplateOutlet]="l.template" />
          }
        } @else {
          <ng-content />
        }
      </div>
      <div>
        <button type="button" class="reset-demo" (click)="reset()">Reset this demo</button>
      </div>
      <app-code-snippet [code]="code()" />
      <app-callout heading="What to notice">{{ notice() }}</app-callout>
      <app-eager-blocks-callout />
    </section>
  `,
  styles: `
    .demo-section {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .demo-title {
      margin: 0;
    }
  `,
})
export class DemoSection {
  private readonly deferState = inject(DeferStateService);

  readonly title = input.required<string>();
  readonly code = input.required<string>();
  readonly notice = input.required<string>();
  readonly demoId = input('');

  protected readonly live = contentChild(DemoLive);
  protected readonly resetCount = signal(0);

  /** Destroys the live demo view (and its @defer block) and creates a fresh one. */
  reset(): void {
    if (this.demoId()) this.deferState.clear(this.demoId());
    this.resetCount.update((n) => n + 1);
  }
}
