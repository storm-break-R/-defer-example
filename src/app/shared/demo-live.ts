import { Directive, TemplateRef, inject } from '@angular/core';

/**
 * Marks the live demo template so DemoSection can destroy and re-create it on reset.
 * Usage: `<ng-template appDemoLive> @defer (...) { ... } </ng-template>`
 */
@Directive({ selector: 'ng-template[appDemoLive]' })
export class DemoLive {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
