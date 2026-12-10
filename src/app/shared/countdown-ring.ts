import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { remainingFraction } from '../core/util/countdown';

/** Circumference of the ring (radius 40). */
export const RING_CIRCUMFERENCE = 2 * Math.PI * 40;

/**
 * Trigger visual for `on timer(...)`: a ring that empties as the timer runs down.
 * Lives in the placeholder, so it is part of the initial bundle.
 */
@Component({
  selector: 'app-countdown-ring',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ring" role="img" [attr.aria-label]="label()" [attr.data-fraction]="fraction()">
      <svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true">
        <circle class="track" cx="50" cy="50" r="40" />
        <circle
          class="progress"
          cx="50"
          cy="50"
          r="40"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset()"
        />
      </svg>
      <span class="seconds">{{ secondsLeft() }}s</span>
    </div>
  `,
  styles: `
    .ring {
      position: relative;
      display: inline-block;
      width: 64px;
      height: 64px;
    }
    svg {
      transform: rotate(-90deg);
    }
    circle {
      fill: none;
      stroke-width: 8;
    }
    .track {
      stroke: #e2e8f0;
    }
    .progress {
      stroke: #1d4ed8;
      stroke-linecap: round;
    }
    .seconds {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class CountdownRing {
  /** Total countdown time in milliseconds. */
  readonly durationMs = input(2000);

  protected readonly circumference = RING_CIRCUMFERENCE;
  private readonly elapsedMs = signal(0);

  /** Remaining fraction from 1 (start) to 0 (end). */
  readonly fraction = computed(() => remainingFraction(this.elapsedMs(), this.durationMs()));
  protected readonly dashOffset = computed(() => RING_CIRCUMFERENCE * (1 - this.fraction()));
  protected readonly secondsLeft = computed(() =>
    (Math.max(0, this.durationMs() - this.elapsedMs()) / 1000).toFixed(1),
  );
  protected readonly label = computed(() => `${this.secondsLeft()} seconds remaining`);

  constructor() {
    const startedAt = Date.now();
    const id = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      this.elapsedMs.set(elapsed);
      if (elapsed >= this.durationMs()) clearInterval(id);
    }, 100);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
}
