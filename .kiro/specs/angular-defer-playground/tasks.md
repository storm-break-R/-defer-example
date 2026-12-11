# Implementation Plan: Angular Defer Playground

## Overview

Implementation language: TypeScript for the Angular app and its tests. The Service Worker and the Manifest_Script are plain JavaScript (`defer-sw-core.js`, `defer-sw.js`, `build-manifest.mjs`) because they run outside the Angular build. Pure logic is built and property-tested first, then the Service Worker and manifest pipeline, then the Stats Panel and Controls Bar, then the learning sections, then animation polish, documentation and deployment notes.

Tasks marked with `*` are optional (property-based tests). All work happens in the workspace root.

## Tasks

- [x] 1. Scaffold the project and the page shell
  - [x] 1.1 Create the Angular 22 project in the workspace root
    - Generate a standalone, zoneless, SCSS app using the esbuild application builder. Keep the existing `.kiro` folder untouched.
    - Verify the installed Node.js version satisfies `^22.22.3 || ^24.15.0 || >=26`.
    - Add dependencies: `chart.js`, `gsap`, `lottie-web`, `canvas-confetti`, `marked`, and dev dependency `fast-check`.
    - Set the npm `start` script to `ng serve --no-hmr`.
    - Enable `--stats-json` for production builds so the esbuild metafile is written.
    - _Requirements: 17.1, 17.3_
  - [x] 1.2 Build `LayoutShell` and a skeleton `StatsPanel`
    - Two-column CSS grid: scrolling left Demo_Column, sticky right Stats_Panel.
    - Below 768px, dock the panel as a collapsible bottom bar.
    - Define the ordered section list (basics, triggers, viewport and when, prefetch, nested, pitfalls, advanced) as a single registry used by the page.
    - Add example tests for the two-column structure and section order.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 1.3 Build the shared demo components
    - `DemoSection` (title, explanation slot, live demo slot, `CodeSnippet`, "What to notice" `Callout`).
    - `CodeSnippet` and `Callout` components.
    - Add example tests that check the title, explanation, snippet and note are rendered.
    - _Requirements: 7.1, 7.2_

- [x] 2. Implement and test the pure helper functions
  - [x] 2.1 Implement `formatBytes`, `normalizeUrl`, `displayName`, `progressPercent` and `resolveAsset`
    - Put them in `src/app/core/util/`. Use the signatures from the design.
    - `progressPercent` returns `null` when the total is unknown or the response is compressed.
    - _Requirements: 2.2, 2.3, 6.3, 6.4, 18.2_
  - [x] 2.2 Write property test for display name resolution
    - **Property 6: Display name resolution**
    - **Validates: Requirements 2.2, 6.3, 6.4**
  - [x] 2.3 Write property test for progress bounds
    - **Property 3: Progress is bounded and monotonic**
    - **Validates: Requirements 2.3**
  - [x] 2.4 Write property test for asset path resolution
    - **Property 17: Asset path resolution**
    - **Validates: Requirements 18.2**
  - [x] 2.5 Implement `remainingFraction`, `countUp`, `parseRootMargin` and `formatRootMargin`
    - `parseRootMargin` handles one to four CSS shorthand values in px and %.
    - _Requirements: 9.7, 10.6, 15.4_
  - [x] 2.6 Write property test for the countdown fraction
    - **Property 14: Countdown fraction**
    - **Validates: Requirements 9.7**
  - [x] 2.7 Write property test for count-up interpolation
    - **Property 16: Count-up interpolation**
    - **Validates: Requirements 15.4**
  - [x] 2.8 Write property test for the root margin round trip
    - **Property 15: Root margin round trip**
    - **Validates: Requirements 10.6**

