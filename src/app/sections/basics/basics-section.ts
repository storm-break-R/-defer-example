import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { Callout } from '../../shared/callout';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';
import { BasicIdleCard } from '../../heavy/basic-idle.card';
import { ErrorBlockCard } from '../../heavy/error-block.card';
import { LoadingParamsCard } from '../../heavy/loading-params.card';
import { PlaceholderMinCard } from '../../heavy/placeholder-min.card';

const CODE_IDLE = `@defer {
  <app-basic-idle-card />
} @placeholder {
  <div>Placeholder: waiting for idle</div>
}`;

const CODE_PLACEHOLDER_MIN = `@defer (on interaction) {
  <app-placeholder-min-card />
} @placeholder (minimum 500ms) {
  <button>Click to load</button>
}`;

const CODE_LOADING = `@defer (on interaction) {
  <app-loading-params-card />
} @placeholder {
  <button>Click to load</button>
} @loading (after 100ms; minimum 1s) {
  <div>Loading…</div>
}`;

const CODE_ERROR = `@defer (on interaction) {
  <app-error-block-card />
} @placeholder {
  <button>Click to load</button>
} @error {
  <div>Failed to load</div>
}`;

/** Self-contained "Sub-blocks" section: @placeholder, @loading and @error demos. */
@Component({
  selector: 'app-basics-section',
  imports: [
    DemoSection,
    DemoLive,
    Callout,
    DeferStateDirective,
    BasicIdleCard,
    PlaceholderMinCard,
    LoadingParamsCard,
    ErrorBlockCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-callout heading="Animation in placeholders and loading blocks">
      Animation code you put in <code>&#64;placeholder</code> or <code>&#64;loading</code> (like the CSS
      pulse below) is part of the initial bundle. Only the content of the main block is deferred.
    </app-callout>
    <app-callout heading="Shared libraries make shared chunks">
      Each demo here has its own wrapper chunk. When two wrappers import the same adapter (for example
      Chart.js is also used by the timer and prefetch demos), the library is placed in a shared chunk
      that both wrappers load.
    </app-callout>

    <app-demo-section
      demoId="basic-idle"
      title="Basic @defer (default idle) with @placeholder"
      [code]="codeIdle"
      notice="With no trigger, the block loads when the browser is idle. The placeholder shows first, then the Chart.js card replaces it. Chart.js is shared with other demos that use the chart adapter."
    >
      <p explanation>
        A bare <code>&#64;defer</code> uses <code>on idle</code>. <code>&#64;placeholder</code> is shown
        until the chunk is requested.
      </p>
      <ng-template appDemoLive>
        @defer {
          <span deferState="complete" deferDemo="basic-idle"></span>
          <app-basic-idle-card />
        } @placeholder {
          <div deferState="placeholder" deferDemo="basic-idle" class="ph">Placeholder: waiting for idle</div>
        } @loading {
          <div deferState="loading" deferDemo="basic-idle" class="ph">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="basic-idle" class="ph err">Failed to load</div>
        }
      </ng-template>
    </app-demo-section>

    <app-demo-section
      demoId="placeholder-min"
      title="@placeholder (minimum 500ms)"
      [code]="codePlaceholderMin"
      notice="Set the delay slider to 0 and click. The placeholder still stays for 500 ms so it does not flash. The pulsing dot is CSS in the placeholder, so it is in the initial bundle. The GSAP chunk is shared with other demos using the gsap adapter."
    >
      <p explanation>
        <code>minimum</code> keeps the placeholder visible for at least that long once it has rendered.
        The placeholder has a single root element, as <code>on interaction</code> requires.
      </p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="placeholder-min"></span>
          <app-placeholder-min-card />
        } @placeholder (minimum 500ms) {
          <button type="button" deferState="placeholder" deferDemo="placeholder-min" class="ph">
            <span class="dot"></span> Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="placeholder-min" class="ph">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="placeholder-min" class="ph err">Failed to load</div>
        }
      </ng-template>
    </app-demo-section>

    <app-demo-section
      demoId="loading-params"
      title="@loading (after 100ms; minimum 1s)"
      [code]="codeLoading"
      notice="Raise the delay slider to 2 s and click. Loading appears only after 100 ms and stays for at least 1 s. With the delay at 0, the chunk arrives before 100 ms and @loading never shows. The spinner is CSS in the loading block, so it is in the initial bundle."
    >
      <p explanation>
        <code>after</code> delays showing <code>&#64;loading</code>. <code>minimum</code> keeps it visible
        once shown. Lottie is shared with other demos that use the lottie adapter.
      </p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="loading-params"></span>
          <app-loading-params-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="loading-params" class="ph">Click to load</button>
        } @loading (after 100ms; minimum 1s) {
          <div deferState="loading" deferDemo="loading-params" class="ph"><span class="spinner"></span> Loading…</div>
        } @error {
          <div deferState="error" deferDemo="loading-params" class="ph err">Failed to load</div>
        }
      </ng-template>
    </app-demo-section>

    <app-demo-section
      demoId="error-block"
      title="@error"
      [code]="codeError"
      notice="Use the Controls bar to mark the confetti chunk as broken, then click. The request returns HTTP 500 and the @error block renders. Confetti is shared with other demos that use the confetti adapter."
    >
      <p explanation>
        <code>&#64;error</code> renders when the chunk fails to load. Break the chunk in the Controls bar
        first, then trigger the demo.
      </p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="error-block"></span>
          <app-error-block-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="error-block" class="ph">Click to load</button>
        } @loading {
          <div deferState="loading" deferDemo="error-block" class="ph">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="error-block" class="ph err">Failed to load the chunk</div>
        }
      </ng-template>
    </app-demo-section>
  `,
  styles: `
    :host { display: block; }
    .ph { padding: 0.75rem 1rem; border: 1px dashed #94a3b8; border-radius: 4px; background: #f8fafc; color: #1e293b; }
    .err { border-color: #dc2626; background: #fef2f2; color: #7f1d1d; }
    .dot { display: inline-block; width: 0.6rem; height: 0.6rem; border-radius: 50%; background: #3f51b5; animation: pulse 1s ease-in-out infinite; }
    .spinner { display: inline-block; width: 0.9rem; height: 0.9rem; border: 2px solid #cbd5e1; border-top-color: #3f51b5; border-radius: 50%; animation: spin 0.8s linear infinite; vertical-align: middle; }
    @keyframes pulse { 50% { opacity: 0.3; } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .dot, .spinner { animation: none; } }
  `,
})
export class BasicsSection {
  protected readonly codeIdle = CODE_IDLE;
  protected readonly codePlaceholderMin = CODE_PLACEHOLDER_MIN;
  protected readonly codeLoading = CODE_LOADING;
  protected readonly codeError = CODE_ERROR;
}
