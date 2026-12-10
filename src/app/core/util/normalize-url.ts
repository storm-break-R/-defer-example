/**
 * Deduplication key for a file: its path relative to the base, without query
 * or hash. Example: ("http://h/app/chunk-A.js?x=1", "http://h/app/") -> "chunk-A.js".
 */
export function normalizeUrl(url: string, base: string): string {
  let path: string;
  let basePath: string;
  try {
    const baseUrl = new URL(base);
    basePath = baseUrl.pathname.replace(/[^/]*$/, ''); // treat base as a directory
    path = new URL(url, baseUrl).pathname;
  } catch {
    path = url.split(/[?#]/)[0];
    basePath = '/';
  }
  if (basePath !== '' && path.startsWith(basePath)) {
    return path.slice(basePath.length);
  }
  return path.replace(/^\/+/, '');
}