- [x] 3. Implement the stats reducer and state services
  - [x] 3.1 Implement the types and the pure `reduce` function
    - Define `ChunkRecord`, `StatsState`, `StatsEvent`, `StatsContext` and `ChunkManifest` types.
    - Rules: one record per normalized key; size preference (Service Worker end bytes, else `decodedBodySize`, else `encodedBodySize`, else `transferSize`); classification from `manifest.initial` or `bootTime`; prefetched rule; `fail` handling; tolerant of out-of-order events.
    - Derived selectors: `total`, `initialBytes`, `deferredBytes`, sorted `files`, `current`, `waterfall`.
    - _Requirements: 2.1, 2.4, 2.5, 2.6, 3.4, 3.5, 12.3, 12.4_
  - [x] 3.2 Write property test for totals
    - **Property 1: Totals count each file once**
    - **Validates: Requirements 2.1, 2.4, 3.4**
  - [x] 3.3 Write property test for the initial and deferred partition
    - **Property 2: Initial plus deferred equals total**
    - **Validates: Requirements 2.5, 3.5, 13.7**
  - [x] 3.4 Write property test for the prefetched label
    - **Property 4: Prefetched label rule**
    - **Validates: Requirements 2.6, 11.4**
  - [x] 3.5 Write property test for download ordering and waterfall geometry
    - **Property 5: Downloads are ordered by start time**
    - **Validates: Requirements 12.3, 12.4**
  - [x] 3.6 Implement `ChunkStatsService`
    - Holds the state signal and exposes computed selectors.
    - On start, read `performance.getEntriesByType('resource')` for `.js` files, then create a `PerformanceObserver` with `{ type: 'resource', buffered: true }`.
    - Record `bootTime` at first render. Provide `ingest(event)` for the Service Worker bridge.
    - Add example tests with a mocked `performance` and `PerformanceObserver` that check both APIs are used with the right options.
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 3.7 Implement `DeferStateService` and `DeferStateDirective`
    - `report(demoId, state, t)`, `current(demoId)`, per-demo history that is also fed into the stats state.
    - Directive inputs: `deferState` and `deferDemo`; reports on init.
    - _Requirements: 7.4, 7.5_
  - [x] 3.8 Write property test for latest state wins
    - **Property 13: Latest reported state wins**
    - **Validates: Requirements 7.4**

- [x] 4. Build the Service Worker and its bridge
  - [x] 4.1 Implement `public/defer-sw-core.js`
    - `shouldIntercept`, `countingStream`, `buildResponse` (delay, broken to 500, fetch with `cache: 'no-store'`, `content-encoding` handling so `total` is `null` for compressed responses).
    - Guard `module.exports` so Vitest can import it.
    - _Requirements: 4.2, 4.3, 4.4, 4.8, 5.3, 5.5_
  - [x] 4.2 Write property test for stream accounting
    - **Property 7: Service Worker stream accounting**
    - **Validates: Requirements 4.3, 4.4**
  - [x] 4.3 Write property test for request interception
    - **Property 8: Interception only for same-origin JavaScript**
    - **Validates: Requirements 4.8**
  - [x] 4.4 Write property test for the applied delay
    - **Property 9: Delay is applied before delivery**
    - **Validates: Requirements 5.3**
  - [x] 4.5 Write property test for broken chunks
    - **Property 10: Broken chunks answer 500**
    - **Validates: Requirements 5.5**
  - [x] 4.6 Implement `public/defer-sw.js` event wiring
    - `install` calls `skipWaiting`. `activate` calls `clients.claim()`. `message` stores config and persists it in Cache Storage and restores it on wake. `fetch` delegates to `buildResponse`; posts `start`, `progress` (throttled to about 50 ms), `end` and `fail` messages to clients.
    - Add example tests with a fake service worker global for install, activate, config restore and non-JS pass-through.
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.8, 5.2_
  - [x] 4.7 Implement `SwBridgeService` and `ChunkManifestService`
    - Register the worker with `new URL('defer-sw.js', document.baseURI)`.
    - Expose `supported` and `controlled` signals; forward messages to `ChunkStatsService.ingest`; send config on startup and on `controllerchange`.
    - Fetch `chunk-manifest.json` relative to the base href with `resolveAsset`; handle a missing file as `null`.
    - Add example tests for registration, unsupported browsers (fallback notice state) and the uncontrolled state.
    - _Requirements: 4.1, 4.6, 4.7, 5.2, 6.4, 18.2_
  - [x] 4.8 Verify the size basis in a real browser
    - Serve a production build, load it twice, and compare Service Worker counted bytes with `decodedBodySize` and `encodedBodySize` for the same files.
    - Adjust the size preference in `reduce` if Performance entries report zero for Service Worker responses. Record the finding in a code comment on `reduce`.
    - _Requirements: 2.1, 3.4_

- [x] 5. Build the manifest pipeline
  - [x] 5.1 Implement `buildManifest` and `scripts/build-manifest.mjs`
    - `buildManifest(metafile, annotations)` as specified in the design (initial list, `component` entries, `shared-library` entries).
    - The script reads the metafile, scans `src/app/heavy/*.card.ts` for `@defer-demo section=… demo=… trigger=…` header comments, and writes `chunk-manifest.json` into the browser output folder.
    - Exit with code 1 and a message naming the file when the metafile is missing.
    - Add npm scripts: `build:demo` (production build then manifest script) and `demo` (build:demo then a local static server).
    - _Requirements: 6.1, 6.2, 6.5, 6.6, 17.2_
  - [x] 5.2 Write property test for manifest coverage
    - **Property 12: Manifest covers every deferred chunk**
    - **Validates: Requirements 6.1, 6.2**
  - [x] 5.3 Write example tests for the script
    - Fixture metafile produces the expected manifest file.
    - A missing metafile gives a non-zero exit code and a message naming the path.
    - _Requirements: 6.1, 6.5_

