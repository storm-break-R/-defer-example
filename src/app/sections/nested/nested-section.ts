import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { NestedDifferentOuterCard } from '../../heavy/nested-different-outer.card';
import { NestedSameOuterCard } from '../../heavy/nested-same-outer.card';
import { Callout } from '../../shared/callout';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';
import { NestedWaterfall } from './nested-waterfall';

const SAME_CODE = `<!-- outer -->
@defer (on immediate) {
  <app-nested-same-outer-card />
}

<!-- inside the outer card's template -->
@defer (on immediate) {
  <app-nested-same-inner-card />
}`;

const DIFFERENT_CODE = `<!-- outer -->
@defer (on viewport) {
  <app-nested-different-outer-card />
} @placeholder {
  <div>Scroll me into view</div>
}

<!-- inside the outer card's template -->
@defer (on interaction) {
  <app-nested-different-inner-card />
} @placeholder {
  <button>Click to load the inner chart</button>
}`;

/**
 * Nested defer section. The cards are imported here only so the `@defer` blocks can
 * reference them; the compiler moves them into separate chunks.
 */
@Component({
  selector: 'app-nested-section',
  imports: [
    DemoSection,
    DemoLive,
    Callout,
    DeferStateDirective,
    NestedWaterfall,
    NestedSameOuterCard,
    NestedDifferentOuterCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="nested-section" data-testid="nested-section">
      <app-demo-section
        demoId="nested-same"
        title="Nested @defer: same trigger"
        [code]="sameCode"
        notice="The outer chunk downloads first. Only after it renders does the inner block exist, so the inner chunk starts later. The two bars in the waterfall form a staircase."
      >
        <p explanation>
          Both the outer and the inner block use <code>on immediate</code>. The inner block lives in the outer
          component, so Angular can only start it once the outer chunk has arrived. Both cards use the markdown
          library, which sits in a shared chunk.
        </p>
        <ng-template appDemoLive>
          @defer (on immediate) {
            <span deferState="complete" deferDemo="nested-same"></span>
            <app-nested-same-outer-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="nested-same" data-testid="nested-same-placeholder">Outer placeholder</div>
          } @loading {
            <div deferState="loading" deferDemo="nested-same">Outer loading…</div>
          } @error {
            <div deferState="error" deferDemo="nested-same">Outer failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <app-demo-section
        demoId="nested-different"
        title="Nested @defer: different triggers"
        [code]="differentCode"
        notice="The outer chunk loads when the placeholder scrolls into view. The inner chunk waits for your click, so the two downloads are separate and nothing cascades."
      >
        <p explanation>
          The outer block uses <code>on viewport</code> and the inner block uses <code>on interaction</code>. Each
          chunk is requested for its own reason. Both cards share the Chart.js library chunk.
        </p>
        <ng-template appDemoLive>
          @defer (on viewport) {
            <span deferState="complete" deferDemo="nested-different"></span>
            <app-nested-different-outer-card />
          } @placeholder {
            <div deferState="placeholder" deferDemo="nested-different" data-testid="nested-different-placeholder">
              Scroll me into view
            </div>
          } @loading {
            <div deferState="loading" deferDemo="nested-different">Outer loading…</div>
          } @error {
            <div deferState="error" deferDemo="nested-different">Outer failed to load</div>
          }
        </ng-template>
      </app-demo-section>

      <section class="comparison" aria-label="Request waterfalls" data-testid="nested-comparison">
        <h3>Request waterfall</h3>
        <div class="columns">
          <app-nested-waterfall demoId="nested-same" heading="Same trigger: cascading downloads" />
          <app-nested-waterfall demoId="nested-different" heading="Different triggers: separated downloads" />
        </div>
      </section>

      <app-callout heading="Best practice" data-testid="nested-best-practice">
        Use different triggers for nested blocks. When the outer and inner block share a trigger, the inner
        chunk waits for the outer chunk and the requests cascade. Different triggers let each chunk load
        independently.
      </app-callout>
    </div>
  `,
  styles: `
    .columns {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: 1rem;
    }
    .comparison {
      margin-bottom: 1.5rem;
    }
  `,
})
export class NestedSection {
  protected readonly sameCode = SAME_CODE;
  protected readonly differentCode = DIFFERENT_CODE;
}
