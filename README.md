# Angular @defer Playground

An interactive playground for learning Angular `@defer` blocks (Angular 22). The page has two columns. The left column holds live demos in learning order. The right column is the Stats Panel, which shows which JavaScript files the browser downloads and when.

## Requirements

- **Node.js** `^22.22.3 || ^24.15.0 || >=26` (required by `@angular/core@22.3.x`).
- npm 11 (the repository pins `npm@11.18.0` in `package.json`).

Install dependencies once:

```bash
npm install
```

## Running the app

| Command | What it does |
|---|---|
| `npm start` | Runs `ng serve --no-hmr` at `http://localhost:4200/`. Good for editing code. Chunks have raw file names because no manifest exists. |
| `npm run demo` | Runs the production build, runs the Manifest_Script (`scripts/build-manifest.mjs`), then serves `dist/angular-defer-playground/browser` at `http://localhost:4300/`. Use this to see the real chunk sizes, component names and the delay/break controls. |

Other scripts: `npm run build`, `npm run build:demo`, `npm run verify:chunks`, `npm test`.

For hosting the app on a static host, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Why `--no-hmr` is required

With hot module replacement enabled, the dev server loads all `@defer` chunks eagerly. Every deferred component would download at page load, so the demos could not show placeholder, loading and complete states or any chunk download timing. `npm start` therefore always passes `--no-hmr`. If you run `ng serve` yourself, add `--no-hmr`.

## What the Service Worker does

The app registers `defer-sw.js` (logic in `defer-sw-core.js`, both in `public/`). It runs only on same-origin `.js` requests and passes every other request through unchanged. It does three things:

1. **Tracks downloads.** It reports start, progress (bytes received) and end (total bytes, duration) for each JavaScript file to the page. This lets the Stats Panel show a chunk while it is still downloading. The Performance API only reports a file after it finishes.
2. **Delays responses.** The delay slider (0 to 5 s) makes chunk responses wait, so the `@loading` block is visible.
3. **Breaks chunks.** A "break this chunk" toggle makes the worker answer that chunk with HTTP 500, which shows the `@error` block.

Notes:

- On the first visit the page is not yet controlled by the worker. A banner asks you to reload once. Files already downloaded still appear, read from the Performance API.
- Service workers need `localhost` or HTTPS. If the browser does not support them, the Stats Panel falls back to Performance entries and shows a notice that live progress, delay and failure simulation are unavailable.
- The reset button clears statistics and broken-chunk selections and reloads the page. It keeps the delay value.

## Demos in learning order

The sections appear on the page in this order, from basic to advanced:

1. **Sub-blocks**: `@placeholder` (including `minimum`), `@loading` (`after`, `minimum`) and `@error`.
2. **Triggers**: `immediate`, `timer`, `idle` (with timeout), `interaction` and `hover`, in implicit and template reference variable variants.
3. **Viewport and when**: `on viewport` and `when` conditions.
4. **Prefetch and multiple triggers**: loading code before it is shown, and combining triggers.
5. **Nested defer**: nested blocks with the same and with different triggers.
6. **Pitfalls**: cases where `@defer` does not split code, such as eager references.
7. **Advanced**: custom idle behaviour, `aria-live`, layout shift, server-side rendering, HMR, testing with `DeferBlockBehavior.Manual`, and NgModule compatibility.

Each demo shows a title, a plain-language explanation, the template snippet, the live demo, a "What to notice" note, a lifecycle stepper (placeholder, loading, complete, error) and a "Reset this demo" control. The contents of `@placeholder`, `@loading` and `@error` are loaded eagerly with the initial bundle.

## Reading the Stats Panel

- **Total**: combined decoded size of all JavaScript files downloaded so far. A file reported by both the Performance API and the Service Worker is counted once.
- **Current chunk**: the chunk being downloaded, with its name, size and a progress bar. When nothing is downloading it shows an idle indicator. Under compression (hosted environments) progress is indeterminate and only bytes counted are shown.
- **Files list**: each downloaded file with its raw file name, its component name when known, and its size.
  - **initial** badge: part of the initial bundle, downloaded before any deferred content.
  - **deferred** badge: a chunk loaded by a `@defer` block.
  - **prefetched** badge: a deferred chunk downloaded before its content was rendered.
  - **failed** (red) badge: the request returned an error or the network failed.
- **Initial vs deferred**: a bar comparing the initial bundle size with the combined size of all deferred chunks.
- **Waterfall**: when each download started and ended.

Component names and trigger labels come from `chunk-manifest.json`, which only `npm run demo` (or `npm run build:demo`) produces. Under `npm start` the panel shows raw file names and the break toggles are disabled.

On screens narrower than 768 px the Stats Panel becomes a collapsible bar at the bottom of the viewport.