- [x] 6. Wire the Stats Panel and Controls Bar
  - [x] 6.1 Build the live `StatsPanel`
    - Total size, current chunk with name and progress (indeterminate when `null`), idle indicator, downloaded files list with `initial`, `deferred`, `prefetched` and `failed` badges, component name plus raw file name, initial vs deferred bar, waterfall.
    - Add component tests that feed fake events and check each element.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.5, 12.3, 12.4_
  - [x] 6.2 Build the `ControlsBar`
    - Delay slider (0–5 s) with the current value shown, one "break" toggle per component chunk from the manifest (disabled with a hint when there is no manifest), list of broken chunks, reset button.
    - Send config through `SwBridgeService`. Persist the delay in `localStorage`.
    - Reset clears the stats, clears the broken set, keeps the delay, then reloads the page.
    - Add example tests for the slider range, config messages, toggles and reset behavior with a mocked `location.reload`.
    - _Requirements: 5.1, 5.2, 5.4, 5.6, 5.7, 5.8_
  - [x] 6.3 Write property test for reset
    - **Property 11: Reset preserves delay and clears the rest**
    - **Validates: Requirements 5.6, 5.7**
  - [x] 6.4 Add the first-visit banner and the unsupported-browser notice
    - Banner asks for one reload when the page is not controlled. Notice states that live progress, delay and failure simulation are unavailable when service workers are unsupported or registration fails.
    - Add example tests for both states.
    - _Requirements: 4.6, 4.7_

- [x] 7. Checkpoint - Core pipeline works
  - Run `ng test` and make sure all tests pass. Serve a production build with `npm run demo`, load a temporary deferred component, and confirm the panel lists initial files, shows a live download, and names the chunk. Ask the user if questions arise.

- [x] 8. Create the heavy adapters and animations
  - Create `src/app/heavy/adapters/` with `chart.adapter.ts`, `gsap.adapter.ts`, `lottie.adapter.ts`, `confetti.adapter.ts` and `markdown.adapter.ts`. Each adapter wraps one library and provides a render function that plays its animation (animated chart, GSAP timeline, small Lottie JSON, confetti burst, markdown render).
  - Wrap each animation in a try/catch so a library failure leaves static content visible.
  - Import each adapter directly from its own file. Never import through a barrel, except in the `pit-barrel` demo.
  - _Requirements: 15.1, 16.1, 16.2, 16.3, 16.5_

- [x] 9. Build the lifecycle stepper and demo reset
  - Build `LifecycleStepper` (placeholder, loading, complete, error with CSS transitions) reading `DeferStateService.current(demoId)`.
  - Add the "Reset this demo" button to `DemoSection`, which destroys and re-creates the projected `@defer` block through an `@if` toggle.
  - Add a standing callout component that explains that `@placeholder`, `@loading` and `@error` content is loaded eagerly.
  - Add example tests for highlighting, reset, and the callout.
  - _Requirements: 7.3, 7.4, 7.6, 7.7, 15.2_

- [x] 10. Build the "Sub-blocks" section
  - [x] 10.1 Implement the four basics demos
    - `basic-idle`, `placeholder-min`, `loading-params`, `error-block`, each with its own `*.card.ts` wrapper carrying the `@defer-demo` header, using the `deferState` directive in every block.
    - Add the notes that animation code in `@placeholder` and `@loading` is part of the initial bundle, and that sharing an adapter creates a shared chunk.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 15.7, 16.4_
  - [x] 10.2 Write the `DeferBlockBehavior.Manual` component tests
    - Step through placeholder, loading, complete and error with `getDeferBlocks()`.
    - Cover the `minimum` and `after` timing with fake timers.
    - Name the spec file clearly so the testing card can link to it.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 17.6_

