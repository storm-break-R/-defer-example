import confetti from 'canvas-confetti';
import { prefersReducedMotion } from './motion';

/** Result of a render call. `ok` is false when the library failed and static content stays visible. */
export interface AdapterHandle {
  ok: boolean;
  destroy(): void;
}

/** Fires a single confetti burst. Never throws. */
export function renderConfetti(): AdapterHandle {
  if (prefersReducedMotion()) {
    return { ok: true, destroy: () => undefined };
  }
  try {
    void confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    return { ok: true, destroy: () => confetti.reset() };
  } catch {
    return { ok: false, destroy: () => undefined };
  }
}
