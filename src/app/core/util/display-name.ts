/** The part of the chunk manifest that `displayName` reads. */
export interface DisplayNameManifest {
  chunks: Record<string, { componentName?: string }>;
}

/** Component name plus file name when known, otherwise the raw file name. */
export function displayName(
  file: string,
  manifest: DisplayNameManifest | null,
): { primary: string; secondary: string | null } {
  const entry =
    manifest && Object.prototype.hasOwnProperty.call(manifest.chunks, file)
      ? manifest.chunks[file]
      : undefined;
  if (entry?.componentName) {
    return { primary: entry.componentName, secondary: file };
  }
  return { primary: file, secondary: null };
}