- [x] 11. Build the "Triggers" section
  - [x] 11.1 Implement the seven trigger demos
    - `trig-immediate`, `trig-timer`, `trig-idle-timeout`, `trig-interaction-implicit`, `trig-interaction-ref`, `trig-hover-implicit`, `trig-hover-ref`.
    - Implicit variants use a single-root placeholder and a note that says so.
    - Add component tests that dispatch click, keydown, mouseover and focusin and use fake timers for `timer`.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.9_
  - [x] 11.2 Add the trigger visuals
    - `CountdownRing` driven by `remainingFraction` for the timer demo and `IdleIndicator` for the idle demos.
    - Add example tests for the ring value at start, middle and end.
    - _Requirements: 9.7, 9.8_

- [x] 12. Build the "Viewport and when" section
  - [x] 12.1 Implement the four demos
    - `vp-implicit`, `vp-ref`, `vp-options`, `when-condition`.
    - Place the viewport demos below tall spacer content so scrolling is required.
    - The `when` demo has a toggle and a note that it is a one-time operation.
    - Add component tests with a mocked `IntersectionObserver` and a toggle test that flips the condition back to false and checks the content stays.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.7, 10.8, 10.9, 10.10_
  - [x] 12.2 Add the `IntersectionLine` visual
    - Draw the viewport and the `rootMargin` offset using `parseRootMargin`.
    - Add example tests for the rendered offsets.
    - _Requirements: 10.6_

- [x] 13. Build the "Prefetch and multiple triggers" section
  - [x] 13.1 Implement the four demos
    - `prefetch-idle`, `prefetch-idle-timeout`, `prefetch-hover`, `multi-trigger`. Include an `@loading` block in each prefetch demo so the prefetched rule applies.
    - Show the "prefetched" badge and a note about no new download on the main trigger.
    - Add component tests for the prefetch-then-render order and the OR behavior of multiple triggers.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6_

- [x] 14. Build the "Nested defer" section
  - [x] 14.1 Implement `nested-same` and `nested-different`
    - Side-by-side waterfall for the two cases, using the stats waterfall for the demo chunks.
    - Add the best-practice note.
    - Add component tests for the nesting order.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 15. Build the "Pitfalls" section
  - [x] 15.1 Implement the five pitfall demos
    - `pit-barrel` (with `heavy/barrel/index.ts`), `pit-direct`, `pit-ngmodule` (with `LegacyModule` and a non-standalone `LegacyCard`), `pit-outside`, `pit-viewchild`.
    - Show "No separate chunk was downloaded" when the Stats Panel has no chunk for the demo, and the initial bundle size next to it.
    - Write a plain-language cause for each case.
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8_
  - [x] 15.2 Add the build smoke check
    - After `build:demo`, read `chunk-manifest.json` and assert that chunks exist for the correctly deferred demos and `pit-direct`, and none for `pit-barrel`, `pit-ngmodule`, `pit-outside`, `pit-viewchild`.
    - Wire it into an npm script `verify:chunks`.
    - _Requirements: 13.6, 16.5_

- [x] 16. Build the "Advanced" section and the information cards
  - [x] 16.1 Implement `custom-idle` and `aria-live`
    - `CustomIdleService` registered with `provideIdleServiceWith`, an `IdleLogService`, and a toggle that adds an extra idle delay. Show the log of idle requests in the demo.
    - `aria-live` demo wrapping a `@defer (on timer(2s))` block in an element with `aria-live="polite"` and `aria-atomic="true"`, with placeholder, loading and error text.
    - Add unit tests for the custom idle service (delegation and log) and an example test for the `aria-live` attributes.
    - _Requirements: 14.1, 14.2, 14.3_
  - [x] 16.2 Add the information cards
    - Layout shift, SSR/SSG, HMR (`--no-hmr`), NgModule compatibility.
    - _Requirements: 14.4, 14.5, 14.6, 14.8_
  - [x] 16.3 Add the testing card
    - Explain `DeferBlockBehavior.Manual` with an excerpt and a link to the spec from task 10.2.
    - _Requirements: 14.7_

- [x] 17. Checkpoint - All sections are in place
  - Run `ng test`, run `npm run demo` and `npm run verify:chunks`, and walk through the page in the browser. Check delay, broken chunk, and prefetch behavior. Ask the user if questions arise.

- [x] 18. Animation and visual polish
  - [x] 18.1 Animate the Stats Panel
    - Count-up of the total using `countUp`, fly-in of completed chunks into the list, progress bar transitions, initial vs deferred bar animation.
    - Use CSS transitions and keyframes only.
    - _Requirements: 15.3, 15.4, 15.5_
  - [x] 18.2 Respect reduced motion
    - Add a `prefers-reduced-motion: reduce` rule that disables non-essential animations, and skip library animations in the heavy adapters when it matches.
    - Add a smoke test that confirms the stylesheet contains the media query and that the code base does not import `@angular/animations`.
    - _Requirements: 15.5, 15.6_
  - [x] 18.3 Accessibility and visual pass
    - Check focus order, color contrast, and ARIA labels on the stepper, panel and controls. Confirm every heavy component plays its library animation when rendered.
    - _Requirements: 15.1, 15.2_

