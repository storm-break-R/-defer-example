import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-callout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="callout" role="note">
      <strong class="callout-title">{{ heading() }}</strong>
      <div class="callout-body"><ng-content /></div>
    </aside>
  `,
  styles: `
    .callout {
      padding: 0.75rem 1rem;
      border-left: 4px solid #3b82f6;
      border-radius: 4px;
      background: #eff6ff;
      color: #1e293b;
    }
    .callout-title {
      display: block;
      margin-bottom: 0.25rem;
    }
  `,
})
export class Callout {
  readonly heading = input('What to notice');
}
