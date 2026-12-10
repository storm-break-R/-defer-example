import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SwBridgeService } from '../core/sw/sw-bridge.service';
import { SwNotices } from './sw-notices';

describe('SwNotices', () => {
  async function render(state: {
    supported: boolean;
    controlled: boolean;
    failed?: boolean;
    error?: string | null;
  }) {
    await TestBed.configureTestingModule({
      imports: [SwNotices],
      providers: [
        {
          provide: SwBridgeService,
          useValue: {
            supported: signal(state.supported),
            controlled: signal(state.controlled),
            registrationFailed: signal(state.failed ?? false),
            registrationError: signal(state.error ?? null),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(SwNotices);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('asks for one reload when supported but not controlled', async () => {
    const el = await render({ supported: true, controlled: false });
    expect(el.querySelector('[data-testid="sw-reload-banner"]')!.textContent).toContain('reload');
    expect(el.querySelector('[data-testid="sw-unsupported-notice"]')).toBeNull();
  });

  it('shows nothing when the page is controlled', async () => {
    const el = await render({ supported: true, controlled: true });
    expect(el.querySelector('[data-testid="sw-reload-banner"]')).toBeNull();
    expect(el.querySelector('[data-testid="sw-unsupported-notice"]')).toBeNull();
  });

  it('shows the unsupported notice with the registration error', async () => {
    const el = await render({
      supported: false,
      controlled: false,
      failed: true,
      error: 'script load failed',
    });
    const notice = el.querySelector('[data-testid="sw-unsupported-notice"]')!;
    expect(notice.textContent).toContain('progress');
    expect(notice.textContent).toContain('delay');
    expect(notice.textContent).toContain('failure simulation');
    expect(notice.textContent).toContain('script load failed');
    expect(el.querySelector('[data-testid="sw-reload-banner"]')).toBeNull();
  });
});
