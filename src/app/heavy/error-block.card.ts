/**
 * @defer-demo section=basics demo=error-block trigger=on interaction; @error
 */
import { afterNextRender, ChangeDetectionStrategy, Component, OnDestroy } from '@angular/core';
import { AdapterHandle, renderConfetti } from './adapters/confetti.adapter';

/** Heavy component (canvas-confetti) for the @error demo. Mark its chunk as broken to see @error. */
@Component({
  selector: 'app-error-block-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>The chunk loaded. Confetti!</p>`,
})
export class ErrorBlockCard implements OnDestroy {
  private handle: AdapterHandle | undefined;
  constructor() {
    afterNextRender(() => {
      this.handle = renderConfetti();
    });
  }
  ngOnDestroy(): void {
    this.handle?.destroy();
  }
}
