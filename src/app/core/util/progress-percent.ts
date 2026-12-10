/**
 * Download progress as 0-100, or `null` (indeterminate) when the total is
 * unknown, invalid, or the response is compressed.
 */
export function progressPercent(
  bytes: number,
  total: number | null,
  compressed: boolean,
): number | null {
  if (compressed || total === null || !Number.isFinite(total) || total <= 0) {
    return null;
  }
  const pct = (bytes / total) * 100;
  if (!Number.isFinite(pct)) {
    return null;
  }
  return Math.min(100, Math.max(0, pct));
}
