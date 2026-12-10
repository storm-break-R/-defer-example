/** Fraction of a countdown still remaining, clamped to 0..1. */
export function remainingFraction(elapsedMs: number, durationMs: number): number {
  if (!(durationMs > 0)) return 0;
  const elapsed = Math.max(0, elapsedMs);
  if (elapsed >= durationMs) return 0;
  return Math.min(1, Math.max(0, 1 - elapsed / durationMs));
}
