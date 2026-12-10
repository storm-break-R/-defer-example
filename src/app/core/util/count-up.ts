/** Linear interpolation from `from` to `to` with progress `p` clamped to 0..1. */
export function countUp(from: number, to: number, p: number): number {
  if (p <= 0) return from;
  if (p >= 1) return to;
  const v = from + (to - from) * p;
  return Math.min(Math.max(v, Math.min(from, to)), Math.max(from, to));
}
