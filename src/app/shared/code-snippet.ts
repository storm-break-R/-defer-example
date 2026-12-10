import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-code-snippet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<pre class="code-snippet"><code>{{ code() }}</code></pre>`,
  styles: `
    .code-snippet {
      margin: 0;
      padding: 0.75rem 1rem;
      overflow-x: auto;
      border-radius: 6px;
      background: #1e1e2e;
      color: #e6e6f0;
      font-size: 0.85rem;
      line-height: 1.5;
    }
  `,
})
export class CodeSnippet {
  readonly code = input.required<string>();
}
