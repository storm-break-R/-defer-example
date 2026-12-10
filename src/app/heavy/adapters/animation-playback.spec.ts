import { TestBed } from '@angular/core/testing';
import { gsap } from 'gsap';
import { renderChart } from './chart.adapter';
import { renderConfetti } from './confetti.adapter';
import { renderGsap } from './gsap.adapter';
import { renderLottie } from './lottie.adapter';
import { renderMarkdown } from './markdown.adapter';
import { TrigImmediateCard } from '../trig-immediate.card';
import { TrigTimerCard } from '../trig-timer.card';

/** Requirement 15.1: a rendered Heavy_Component plays an animation with its bundled library. */
describe('heavy adapters play their library animation', () => {
  it('chart: creates an animated chart canvas with an accessible label', () => {
    const host = document.createElement('div');
    const handle = renderChart(host);
    expect(handle.ok).toBe(true);
    const canvas = host.querySelector('canvas');
    expect(canvas?.getAttribute('role')).toBe('img');
    expect(canvas?.getAttribute('aria-label')).toBeTruthy();
    handle.destroy();
  });

  it('gsap: starts a timeline on the targets', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const before = gsap.globalTimeline.getChildren().length;
    const handle = renderGsap([el]);
    expect(handle.ok).toBe(true);
    expect(gsap.globalTimeline.getChildren().length).toBeGreaterThan(before);
    handle.destroy();
    el.remove();
  });

  it('lottie: loads an SVG animation into the host', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const handle = renderLottie(host);
    expect(handle.ok).toBe(true);
    expect(host.querySelector('svg')).toBeTruthy();
    handle.destroy();
    host.remove();
  });

  it('confetti: fires a burst without failing', () => {
    const handle = renderConfetti();
    expect(handle.ok).toBe(true);
    handle.destroy();
  });

  it('markdown: renders the source and escapes raw HTML', () => {
    const host = document.createElement('div');
    const handle = renderMarkdown(host, '# Title\n\n<b>raw</b>');
    expect(handle.ok).toBe(true);
    expect(host.querySelector('h1')?.textContent).toBe('Title');
    expect(host.querySelector('b')).toBeNull();
    handle.destroy();
  });
});

describe('heavy cards render through their adapter', () => {
  it('trig-timer card draws a chart when rendered', async () => {
    await TestBed.configureTestingModule({ imports: [TrigTimerCard] }).compileComponents();
    const fixture = TestBed.createComponent(TrigTimerCard);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.out canvas')).toBeTruthy();
  });

  it('trig-immediate card renders markdown when rendered', async () => {
    await TestBed.configureTestingModule({ imports: [TrigImmediateCard] }).compileComponents();
    const fixture = TestBed.createComponent(TrigImmediateCard);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.out')?.children.length).toBeGreaterThan(0);
  });
});
