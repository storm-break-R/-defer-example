/** Joins a base href and a file name with exactly one slash. */
export function resolveAsset(baseHref: string, file: string): string {
  const cleanFile = file.replace(/^\/+/, '');
  if (baseHref === '') {
    return cleanFile;
  }
  return `${baseHref.replace(/\/+$/, '')}/${cleanFile}`;
}
