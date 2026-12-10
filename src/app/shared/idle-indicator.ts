import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';

/**
 * Trigger visual for `on idle`: shows "Busy" while the page waits and switches to "Idle"
 * when the browser reports idle time. Lives in the placeholder (initial bundle).
 */
@Component({
  selector: 'app-idle-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="idle-indicator" [class.idle]="idle()" role="status" [attr.data-state]="idle() ? 'idle' : 'busy'">
      <span class="dot"></span>
      {{ idle() ? 'Idle' : 'Busy' }}
    </span>
  `,
  styles: `
    .idle-indicator {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    .dot {
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 50%;
      background: #f59e0b;
      animation: busy-pulse 0.6s ease-in-out infinite alternate;
      transition: background-color 0.3s ease;
    }
    .idle .dot {
      background: #16a34a;
      animation: none;
    }
    @keyframes busy-pulse {
      from {
        transform: scale(0.7);
      }
      to {
        transform: scale(1.2);
      }
    }
  `,
})
export class IdleIndicator implements OnInit {
  /** Optional idle timeout in milliseconds, matching `on idle(n)`. */
  readonly timeoutMs = input<number | undefined>(undefined);
  protected readonly idle = signal(false);

  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    const markIdle = () => this.idle.set(true);
    const ric = (globalThis as { requestIdleCallback?: typeof requestIdleCallback }).requestIdleCallback;
    if (typeof ric === 'function') {
      const handle = ric(markIdle, { timeout: this.timeoutMs() });
      this.destroyRef.onDestroy(() => globalThis.cancelIdleCallback?.(handle));
    } else {
      const id = setTimeout(markIdle, 0);
      this.destroyRef.onDestroy(() => clearTimeout(id));
    }
  }
}
