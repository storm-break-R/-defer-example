/** Formats a byte count: "340 B", "1.2 KB", "2.45 MB". */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) {
    n = 0;
  }
  if (n < 1024) {
    return `${Math.round(n)} B`;
  }
  if (n < 1024 * 1024) {
    return `${(n / 1024).toFixed(1)} KB`;
  }
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
