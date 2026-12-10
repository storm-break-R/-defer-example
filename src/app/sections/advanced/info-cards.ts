import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Callout } from '../../shared/callout';

/** Information cards for the Advanced section: layout shift, SSR/SSG, HMR, NgModule compatibility and testing. */
@Component({
  selector: 'app-info-cards',
  imports: [Callout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="info-cards" data-testid="info-cards">
      <app-callout heading="Layout shift">
        <p data-testid="info-layout-shift">
          Do not defer content that is visible when the page loads. The
          <code>&#64;placeholder</code> is shown first and is replaced once the chunk arrives. If
          the two differ in size, the page content jumps (layout shift) and hurts Core Web Vitals.
          Defer content below the fold, or give the placeholder the same dimensions as the final
          content.
        </p>
      </app-callout>
      <app-callout heading="SSR and SSG">
        <p data-testid="info-ssr">
          On the server, a <code>&#64;defer</code> block renders its <code>&#64;placeholder</code>.
          Triggers such as <code>on viewport</code> and <code>on interaction</code> do not run
          there, and the deferred content loads in the browser after hydration.
        </p>
      </app-callout>
      <app-callout heading="Hot module replacement (HMR)">
        <p data-testid="info-hmr">
          With HMR enabled, the dev server loads all defer chunks eagerly, which hides the behavior
          this app demonstrates. Run the app with <code>ng serve --no-hmr</code>. The
          <code>npm start</code> script already does this.
        </p>
      </app-callout>
      <app-callout heading="NgModule compatibility">
        <p data-testid="info-ngmodule">
          <code>&#64;defer</code> works with NgModule-based code, but only standalone components,
          directives and pipes can be deferred. A non-standalone dependency that is imported through
          an NgModule stays in the main bundle, so wrap it in a standalone component first. See the
          <code>pit-ngmodule</code> demo in the Pitfalls section.
        </p>
      </app-callout>
      <app-callout heading="Testing with DeferBlockBehavior.Manual">
        <div data-testid="info-testing">
          <p>
            By default, TestBed plays <code>&#64;defer</code> blocks through on their own. Set
            <code>deferBlockBehavior: DeferBlockBehavior.Manual</code> to hold each block in its
            <code>&#64;placeholder</code> and move it yourself with
            <code>fixture.getDeferBlocks()</code> and <code>DeferBlockFixture.render()</code>.
          </p>
          <pre data-testid="info-testing-excerpt"><code>{{ excerpt }}</code></pre>
          <p>
            <code>render()</code> only moves forward (placeholder, loading, complete). Asking for an
            earlier state, such as <code>Placeholder</code> after <code>Complete</code>, has no
            effect. <code>Error</code> is final, so a later <code>render(Complete)</code> is
            ignored. Full examples, including <code>minimum</code> and <code>after</code> timing
            with fake timers, are in
            <code data-testid="info-testing-spec">{{ specPath }}</code>.
          </p>
        </div>
      </app-callout>
    </div>
  `,
  styles: `
    .info-cards {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 2rem;
    }
    p {
      margin: 0 0 0.5rem;
    }
    p:last-child {
      margin-bottom: 0;
    }
    pre {
      margin: 0 0 0.5rem;
      padding: 0.75rem;
      overflow-x: auto;
      border-radius: 4px;
      background: #0f172a;
      color: #e2e8f0;
      font-size: 0.85rem;
    }
  `,
})
export class InfoCards {
  /** Spec from task 10.2 that exercises DeferBlockBehavior.Manual. */
  protected readonly specPath = 'src/app/sections/basics/defer-block-behavior-manual.spec.ts';

  protected readonly excerpt = `TestBed.configureTestingModule({
  deferBlockBehavior: DeferBlockBehavior.Manual,
});

const fixture = TestBed.createComponent(Host);
fixture.detectChanges();
const [block] = await fixture.getDeferBlocks();

await block.render(DeferBlockState.Loading);
await block.render(DeferBlockState.Complete);`;
}
