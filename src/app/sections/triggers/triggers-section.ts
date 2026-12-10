import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { TrigHoverImplicitCard } from '../../heavy/trig-hover-implicit.card';
import { TrigHoverRefCard } from '../../heavy/trig-hover-ref.card';
import { TrigIdleTimeoutCard } from '../../heavy/trig-idle-timeout.card';
import { TrigImmediateCard } from '../../heavy/trig-immediate.card';
import { TrigInteractionImplicitCard } from '../../heavy/trig-interaction-implicit.card';
import { TrigInteractionRefCard } from '../../heavy/trig-interaction-ref.card';
import { TrigTimerCard } from '../../heavy/trig-timer.card';
import { CountdownRing } from '../../shared/countdown-ring';
import { IdleIndicator } from '../../shared/idle-indicator';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';

const SINGLE_ROOT =
  'The placeholder must have a single root element. The trigger listens on that element, so a placeholder with several root nodes (or only text) cannot be used.';

/** Event trigger demos: immediate, timer, idle(timeout), interaction and hover. */
@Component({
  selector: 'app-triggers-section',
  imports: [
    DemoSection,
    DemoLive,
    DeferStateDirective,
    CountdownRing,
    IdleIndicator,
    TrigImmediateCard,
    TrigTimerCard,
    TrigIdleTimeoutCard,
    TrigInteractionImplicitCard,
    TrigInteractionRefCard,
    TrigHoverImplicitCard,
    TrigHoverRefCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="triggers-section">
      <app-demo-section
        title="on immediate"
        demoId="trig-immediate"
        [code]="codes.immediate"
        notice="The chunk starts downloading right after the view renders, without waiting for anything."
      >
        <p explanation>Loads as soon as possible, but still outside the initial bundle.</p>
        <ng-template appDemoLive>
          @defer (on immediate) {
            <span deferState="complete" deferDemo="trig-immediate"></span>
            <app-trig-immediate-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="trig-immediate">Placeholder</div>
          } @loading {
            <div deferState="loading" deferDemo="trig-immediate">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-immediate">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on timer(2s)"
        demoId="trig-timer"
        [code]="codes.timer"
        notice="The chunk is requested two seconds after the block is created."
      >
        <p explanation>Loads after a fixed delay.</p>
        <ng-template appDemoLive>
          @defer (on timer(2s)) {
            <span deferState="complete" deferDemo="trig-timer"></span>
            <app-trig-timer-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="trig-timer">
              <app-countdown-ring [durationMs]="2000" />
            </div>
          } @loading {
            <div deferState="loading" deferDemo="trig-timer">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-timer">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on idle(500)"
        demoId="trig-idle-timeout"
        [code]="codes.idleTimeout"
        notice="The browser requests idle time with a 500 ms timeout, so the chunk loads after at most 500 ms even if the page stays busy."
      >
        <p explanation>Loads when the browser is idle, with an upper time limit.</p>
        <ng-template appDemoLive>
          @defer (on idle(500)) {
            <span deferState="complete" deferDemo="trig-idle-timeout"></span>
            <app-trig-idle-timeout-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="trig-idle-timeout">
              <app-idle-indicator [timeoutMs]="500" />
            </div>
          } @loading {
            <div deferState="loading" deferDemo="trig-idle-timeout">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-idle-timeout">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on interaction (implicit placeholder)"
        demoId="trig-interaction-implicit"
        [code]="codes.interactionImplicit"
        notice="Click the placeholder, or focus it and press a key. Nothing loads before that."
      >
        <div explanation>
          <p>The placeholder itself is the trigger element.</p>
          <p class="single-root-note">{{ singleRoot }}</p>
        </div>
        <ng-template appDemoLive>
          @defer (on interaction) {
            <span deferState="complete" deferDemo="trig-interaction-implicit"></span>
            <app-trig-interaction-implicit-card />
          } @placeholder {
            <button type="button" deferState="placeholder" deferDemo="trig-interaction-implicit">
              Click me to load
            </button>
          } @loading {
            <div deferState="loading" deferDemo="trig-interaction-implicit">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-interaction-implicit">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on interaction(ref)"
        demoId="trig-interaction-ref"
        [code]="codes.interactionRef"
        notice="The button lives outside the @defer block and stays after the content loads."
      >
        <p explanation>A template reference variable names any element as the trigger.</p>
        <ng-template appDemoLive>
          <button type="button" #interactionTrigger>Click to load</button>
          @defer (on interaction(interactionTrigger)) {
            <span deferState="complete" deferDemo="trig-interaction-ref"></span>
            <app-trig-interaction-ref-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="trig-interaction-ref">Not loaded yet</div>
          } @loading {
            <div deferState="loading" deferDemo="trig-interaction-ref">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-interaction-ref">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on hover (implicit placeholder)"
        demoId="trig-hover-implicit"
        [code]="codes.hoverImplicit"
        notice="Move the pointer over the placeholder, or focus it with the keyboard."
      >
        <div explanation>
          <p>The placeholder itself is the trigger element.</p>
          <p class="single-root-note">{{ singleRoot }}</p>
        </div>
        <ng-template appDemoLive>
          @defer (on hover) {
            <span deferState="complete" deferDemo="trig-hover-implicit"></span>
            <app-trig-hover-implicit-card />
          } @placeholder {
            <div tabindex="0" deferState="placeholder" deferDemo="trig-hover-implicit">Hover me</div>
          } @loading {
            <div deferState="loading" deferDemo="trig-hover-implicit">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-hover-implicit">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="on hover(ref)"
        demoId="trig-hover-ref"
        [code]="codes.hoverRef"
        notice="Hovering or focusing the button starts the download; the placeholder content is not the trigger."
      >
        <p explanation>A template reference variable names the element to hover.</p>
        <ng-template appDemoLive>
          <button type="button" #hoverTrigger>Hover to load</button>
          @defer (on hover(hoverTrigger)) {
            <span deferState="complete" deferDemo="trig-hover-ref"></span>
            <app-trig-hover-ref-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="trig-hover-ref">Not loaded yet</div>
          } @loading {
            <div deferState="loading" deferDemo="trig-hover-ref">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="trig-hover-ref">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>
    </section>
  `,
})
export class TriggersSection {
  protected readonly singleRoot = SINGLE_ROOT;
  protected readonly codes = {
    immediate: '@defer (on immediate) {\n  <app-trig-immediate-card />\n}',
    timer: '@defer (on timer(2s)) {\n  <app-trig-timer-card />\n}',
    idleTimeout: '@defer (on idle(500)) {\n  <app-trig-idle-timeout-card />\n}',
    interactionImplicit:
      '@defer (on interaction) {\n  <app-card />\n} @placeholder {\n  <button>Click me</button>\n}',
    interactionRef:
      '<button #trigger>Click</button>\n@defer (on interaction(trigger)) {\n  <app-card />\n}',
    hoverImplicit:
      '@defer (on hover) {\n  <app-card />\n} @placeholder {\n  <div>Hover me</div>\n}',
    hoverRef: '<button #trigger>Hover</button>\n@defer (on hover(trigger)) {\n  <app-card />\n}',
  };
}
