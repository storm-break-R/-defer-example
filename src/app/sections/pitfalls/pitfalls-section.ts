import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PitBarrelHost, PitDirectHost, PitNgModuleHost, PitOutsideHost, PitViewChildHost } from './pitfall-hosts';

/** Pitfalls section: four cases where `@defer` does not split code, plus a direct-import comparison. */
@Component({
  selector: 'app-pitfalls-section',
  imports: [PitBarrelHost, PitDirectHost, PitNgModuleHost, PitOutsideHost, PitViewChildHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pitfalls-section" data-testid="pitfalls-section">
      <app-pit-barrel />
      <app-pit-direct />
      <app-pit-ngmodule />
      <app-pit-outside />
      <app-pit-viewchild />
    </div>
  `,
})
export class PitfallsSection {}