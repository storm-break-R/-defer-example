import { Component, computed, inject } from '@angular/core';
import { SwBridgeService } from '../core/sw/sw-bridge.service';

/**
 * First-visit banner (page not yet controlled by the Service Worker) and the
 * unsupported-browser notice (no Service Worker support or registration failed).
 */
@Component({
  selector: 'app-sw-notices',
  template: `
    @if (!sw.supported()) {
      <div class="notice" role="alert" data-testid="sw-unsupported-notice">
        <strong>Service workers are unavailable.</strong>
        Live download progress, the delay slider and failure simulation do not work. The
        <code>&#64;defer</code> demos still load normally.
        @if (sw.registrationFailed()) {
          <span data-testid="sw-registration-error">
            Registration failed{{ sw.registrationError() ? ': ' + sw.registrationError() : '.' }}
          </span>
        }
      </div>
    } @else if (needsReload()) {
      <div class="banner" role="status" data-testid="sw-reload-banner">
        First visit: reload the page once so the Service Worker can take control and measure chunk
        downloads.
      </div>
    }
  `,
  styles: `
    .banner,
    .notice {
      margin: 0 0 12px;
      padding: 10px 14px;
      border-radius: 6px;
      font-size: 14px;
    }
    .banner {
      background: #e8f1ff;
      border: 1px solid #9bbcf0;
    }
    .notice {
      background: #fff4e0;
      border: 1px solid #e6b45c;
    }
  `,
})
export class SwNotices {
  protected readonly sw = inject(SwBridgeService);
  protected readonly needsReload = computed(() => this.sw.supported() && !this.sw.controlled());
}
