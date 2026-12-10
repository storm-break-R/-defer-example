import lottie from 'lottie-web';
import { prefersReducedMotion } from './motion';

/** Result of a render call. `ok` is false when the library failed and static content stays visible. */
export interface AdapterHandle {
  ok: boolean;
  destroy(): void;
}

/** Small inline animation: a circle that scales and fades in a loop. */
const ANIMATION_DATA = {
  v: '5.7.0',
  fr: 30,
  ip: 0,
  op: 60,
  w: 100,
  h: 100,
  nm: 'pulse',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'circle',
      sr: 1,
      ks: {
        o: { a: 1, k: [{ t: 0, s: [100], i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] } }, { t: 60, s: [30] }] },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [50, 50, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [40, 40, 100], i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] } },
            { t: 60, s: [100, 100, 100] },
          ],
        },
      },
      ao: 0,
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [60, 60] } },
            { ty: 'fl', c: { a: 0, k: [0.25, 0.32, 0.71, 1] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
      bm: 0,
    },
  ],
};

/** Plays a small Lottie animation in the host element. Never throws. */
export function renderLottie(host: HTMLElement): AdapterHandle {
  const reduce = prefersReducedMotion();
  try {
    const animation = lottie.loadAnimation({
      container: host,
      renderer: 'svg',
      // Reduced motion: render the first frame only.
      loop: !reduce,
      autoplay: !reduce,
      animationData: ANIMATION_DATA,
    });
    return { ok: true, destroy: () => animation.destroy() };
  } catch {
    return { ok: false, destroy: () => undefined };
  }
}