- [x] 19. Documentation and deployment
  - [x] 19.1 Write the README
    - Required Node.js version, `npm start` and `npm run demo`, the role of the Service Worker, why `--no-hmr` is required, the demo list in learning order, and how to read the Stats Panel.
    - _Requirements: 17.3, 17.4, 17.5_
  - [x] 19.2 Write the deployment guide
    - Cloudflare Pages (primary), Netlify, and GitHub Pages (with `--base-href` and the `404.html` copy of `index.html`).
    - State that HTTPS or localhost is required for the Service Worker, and that the build step must run the manifest script.
    - Verify that a production build served under a sub-path still finds `defer-sw.js` and `chunk-manifest.json`.
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_

- [x] 20. Final checkpoint - Quality gates
  - Run the lint script, `ng test`, the production build, `build:demo` and `verify:chunks`. Confirm all pass. Ask the user if questions arise.
  - _Requirements: 17.7, 18.1_

- [x] 21. Apply the requirement clarifications
  - [x] 21.1 Restore the Stats Panel when it becomes hidden
    - In `LayoutShell`, detect when the Stats Panel leaves the viewport during Demo_Column scrolling (for example with an `IntersectionObserver`) and scroll or re-render it back into view. Add a test for the restore behavior.
    - _Requirements: 1.3_
  - [x] 21.2 Prefer the Performance API size for duplicate files
    - In the `reduce` function, when the Performance API and the Service Worker report different sizes for the same file, keep the Performance API size and count the file once. Add an example test with conflicting sizes.
    - _Requirements: 3.4_
  - [x] 21.3 Keep the `prefetched` label after render
    - Confirm the reducer and `StatsPanel` keep the `prefetched` flag when the chunk's content is later rendered. Fix it if the flag is cleared, and add an example test.
    - _Requirements: 2.6_
  - [x] 21.4 Wait for the Service Worker to confirm the broken-chunk clear before reload
    - In the reset flow, send the clear message through `SwBridgeService`, wait for the Service Worker's acknowledgement, then reload. The Service Worker must reply after clearing. Handle a missing Service Worker so reset still reloads. Add a test that the reload happens only after the acknowledgement.
    - _Requirements: 5.6_
  - [x] 21.5 Make the Lifecycle Stepper show the latest received state
    - Confirm `DeferStateService` records the most recently received state per demo, including a late state from a destroyed defer block instance, and the stepper highlights it. Fix it if stale states are ignored, and add an example test for out-of-order arrival.
    - _Requirements: 7.4_

## Notes

- Tasks marked with `*` are optional property-based tests. Each maps to one property in the design and runs at least 100 iterations with `fast-check`.
- Run `ng serve` only with `--no-hmr`, because HMR loads every defer chunk eagerly.
- Named chunks, "break" toggles and the `verify:chunks` check need the production build (`npm run demo`).
- Task 4.8 may change the size preference in the reducer. If it does, update the design's size-basis note.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "2.1", "2.5", "3.7", "4.1", "5.1", "8"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.6", "2.7", "2.8", "3.1", "3.8", "4.2", "4.3", "4.4", "4.5", "4.6", "5.2", "5.3", "9"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4", "3.5", "3.6"] },
    { "id": 4, "tasks": ["4.7"] },
    { "id": 5, "tasks": ["4.8", "6.1", "6.2"] },
    { "id": 6, "tasks": ["6.3", "6.4"] },
    { "id": 7, "tasks": ["7"] },
    { "id": 8, "tasks": ["10.1", "11.1", "12.1", "13.1", "14.1", "15.1", "16.1", "16.2"] },
    { "id": 9, "tasks": ["10.2", "11.2", "12.2", "15.2"] },
    { "id": 10, "tasks": ["16.3"] },
    { "id": 11, "tasks": ["17"] },
    { "id": 12, "tasks": ["18.1", "18.2", "18.3"] },
    { "id": 13, "tasks": ["19.1", "19.2"] },
    { "id": 14, "tasks": ["20"] },
    { "id": 15, "tasks": ["21.1", "21.2", "21.3", "21.4", "21.5"] }
  ]
}
```
