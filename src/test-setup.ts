// jsdom does not implement canvas: getContext() returns null, which makes lottie-web throw on
// import (it writes to `ctx.fillStyle`). Return a no-op 2D context so every spec can import it.
const noopContext = new Proxy(
  {},
  {
    get: (_target, prop) => (prop === 'canvas' ? document.createElement('canvas') : () => undefined),
    set: () => true,
  },
);

HTMLCanvasElement.prototype.getContext = (() => noopContext) as unknown as typeof HTMLCanvasElement.prototype.getContext;
