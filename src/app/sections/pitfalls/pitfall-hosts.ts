import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { DeferStateDirective } from '../../core/defer-state.directive';
import { PitBarrelCard, PitBarrelOtherCard } from '../../heavy/barrel';
import { LegacyModule } from '../../heavy/legacy/legacy.module';
import { PitDirectCard } from '../../heavy/pit-direct.card';
import { PitOutsideCard } from '../../heavy/pit-outside.card';
import { PitViewChildCard } from '../../heavy/pit-viewchild.card';
import { DemoLive } from '../../shared/demo-live';
import { DemoSection } from '../../shared/demo-section';
import { PitStatus } from './pit-status';

/*
 * The host components for pit-barrel, pit-ngmodule, pit-outside and pit-viewchild are
 * intentionally bundled eagerly: that is the pitfall being shown.
 */

const BARREL_CODE = `import { PitBarrelCard, PitBarrelOtherCard } from './barrel';

@defer (on interaction) {
  <app-pit-barrel-card />
} @placeholder { <button>Load</button> }

<!-- PitBarrelOtherCard comes from the same import and is used eagerly -->
<app-pit-barrel-other-card />`;

const DIRECT_CODE = `import { PitDirectCard } from './pit-direct.card';

@defer (on interaction) {
  <app-pit-direct-card />
} @placeholder { <button>Load</button> }`;

const NGMODULE_CODE = `@Component({ imports: [LegacyModule] })

@defer (on interaction) {
  <app-legacy-card />   <!-- declared in an NgModule -->
} @placeholder { <button>Load</button> }`;

const OUTSIDE_CODE = `@defer (on interaction) {
  <app-pit-outside-card />
} @placeholder { <button>Load</button> }

@if (false) {
  <app-pit-outside-card />   <!-- never shown, still a reference -->
}`;

const VIEWCHILD_CODE = `card = viewChild(PitViewChildCard);

@defer (on interaction) {
  <app-pit-viewchild-card />
} @placeholder { <button>Load</button> }`;

@Component({
  selector: 'app-pit-barrel',
  imports: [DemoSection, DemoLive, DeferStateDirective, PitStatus, PitBarrelCard, PitBarrelOtherCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-demo-section
      demoId="pit-barrel"
      title="Pitfall: barrel file"
      [code]="code"
      notice="The Stats Panel shows no new chunk after you click. The card was already in the initial bundle."
    >
      <p explanation>The card is imported through a barrel file (<code>index.ts</code>).</p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="pit-barrel"></span>
          <app-pit-barrel-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="pit-barrel" data-testid="pit-barrel-placeholder">
            Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="pit-barrel">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="pit-barrel">Failed to load</div>
        }
        <app-pit-barrel-other-card />
        <app-pit-status demoId="pit-barrel" [cause]="cause" />
      </ng-template>
    </app-demo-section>
  `,
})
export class PitBarrelHost {
  protected readonly code = BARREL_CODE;
  protected readonly cause =
    'The barrel file also exports a second card that this component uses right away. Because both cards come from the same import, the compiler keeps the whole import in the main bundle, so the deferred card is not split out.';
}

@Component({
  selector: 'app-pit-direct',
  imports: [DemoSection, DemoLive, DeferStateDirective, PitStatus, PitDirectCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-demo-section
      demoId="pit-direct"
      title="Comparison: direct import"
      [code]="code"
      notice="After you click, a separate chunk appears in the Stats Panel. This is how it should work."
    >
      <p explanation>The same kind of card, imported directly from its own file. It is only used inside the block.</p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="pit-direct"></span>
          <app-pit-direct-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="pit-direct" data-testid="pit-direct-placeholder">
            Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="pit-direct">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="pit-direct">Failed to load</div>
        }
        <app-pit-status demoId="pit-direct" [cause]="cause" />
      </ng-template>
    </app-demo-section>
  `,
})
export class PitDirectHost {
  protected readonly code = DIRECT_CODE;
  protected readonly cause =
    'Nothing else in the main bundle uses this card, so the compiler moves it and its library into a separate chunk that loads on demand.';
}

@Component({
  selector: 'app-pit-ngmodule',
  imports: [DemoSection, DemoLive, DeferStateDirective, PitStatus, LegacyModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-demo-section
      demoId="pit-ngmodule"
      title="Pitfall: NgModule dependency"
      [code]="code"
      notice="No new chunk appears after the click. The module and its card are part of the initial bundle."
    >
      <p explanation>The card is declared in an NgModule and is not standalone.</p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="pit-ngmodule"></span>
          <app-legacy-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="pit-ngmodule" data-testid="pit-ngmodule-placeholder">
            Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="pit-ngmodule">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="pit-ngmodule">Failed to load</div>
        }
        <app-pit-status demoId="pit-ngmodule" [cause]="cause" />
      </ng-template>
    </app-demo-section>
  `,
})
export class PitNgModuleHost {
  protected readonly code = NGMODULE_CODE;
  protected readonly cause =
    'The card belongs to an NgModule, and a module must be imported by the host component. Imports of the host are always eager, and only standalone components can be deferred.';
}

@Component({
  selector: 'app-pit-outside',
  imports: [DemoSection, DemoLive, DeferStateDirective, PitStatus, PitOutsideCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-demo-section
      demoId="pit-outside"
      title="Pitfall: also used outside the block"
      [code]="code"
      notice="No new chunk appears after the click. One extra reference outside @defer is enough."
    >
      <p explanation>The same card also appears in a hidden <code>&#64;if (false)</code> block in this template.</p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="pit-outside"></span>
          <app-pit-outside-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="pit-outside" data-testid="pit-outside-placeholder">
            Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="pit-outside">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="pit-outside">Failed to load</div>
        }
        @if (false) {
          <app-pit-outside-card />
        }
        <app-pit-status demoId="pit-outside" [cause]="cause" />
      </ng-template>
    </app-demo-section>
  `,
})
export class PitOutsideHost {
  protected readonly code = OUTSIDE_CODE;
  protected readonly cause =
    'The compiler only defers a component when the @defer block is its sole user. The hidden copy never shows, but it still counts as a use, so the card stays in the main bundle.';
}

@Component({
  selector: 'app-pit-viewchild',
  imports: [DemoSection, DemoLive, DeferStateDirective, PitStatus, PitViewChildCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-demo-section
      demoId="pit-viewchild"
      title="Pitfall: viewChild() query"
      [code]="code"
      notice="No new chunk appears after the click. The query keeps the class in the initial bundle."
    >
      <p explanation>The host also asks for the card with <code>viewChild(PitViewChildCard)</code>.</p>
      <ng-template appDemoLive>
        @defer (on interaction) {
          <span deferState="complete" deferDemo="pit-viewchild"></span>
          <app-pit-viewchild-card />
        } @placeholder {
          <button type="button" deferState="placeholder" deferDemo="pit-viewchild" data-testid="pit-viewchild-placeholder">
            Click to load
          </button>
        } @loading {
          <div deferState="loading" deferDemo="pit-viewchild">Loading…</div>
        } @error {
          <div deferState="error" deferDemo="pit-viewchild">Failed to load</div>
        }
        <app-pit-status demoId="pit-viewchild" [cause]="cause" />
      </ng-template>
    </app-demo-section>
  `,
})
export class PitViewChildHost {
  /** Referencing the class as a value makes it an eager dependency. */
  readonly card = viewChild(PitViewChildCard);
  protected readonly code = VIEWCHILD_CODE;
  protected readonly cause =
    'viewChild(PitViewChildCard) uses the class in TypeScript code, which runs when the page loads. The class has to be in the main bundle, so the block cannot split it out.';
}