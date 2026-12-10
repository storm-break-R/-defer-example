import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DeferBlockState, DeferStateService } from '../core/defer-state.service';

export const LIFECYCLE_STEPS: readonly { state: DeferBlockState; label: string }[] = [
  { state: 'placeholder', label: 'Placeholder' },
  { state: 'loading', label: 'Loading' },
  { state: 'complete', label: 'Complete' },
  { state: 'error', label: 'Error' },
];

/** Shows the four @defer states and highlights the one reported for `demoId`. */
@Component({
  selector: 'app-lifecycle-stepper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="stepper" aria-label="@defer block state">
      @for (step of steps; track step.state) {
        <li
          class="step"
          [class.active]="current() === step.state"
          [class.error]="step.state === 'error'"
          [attr.data-state]="step.state"
          [attr.aria-current]="current() === step.state ? 'step' : null"
        >
          {{ step.label }}
        </li>
      }
    </ol>
    <span class="sr-only" role="status" data-testid="stepper-status">{{ statusText() }}</span>
  `,
  styles: `
    .stepper {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .step {
      padding: 0.25rem 0.75rem;
      border: 1px solid #94a3b8;
      border-radius: 999px;
      color: #475569;
      background: transparent;
      transition:
        background-color 0.3s ease,
        color 0.3s ease,
        transform 0.3s ease;
    }
    .step.active {
      background: #1d4ed8;
      border-color: #1d4ed8;
      color: #fff;
      transform: scale(1.08);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .step.error.active {
      background: #b91c1c;
      border-color: #b91c1c;
    }
  `,
})
export class LifecycleStepper {
  private readonly state = inject(DeferStateService);
  readonly demoId = input.required<string>();
  protected readonly steps = LIFECYCLE_STEPS;
  protected readonly current = computed(() => this.state.current(this.demoId()));
  protected readonly statusText = computed(() => {
    const step = this.steps.find((s) => s.state === this.current());
    return step ? `Current state: ${step.label}` : '';
  });
}
