import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';
import { IntersectionLine } from '../../shared/intersection-line';
import { VpImplicitCard } from '../../heavy/vp-implicit.card';
import { VpRefCard } from '../../heavy/vp-ref.card';
import { VpOptionsCard } from '../../heavy/vp-options.card';
import { WhenConditionCard } from '../../heavy/when-condition.card';

const VP_IMPLICIT_CODE = `@defer (on viewport) {
  <app-vp-implicit-card />
} @placeholder {
  <div>Scroll me into view</div>
}`;

const VP_REF_CODE = `<div #trigger>Watched element</div>

@defer (on viewport(trigger)) {
  <app-vp-ref-card />
} @placeholder {
  <p>Waiting for the element above</p>
}`;

const VP_OPTIONS_CODE = `@defer (on viewport({
  trigger: target,
  rootMargin: '0px 0px -100px 0px',
  threshold: 0.5,
  scrollMargin: '0px'
})) {
  <app-vp-options-card />
} @placeholder {
  <div #target>Scroll me into view</div>
}`;

const WHEN_CODE = `@defer (when enabled()) {
  <app-when-condition-card />
} @placeholder {
  <p>Condition is false</p>
}`;

/** "Viewport and when" section: on viewport, on viewport(ref), viewport options and when. */
@Component({
  selector: 'app-viewport-when-section',
  imports: [
    DemoSection,
    DemoLive,
    IntersectionLine,
    DeferStateDirective,
    VpImplicitCard,
    VpRefCard,
    VpOptionsCard,
    WhenConditionCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spacer" data-testid="vp-spacer">
      <p>Scroll down. The viewport demos below only load once they enter the viewport.</p>
    </div>

    <app-demo-section
      demoId="vp-implicit"
      title="on viewport (placeholder)"
      [code]="vpImplicitCode"
      notice="The chunk is requested only after the placeholder scrolls into view."
    >
      <p explanation>The placeholder is watched. It must have a single root element.</p>
      <ng-template appDemoLive>
        @defer (on viewport) {
          <span deferState="complete" deferDemo="vp-implicit"></span>
          <app-vp-implicit-card />
        } @placeholder {
          <div deferState="placeholder" deferDemo="vp-implicit" class="placeholder">
            Scroll me into view
          </div>
        } @loading {
          <div deferState="loading" deferDemo="vp-implicit">Loading�</div>
        } @error {
          <div deferState="error" deferDemo="vp-implicit">Failed to load</div>
        }
      </ng-template>
    </app-demo-section>

    <div class="spacer short"></div>

    <app-demo-section
      demoId="vp-ref"
      title="on viewport(ref)"
      [code]="vpRefCode"
      notice="The block loads when the referenced element is visible, not the placeholder."
    >
      <p explanation>A template reference variable outside the block is watched.</p>
      <ng-template appDemoLive>
        <div #trigger class="watched">Watched element</div>
        @defer (on viewport(trigger)) {
          <span deferState="complete" deferDemo="vp-ref"></span>
          <app-vp-ref-card />
        } @placeholder {
          <p deferState="placeholder" deferDemo="vp-ref">Waiting for the element above�</p>
        } @loading {
          <p deferState="loading" deferDemo="vp-ref">Loading�</p>
        } @error {
          <p deferState="error" deferDemo="vp-ref">Failed to load</p>
        }
      </ng-template>
    </app-demo-section>

    <div class="spacer short"></div>

    <app-demo-section
      demoId="vp-options"
      title="on viewport with options"
      [code]="vpOptionsCode"
      notice="rootMargin shrinks the bottom of the viewport by 100px and threshold needs half the element visible, so the block loads later than the default."
    >
      <p explanation>
        Options object: <code>rootMargin</code>, <code>threshold</code> and <code>scrollMargin</code>.
      </p>
      <app-intersection-line explanation rootMargin="0px 0px -100px 0px" />
      <ng-template appDemoLive>
        @defer (on viewport({ trigger: target, rootMargin: '0px 0px -100px 0px', threshold: 0.5, scrollMargin: '0px' })) {
          <span deferState="complete" deferDemo="vp-options"></span>
          <app-vp-options-card />
        } @placeholder {
          <div #target deferState="placeholder" deferDemo="vp-options" class="placeholder">
            Scroll me into view
          </div>
        } @loading {
          <div deferState="loading" deferDemo="vp-options">Loading�</div>
        } @error {
          <div deferState="error" deferDemo="vp-options">Failed to load</div>
        }
      </ng-template>
    </app-demo-section>

    <div class="spacer short"></div>

    <app-demo-section
      demoId="when-condition"
      title="when condition"
      [code]="whenCode"
      notice="After the content has rendered, switching the condition back to false does not remove it."
    >
      <p explanation>
        The block loads when the expression becomes truthy.
        <strong data-testid="when-note">
          The trigger is a one-time operation: the condition is not evaluated again after the content has loaded.
        </strong>
      </p>
      <ng-template appDemoLive>
        <button type="button" data-testid="when-toggle" (click)="toggle()">
          Condition: {{ enabled() }} (click to toggle)
        </button>
        @defer (when enabled()) {
          <span deferState="complete" deferDemo="when-condition"></span>
          <app-when-condition-card />
        } @placeholder {
          <p deferState="placeholder" deferDemo="when-condition">Condition is false</p>
        } @loading {
          <p deferState="loading" deferDemo="when-condition">Loading�</p>
        } @error {
          <p deferState="error" deferDemo="when-condition">Failed to load</p>
        }
      </ng-template>
    </app-demo-section>
  `,
  styles: `
    .spacer { min-height: 120vh; display: flex; align-items: flex-start; }
    .spacer.short { min-height: 60vh; }
    .placeholder { padding: 2rem; border: 2px dashed #94a3b8; border-radius: 6px; text-align: center; }
    .watched { padding: 1rem; margin-bottom: 1rem; background: #fef3c7; border-radius: 6px; }
  `,
})
export class ViewportWhenSection {
  protected readonly vpImplicitCode = VP_IMPLICIT_CODE;
  protected readonly vpRefCode = VP_REF_CODE;
  protected readonly vpOptionsCode = VP_OPTIONS_CODE;
  protected readonly whenCode = WHEN_CODE;

  protected readonly enabled = signal(false);

  protected toggle(): void {
    this.enabled.update((v) => !v);
  }
}
