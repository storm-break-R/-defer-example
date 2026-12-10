import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CustomIdleService } from '../../core/custom-idle.service';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { IdleLogService } from '../../core/idle-log.service';
import { AriaLiveCard } from '../../heavy/aria-live.card';
import { CustomIdleCard } from '../../heavy/custom-idle.card';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';

const EXTRA_DELAY_MS = 2000;

/** Advanced demos: custom idle service and an aria-live wrapper around a deferred block. */
@Component({
  selector: 'app-advanced-demos',
  imports: [DemoSection, DemoLive, DeferStateDirective, CustomIdleCard, AriaLiveCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="advanced-demos">
      <app-demo-section
        title="Custom idle service"
        demoId="custom-idle"
        [code]="codes.customIdle"
        notice="Every idle request made by @defer goes through CustomIdleService. Turn on the toggle and reset the demo to see the extra delay."
      >
        <div explanation>
          <p>The app registers <code>provideIdleServiceWith(CustomIdleService)</code>, so the default idle trigger calls it.</p>
          <label>
            <input
              type="checkbox"
              data-testid="idle-delay-toggle"
              [checked]="idle.idleDelayMs() > 0"
              (change)="toggleDelay($any($event.target).checked)"
            />
            Add {{ extraDelayMs }} ms extra idle delay
          </label>
          <h4>Idle request log</h4>
          <ul data-testid="idle-log">
            @for (entry of log.entries(); track entry.id) {
              <li>#{{ entry.id }}: {{ entry.status }} (extra delay {{ entry.extraDelayMs }} ms)</li>
            } @empty {
              <li>No idle requests yet.</li>
            }
          </ul>
        </div>
        <ng-template appDemoLive>
          @defer {
            <span deferState="complete" deferDemo="custom-idle"></span>
            <app-custom-idle-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="custom-idle">Waiting for idle…</div>
          } @loading {
            <div deferState="loading" deferDemo="custom-idle">Loading…</div>
          } @error {
            <div deferState="error" deferDemo="custom-idle">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        title="aria-live region"
        demoId="aria-live"
        [code]="codes.ariaLive"
        notice="The wrapper stays in the DOM, so screen readers announce each change from placeholder to loading to content."
      >
        <p explanation>Wrap the block in a live region so assistive technology announces the swap.</p>
        <ng-template appDemoLive>
          <div aria-live="polite" aria-atomic="true" data-testid="aria-live-region">
            @defer (on timer(2s)) {
              <span deferState="complete" deferDemo="aria-live"></span>
              <app-aria-live-card />
            } @placeholder {
              <div deferState="placeholder" deferDemo="aria-live">Content will load in 2 seconds.</div>
            } @loading {
              <div deferState="loading" deferDemo="aria-live">Loading content…</div>
            } @error {
              <div deferState="error" deferDemo="aria-live">Content failed to load.</div>
            }
          </div>
        </ng-template>
      </app-demo-section>
    </div>
  `,
})
export class AdvancedDemos {
  protected readonly idle = inject(CustomIdleService);
  protected readonly log = inject(IdleLogService);
  protected readonly extraDelayMs = EXTRA_DELAY_MS;
  protected readonly codes = {
    customIdle:
      '// app.config.ts\nprovideIdleServiceWith(CustomIdleService)\n\n// template\n@defer {\n  <app-custom-idle-card />\n}',
    ariaLive:
      '<div aria-live="polite" aria-atomic="true">\n  @defer (on timer(2s)) {\n    <app-aria-live-card />\n  } @placeholder {\n    Content will load in 2 seconds.\n  }\n</div>',
  };

  protected toggleDelay(on: boolean): void {
    this.idle.idleDelayMs.set(on ? EXTRA_DELAY_MS : 0);
  }
}
