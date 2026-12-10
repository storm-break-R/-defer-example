import { Directive, OnInit, inject, input } from '@angular/core';
import { DeferBlockState, DeferStateService } from './defer-state.service';

/** Reports which @defer block (placeholder, loading, complete, error) is rendered. */
@Directive({ selector: '[deferState]' })
export class DeferStateDirective implements OnInit {
  readonly deferState = input.required<DeferBlockState>();
  readonly deferDemo = input.required<string>();

  private readonly service = inject(DeferStateService);

  ngOnInit(): void {
    this.service.report(this.deferDemo(), this.deferState(), performance.now());
  }
}
