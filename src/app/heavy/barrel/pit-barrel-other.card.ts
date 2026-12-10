/* @defer-demo section=pitfalls demo=pit-barrel-other trigger=none (rendered eagerly) */
import { ChangeDetectionStrategy, Component } from '@angular/core';

/** A second export of the barrel. The host uses it eagerly, which keeps the whole barrel import eager. */
@Component({
  selector: 'app-pit-barrel-other-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="other" data-testid="pit-barrel-other">Another card from the same barrel (always rendered).</p>`,
})
export class PitBarrelOtherCard {}