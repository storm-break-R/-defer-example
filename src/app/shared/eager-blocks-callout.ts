import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Callout } from './callout';

/** Standing note: @placeholder, @loading and @error content is part of the initial bundle. */
@Component({
  selector: 'app-eager-blocks-callout',
  imports: [Callout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-callout heading="Eagerly loaded blocks">
      The content of <code>&#64;placeholder</code>, <code>&#64;loading</code> and
      <code>&#64;error</code> is loaded eagerly. It ships in the initial bundle, so keep it light.
    </app-callout>
  `,
})
export class EagerBlocksCallout {}
