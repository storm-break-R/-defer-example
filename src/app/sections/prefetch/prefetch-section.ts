import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';
import { MultiTriggerCard } from '../../heavy/multi-trigger.card';
import { PrefetchHoverCard } from '../../heavy/prefetch-hover.card';
import { PrefetchIdleTimeoutCard } from '../../heavy/prefetch-idle-timeout.card';
import { PrefetchIdleCard } from '../../heavy/prefetch-idle.card';

const NO_NEW_DOWNLOAD =
  'Watch the Stats Panel: the chunk appears with a "prefetched" badge while this demo still shows its placeholder. ' +
  'Triggering the main trigger afterwards renders the content without a new download.';

/** Prefetch and multiple-trigger demos (Requirement 11). */
@Component({
  selector: 'app-prefetch-section',
  imports: [DemoSection, DemoLive, DeferStateDirective, PrefetchIdleCard, PrefetchIdleTimeoutCard, PrefetchHoverCard, MultiTriggerCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
      <app-demo-section demoId="prefetch-idle" title="on interaction; prefetch on idle" [code]="idleCode" [notice]="note">
        <p explanation>
          Click the placeholder to render. The chunk is fetched when the browser is idle, so it is already
          <span class="badge">prefetched</span> by then.
        </p>
        <ng-template appDemoLive>
          @defer (on interaction; prefetch on idle) {
            <span deferState="complete" deferDemo="prefetch-idle"></span>
            <app-prefetch-idle-card />
          } @placeholder {
            <button type="button" class="placeholder" deferState="placeholder" deferDemo="prefetch-idle">Click to render</button>
          } @loading {
            <div deferState="loading" deferDemo="prefetch-idle">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="prefetch-idle">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section demoId="prefetch-idle-timeout" title="on interaction; prefetch on idle(500)" [code]="idleTimeoutCode" [notice]="note">
        <p explanation>
          The prefetch waits for idle but runs after 500 ms at the latest. The chunk shows a
          <span class="badge">prefetched</span> badge.
        </p>
        <ng-template appDemoLive>
          @defer (on interaction; prefetch on idle(500)) {
            <span deferState="complete" deferDemo="prefetch-idle-timeout"></span>
            <app-prefetch-idle-timeout-card />
          } @placeholder {
            <button type="button" class="placeholder" deferState="placeholder" deferDemo="prefetch-idle-timeout">Click to render</button>
          } @loading {
            <div deferState="loading" deferDemo="prefetch-idle-timeout">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="prefetch-idle-timeout">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section demoId="prefetch-hover" title="on interaction; prefetch on hover" [code]="hoverCode" [notice]="note">
        <p explanation>
          Hover the placeholder to start the download, then click to render. The chunk is
          <span class="badge">prefetched</span> and the click starts no new download.
        </p>
        <ng-template appDemoLive>
          @defer (on interaction; prefetch on hover) {
            <span deferState="complete" deferDemo="prefetch-hover"></span>
            <app-prefetch-hover-card />
          } @placeholder {
            <button type="button" class="placeholder" deferState="placeholder" deferDemo="prefetch-hover">Hover, then click</button>
          } @loading {
            <div deferState="loading" deferDemo="prefetch-hover">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="prefetch-hover">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        demoId="multi-trigger"
        title="on hover; on timer(5s)"
        [code]="multiCode"
        notice="Triggers separated by semicolons are combined with OR. Hover loads the content at once. If you do nothing, the 5 second timer loads it."
      >
        <p explanation>Whichever trigger fires first loads the content.</p>
        <ng-template appDemoLive>
          @defer (on hover; on timer(5s)) {
            <span deferState="complete" deferDemo="multi-trigger"></span>
            <app-multi-trigger-card />
          } @placeholder {
            <div class="placeholder" deferState="placeholder" deferDemo="multi-trigger">Hover me or wait 5 seconds</div>
          } @loading {
            <div deferState="loading" deferDemo="multi-trigger">Loadingâ€¦</div>
          } @error {
            <div deferState="error" deferDemo="multi-trigger">Failed to load</div>
          }
        </ng-template>
      </app-demo-section>
  `,
  styles: `
    .badge {
      background: #2e7d32;
      color: #fff;
      border-radius: 4px;
      padding: 0 0.4rem;
      font-size: 0.8em;
    }
    .placeholder {
      padding: 1rem;
      border: 1px dashed #888;
      border-radius: 8px;
    }
  `,
})
export class PrefetchSection {
  protected readonly note = NO_NEW_DOWNLOAD;
  protected readonly idleCode = block('on interaction; prefetch on idle', 'app-prefetch-idle-card', 'Click to render');
  protected readonly idleTimeoutCode = block('on interaction; prefetch on idle(500)', 'app-prefetch-idle-timeout-card', 'Click to render');
  protected readonly hoverCode = block('on interaction; prefetch on hover', 'app-prefetch-hover-card', 'Hover, then click');
  protected readonly multiCode = block('on hover; on timer(5s)', 'app-multi-trigger-card', 'Hover me or wait 5 seconds', 'div');
}

function block(triggers: string, tag: string, label: string, el = 'button'): string {
  return `@defer (${triggers}) {
  <${tag} />
} @placeholder {
  <${el}>${label}</${el}>
} @loading {
  <div>Loadingâ€¦</div>
} @error {
  <div>Failed to load</div>
}`;
}

