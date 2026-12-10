import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import type { ChunkManifest } from '../chunk-stats.reducer';
import { ChunkStatsService } from '../chunk-stats.service';
import { resolveAsset } from '../util/resolve-asset';

/** Loads chunk-manifest.json (written by the build) and gives it to ChunkStatsService. */
@Injectable({ providedIn: 'root' })
export class ChunkManifestService {
  private readonly stats = inject(ChunkStatsService);
  private readonly baseURI = inject(DOCUMENT).baseURI ?? '';

  private readonly _manifest = signal<ChunkManifest | null>(null);
  readonly manifest = this._manifest.asReadonly();

  /** Fetches the manifest. A missing or invalid file yields null. */
  async load(): Promise<ChunkManifest | null> {
    let manifest: ChunkManifest | null = null;
    try {
      const res = await fetch(resolveAsset(this.baseURI, 'chunk-manifest.json'), { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as ChunkManifest;
        if (json && Array.isArray(json.initial) && json.chunks && typeof json.chunks === 'object') {
          manifest = json;
        }
      }
    } catch {
      manifest = null;
    }
    this._manifest.set(manifest);
    this.stats.setManifest(manifest);
    return manifest;
  }
}
