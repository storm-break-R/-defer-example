import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY_STATS_STATE } from '../core/chunk-stats.reducer';
import { ChunkStatsService } from '../core/chunk-stats.service';
import { ChunkManifestService } from '../core/manifest/chunk-manifest.service';
import { SwBridgeService } from '../core/sw/sw-bridge.service';
import { ControlsBar, DELAY_STORAGE_KEY, PAGE_RELOAD } from './controls-bar';
import { resetControls } from './controls-reset';

const MANIFEST = {
  initial: ['main.js'],
  chunks: {
    'chunk-A.js': { kind: 'component', componentName: 'ChartCard' },
    'chunk-B.js': { kind: 'component', componentName: 'GsapCard' },
    'chunk-L.js': { kind: 'shared-library', library: 'chart.js' },
  },
};

describe('ControlsBar', () => {
  let setConfig: ReturnType<typeof vi.fn>;
  let reset: ReturnType<typeof vi.fn>;
  let reload: ReturnType<typeof vi.fn>;
  let clearBroken: ReturnType<typeof vi.fn>;

  async function render(manifest: unknown) {
    setConfig = vi.fn();
    reset = vi.fn();
    reload = vi.fn();
    clearBroken = vi.fn(() => Promise.resolve());
    await TestBed.configureTestingModule({
      imports: [ControlsBar],
      providers: [
        { provide: SwBridgeService, useValue: { setConfig, clearBroken, supported: signal(true) } },
        { provide: ChunkStatsService, useValue: { reset, state: signal(EMPTY_STATS_STATE) } },
        { provide: ChunkManifestService, useValue: { manifest: signal(manifest) } },
        { provide: PAGE_RELOAD, useValue: reload },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ControlsBar);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => localStorage.removeItem(DELAY_STORAGE_KEY));

  it('has a 0-5 s slider with step 0.25 and shows the value', async () => {
    const { fixture, el } = await render(MANIFEST);
    const slider = el.querySelector('[data-testid="delay-slider"]') as HTMLInputElement;
    expect([slider.min, slider.max, slider.step]).toEqual(['0', '5', '0.25']);
    slider.value = '1.25';
    slider.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="delay-value"]')!.textContent).toContain('1.25');
  });

  it('sends config and persists the delay in ms', async () => {
    const { fixture, el } = await render(MANIFEST);
    const slider = el.querySelector('[data-testid="delay-slider"]') as HTMLInputElement;
    slider.value = '2.5';
    slider.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(setConfig).toHaveBeenLastCalledWith({ delayMs: 2500, broken: [] });
    expect(localStorage.getItem(DELAY_STORAGE_KEY)).toBe('2500');
  });

  it('renders one toggle per component chunk and sends the broken set', async () => {
    const { fixture, el } = await render(MANIFEST);
    const toggles = el.querySelectorAll<HTMLInputElement>('[data-testid="break-toggle"]');
    expect(toggles.length).toBe(2);
    toggles[0].click();
    await fixture.whenStable();
    expect(setConfig).toHaveBeenLastCalledWith({ delayMs: 0, broken: ['chunk-A.js'] });
    expect(el.querySelector('[data-testid="broken-list"]')!.textContent).toContain('ChartCard');
  });

  it('shows the hint and no toggles without a manifest', async () => {
    const { el } = await render(null);
    expect(el.querySelectorAll('[data-testid="break-toggle"]').length).toBe(0);
    expect(el.querySelector('[data-testid="break-hint"]')!.textContent).toContain('npm run demo');
  });

  it('reset clears stats and broken chunks, keeps delay, then reloads', async () => {
    const { fixture, el } = await render(MANIFEST);
    const slider = el.querySelector('[data-testid="delay-slider"]') as HTMLInputElement;
    slider.value = '3';
    slider.dispatchEvent(new Event('input'));
    (el.querySelector('[data-testid="break-toggle"]') as HTMLInputElement).click();
    await fixture.whenStable();
    (el.querySelector('[data-testid="reset-button"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(setConfig).toHaveBeenLastCalledWith({ delayMs: 3000, broken: [] });
    expect(localStorage.getItem(DELAY_STORAGE_KEY)).toBe('3000');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reset reloads only after the Service Worker acknowledges the clear', async () => {
    const { fixture, el } = await render(MANIFEST);
    let ack!: () => void;
    clearBroken.mockImplementation(() => new Promise<void>((r) => (ack = r)));
    (el.querySelector('[data-testid="reset-button"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(clearBroken).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    ack();
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });
});

describe('resetControls', () => {
  it('keeps the delay and clears broken and stats', () => {
    const out = resetControls({ delayMs: 1500, broken: ['a.js'], stats: EMPTY_STATS_STATE });
    expect(out).toEqual({ delayMs: 1500, broken: [], stats: EMPTY_STATS_STATE });
  });
});
