import { gsap } from 'gsap';
import { prefersReducedMotion } from './motion';

/** Result of a render call. `ok` is false when the library failed and static content stays visible. */
export interface AdapterHandle {
  ok: boolean;
  destroy(): void;
}

/** Plays a GSAP timeline on the given elements (fade and slide in, staggered). Never throws. */
export function renderGsap(targets: HTMLElement[]): AdapterHandle {
  if (prefersReducedMotion()) {
    // Reduced motion: leave the targets in their final, visible state.
    return { ok: true, destroy: () => undefined };
  }
  try {
    const timeline = gsap.timeline();
    timeline
      .from(targets, { opacity: 0, y: 24, duration: 0.5, stagger: 0.12, ease: 'power2.out' })
      .to(targets, { scale: 1.05, duration: 0.2, yoyo: true, repeat: 1 });
    return { ok: true, destroy: () => { timeline.kill(); gsap.set(targets, { clearProps: 'all' }); } };
  } catch {
    return { ok: false, destroy: () => undefined };
  }
}
