import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideIdleServiceWith } from '@angular/core';
import { ChunkManifestService } from './core/manifest/chunk-manifest.service';
import { ChunkStatsService } from './core/chunk-stats.service';
import { CustomIdleService } from './core/custom-idle.service';
import { SwBridgeService } from './core/sw/sw-bridge.service';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideIdleServiceWith(CustomIdleService),
    provideAppInitializer(() => {
      inject(ChunkStatsService).start();
      // Not awaited: the page must render even when the worker or manifest is slow or missing.
      void inject(SwBridgeService).start();
      void inject(ChunkManifestService).load();
    }),
  ],
};
