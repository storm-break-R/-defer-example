# Design Document

## Overview

The Angular Defer Playground is a static, single-page Angular 22 app (standalone components, zoneless, signals, esbuild application builder). It shows how `@defer` splits code and loads it on demand. A scrolling left column holds live demos. A sticky right column (the Stats Panel) shows what the browser downloads and when.

### Key design decisions

| Decision | Choice | Reason |
|---|---|---|
| Download tracking | A Service Worker (`defer-sw.js`) observes same-origin `.js` requests and streams byte counts to the page | `PerformanceObserver` only reports a file after it has finished. The Service Worker also sees the start and progress, which the "currently downloading" view needs. |
| Delay and failure simulation | The same Service Worker delays responses and returns HTTP 500 for chosen chunks | Keeps the app fully static, so it can be hosted free on any static host. No Node server is needed at runtime. |
| Files downloaded before the Service Worker controls the page | `performance.getEntriesByType('resource')` plus a buffered `PerformanceObserver` | The first visit cannot be intercepted, but the Stats Panel must still list the initial files. |
| Chunk naming | A post-build `Manifest_Script` reads the esbuild metafile and writes `chunk-manifest.json` | The builder emits hashed names such as `chunk-X7K2.js`. Learners need component names. |
| Demo annotations | Each deferred wrapper component carries a header comment (`@defer-demo section=… trigger=…`) read by the Manifest_Script | Keeps section and trigger metadata next to the code. The script does not need to parse TypeScript. |
| State reporting | A tiny eager directive `[deferState]` placed in the placeholder, loading, error and main blocks reports the current block to a root service | `@defer` has no state-change callbacks. The placeholder, loading and error content is eager anyway, so the directive is free in bundle terms. |
| Animation | CSS transitions and keyframes only, plus animation libraries inside the deferred components | Avoids `@angular/animations`. Library animations add real chunk weight and play when the chunk renders. |
| Size basis | `sizeBytes` is the decoded size: the Service Worker's counted bytes, or `decodedBodySize` from Performance entries | Gives one consistent basis for totals. The transfer size is shown as a secondary value when available. |
| Pure logic | Reducers, formatters, path helpers and manifest building are pure functions | They can be tested with property-based tests. UI and Service Worker wiring are tested with examples. |
| Runtime | Latest Angular (22.x) and Node `^22.22.3 \|\| ^24.15.0 \|\| >=26` | Required by `@angular/core@22.3.2`. `provideIdleServiceWith` and `@Service()` exist in this version. |

## Architecture

```mermaid
flowchart LR
  subgraph Page[Browser page]
    Shell[LayoutShell]
    subgraph Left[DemoColumn]
      Sections[DemoSection x N\nsnippet + live demo + LifecycleStepper]
    end
    subgraph Right[StatsPanel]
      Total[Total size + count-up]
      Current[Current chunk + progress]
      List[Downloaded files list]
      Bar[Initial vs deferred bar]
      Waterfall[Waterfall]
    end
    Controls[ControlsBar]
    Stats[ChunkStatsService\nsignals + pure reducer]
    State[DeferStateService]
    Manifest[ChunkManifestService]
    Bridge[SwBridgeService]
  end
  SW[Service Worker\ndefer-sw.js + defer-sw-core.js]
  Host[(Static host)]
  Script[Manifest_Script\nbuild-manifest.mjs]

  Sections -->|deferState directive| State
  State --> Sections
  State --> Stats
  Browser[Browser module loader\nimport chunk] --> SW
  SW --> Host
  SW -->|postMessage start/progress/end| Bridge
  Bridge --> Stats
  Perf[Performance API\ngetEntriesByType + observer] --> Stats
  Manifest --> Stats
  Script -->|writes| ManifestFile[(chunk-manifest.json)]
  ManifestFile --> Manifest
  Controls -->|config: delay, broken| Bridge
  Bridge -->|postMessage config| SW
  Stats --> Right
```

### Request flow for a deferred chunk

```mermaid
sequenceDiagram
  participant U as User
  participant D as @defer block
  participant B as Browser loader
  participant S as Service Worker
  participant H as Static host
  participant P as Page services
  U->>D: trigger fires (hover, click, scroll, timer...)
  D->>B: import('chunk-X.js')
  B->>S: fetch chunk-X.js
  S->>P: start(url)
  S->>S: wait delayMs (config)
  alt chunk marked broken
    S-->>B: 500 response
    B-->>D: import rejects
    D-->>U: @error block
  else normal
    S->>H: fetch(url, cache: no-store)
    H-->>S: body stream
    loop each stream chunk
      S->>P: progress(url, bytes)
    end
    S->>P: end(url, bytes, duration)
    S-->>B: response with counted body
    B-->>D: module resolved
    D-->>U: main content rendered
  end
```

### Project layout

```
.
├── public/
│   ├── defer-sw.js              # event wiring (fetch, message, activate)
│   └── defer-sw-core.js         # pure SW logic, importable by tests
├── scripts/
│   └── build-manifest.mjs       # metafile -> chunk-manifest.json
├── src/app/
│   ├── core/                    # eager services and pure helpers
│   │   ├── chunk-stats.reducer.ts
│   │   ├── chunk-stats.service.ts
│   │   ├── chunk-manifest.service.ts
│   │   ├── sw-bridge.service.ts
│   │   ├── defer-state.service.ts
│   │   ├── defer-state.directive.ts
│   │   ├── custom-idle.service.ts
│   │   └── util/ (format-bytes, resolve-asset, root-margin, countdown, count-up)
│   ├── shell/                   # layout-shell, stats-panel, controls-bar
│   ├── shared/                  # demo-section, lifecycle-stepper, code-snippet, callout
│   ├── sections/                # one folder per learning section
│   │   ├── basics/  triggers/  viewport-when/  prefetch/
│   │   ├── nested/  pitfalls/  advanced/
│   └── heavy/
│       ├── adapters/            # chart.adapter.ts, gsap.adapter.ts, lottie.adapter.ts,
│       │                        # confetti.adapter.ts, markdown.adapter.ts
│       └── *.card.ts            # one deferred wrapper per demo
├── src/app/app.config.ts        # zoneless, provideIdleServiceWith(...)
└── README.md
```

### Demo catalog

Each demo has its own wrapper component so every demo owns a separate chunk. Wrappers import a library through one of five adapters. When two wrappers use the same adapter, the library ends up in a shared chunk. This is deliberate and explained in the demo (Requirement 16.4).

| Section | Demo id | Block under test | Adapter |
|---|---|---|---|
| Basics | `basic-idle` | `@defer { }` (default idle) + `@placeholder` | chart |
| Basics | `placeholder-min` | `@placeholder (minimum 500ms)` | gsap |
| Basics | `loading-params` | `@loading (after 100ms; minimum 1s)` | lottie |
| Basics | `error-block` | `@error` (broken chunk) | confetti |
| Triggers | `trig-immediate` | `on immediate` | markdown |
| Triggers | `trig-timer` | `on timer(2s)` | chart |
| Triggers | `trig-idle-timeout` | `on idle(500)` | gsap |
| Triggers | `trig-interaction-implicit` | `on interaction` (placeholder) | lottie |
| Triggers | `trig-interaction-ref` | `on interaction(ref)` | confetti |
| Triggers | `trig-hover-implicit` | `on hover` (placeholder) | markdown |
| Triggers | `trig-hover-ref` | `on hover(ref)` | chart |
| Viewport and when | `vp-implicit` | `on viewport` | gsap |
| Viewport and when | `vp-ref` | `on viewport(ref)` | lottie |
| Viewport and when | `vp-options` | `on viewport({rootMargin, threshold, scrollMargin})` | confetti |
| Viewport and when | `when-condition` | `when condition` | markdown |
| Prefetch | `prefetch-idle` | `on interaction; prefetch on idle` | chart |
| Prefetch | `prefetch-idle-timeout` | `on interaction; prefetch on idle(500)` | gsap |
| Prefetch | `prefetch-hover` | `on interaction; prefetch on hover` | lottie |
| Prefetch | `multi-trigger` | `on hover; on timer(5s)` (OR) | confetti |
| Nested | `nested-same` | outer and inner both `on immediate` | markdown |
| Nested | `nested-different` | outer `on viewport`, inner `on interaction` | chart |
| Pitfalls | `pit-barrel` | import through `index.ts` | gsap |
| Pitfalls | `pit-direct` | direct import | gsap |
| Pitfalls | `pit-ngmodule` | non-standalone dependency | lottie |
| Pitfalls | `pit-outside` | also referenced outside the block | confetti |
| Pitfalls | `pit-viewchild` | also used in `viewChild()` | markdown |
| Advanced | `custom-idle` | default idle through `Custom_Idle_Service` | chart |
| Advanced | `aria-live` | `aria-live="polite"` wrapper, `on timer(2s)` | lottie |

## Components and Interfaces

### Eager services (core)

**`SwBridgeService`**
- Registers `defer-sw.js` with `navigator.serviceWorker.register(new URL('defer-sw.js', document.baseURI))`.
- Exposes `controlled: Signal<boolean>` and `supported: boolean`.
- Receives Service Worker messages and forwards them to `ChunkStatsService.ingest(event)`.
- Sends config messages and re-sends them on startup and on `controllerchange`.

```ts
interface SwConfig { delayMs: number; broken: string[] }  // broken = normalized URL paths

type SwToPage =
  | { type: 'start';    url: string; t: number }
  | { type: 'progress'; url: string; t: number; bytes: number; total: number | null }
  | { type: 'end';      url: string; t: number; bytes: number; durationMs: number }
  | { type: 'fail';     url: string; t: number; status: number };

type PageToSw = { type: 'config' } & SwConfig;
```

**`ChunkManifestService`**
- Fetches `chunk-manifest.json` relative to the base href. Exposes `manifest: Signal<ChunkManifest | null>`.

```ts
interface ChunkManifest {
  initial: string[];                       // file names in the initial bundle
  chunks: Record<string, ManifestEntry>;   // key = file name
}
interface ManifestEntry {
  kind: 'component' | 'shared-library';
  componentName?: string;                  // e.g. "ChartCard"
  library?: string;                        // for shared-library, e.g. "chart.js"
  sectionId?: string;
  demoId?: string;
  triggerLabel?: string;                   // e.g. "on interaction; prefetch on idle"
}
```

**`ChunkStatsService`**
- Owns `state: Signal<StatsState>`. Merges Performance API entries, Service Worker events and `DeferStateService` events through the pure `reduce` function.
- Exposes computed signals: `totalBytes`, `initialBytes`, `deferredBytes`, `files` (sorted), `current` (in-flight record or null), `waterfall`.

**`DeferStateService`** and **`DeferStateDirective`**
- `DeferStateService.report(demoId, state, t)` appends to a per-demo history. `current(demoId)` returns the latest state.
- `[deferState]="'placeholder' | 'loading' | 'complete' | 'error'"` with `[deferDemo]="demoId"` calls `report` on init. It is used inside every demo's `@placeholder`, `@loading`, `@error` and main blocks.

**`CustomIdleService`**
- Implements `IdleService` (`requestOnIdle`, `cancelOnIdle`). Registered with `provideIdleServiceWith(CustomIdleService)`. When `idleDelayMs` is set by the Advanced demo toggle, it wraps the callback in an extra timeout before running it, and records each call in `IdleLogService`.

### Shell components

- **`LayoutShell`**: CSS grid with two columns; below the small-screen breakpoint (768px) the Stats Panel docks as a collapsible bottom bar.
- **`StatsPanel`**: total (animated count-up), current chunk with progress, files list (initial and deferred badges, "prefetched" badge), initial vs deferred bar, waterfall.
- **`ControlsBar`**: delay slider (0–5 s, step 0.25), "break" toggles (one per component chunk from the manifest), reset button.

### Shared demo components

- **`DemoSection`** (inputs: `title`, `demoId`, `code`, `notice`): content projection for explanation and live demo, renders `CodeSnippet`, `Callout` ("What to notice"), `LifecycleStepper`, and the "Reset this demo" button that toggles an `@if` around the projected content to re-create the `@defer` block.
- **`LifecycleStepper`**: four steps with CSS transitions; highlights `DeferStateService.current(demoId)`.
- **`TriggerVisual` family**: `CountdownRing` (timer), `IdleIndicator` (idle), `IntersectionLine` (viewport options).

### Pure helpers

| Function | Signature | Purpose |
|---|---|---|
| `reduce` | `(state: StatsState, ev: StatsEvent, ctx: StatsContext) => StatsState` | The single place where stats are computed |
| `normalizeUrl` | `(url: string, base: string) => string` | Key for deduplication: path relative to base, no query or hash |
| `displayName` | `(file: string, manifest: ChunkManifest \| null) => { primary: string; secondary: string \| null }` | Component name plus file name, or raw name |
| `progressPercent` | `(bytes: number, total: number \| null, compressed: boolean) => number \| null` | 0–100, or `null` for indeterminate |
| `formatBytes` | `(n: number) => string` | `"1.2 KB"`, `"340 B"`, `"2.45 MB"` |
| `resolveAsset` | `(baseHref: string, file: string) => string` | Joins base href and file with one slash |
| `parseRootMargin` / `formatRootMargin` | `(s) => Margin` / `(m) => string` | CSS shorthand margin handling for the intersection line |
| `remainingFraction` | `(elapsedMs, durationMs) => number` | Countdown ring, 0–1 |
| `countUp` | `(from, to, p) => number` | Animated total |
| `buildManifest` | `(metafile, annotations) => ChunkManifest` | Used by `build-manifest.mjs` |

### Service Worker

`defer-sw-core.js` (pure, plain JS, `module.exports` guarded so tests can import it):

```ts
shouldIntercept(requestUrl: string, requestDestinationOrMode, origin: string, scopePath: string): boolean
// true only for same-origin URLs under the scope whose path ends in ".js"

countingStream(body: ReadableStream, onProgress: (bytes: number) => void): ReadableStream
// passes bytes through unchanged; calls onProgress with the running total

buildResponse(opts: { fetchFn, request, config, now, sleep, post }): Promise<Response>
// applies delay, broken -> 500, otherwise fetch with cache:'no-store'
```

`defer-sw.js` wires `install` (`skipWaiting`), `activate` (`clients.claim`), `message` (store config, persist it in Cache Storage so it survives worker restarts) and `fetch` (delegates to `buildResponse` when `shouldIntercept` is true).

If the response has a `content-encoding` header, the declared `content-length` is the compressed size while counted bytes are decoded. In that case `total` is sent as `null` and the panel shows an indeterminate bar with the byte count.

### Manifest_Script

`scripts/build-manifest.mjs`
1. Read `<outputPath>/stats.json` (the esbuild metafile written by `ng build --stats-json`). Exit 1 with a message naming the file if it is missing.
2. Scan `src/app/heavy/*.card.ts` headers for `@defer-demo` annotations.
3. Call `buildManifest(metafile, annotations)`.
4. Write `<outputPath>/browser/chunk-manifest.json`.

`buildManifest` rules:
- `initial` = output files reachable from the entry point through static `import-statement` edges.
- Output files reached from an initial file through a `dynamic-import` edge are deferred chunks.
- A deferred chunk whose `inputs` contain a file listed in the annotations is `kind: 'component'` and receives that annotation.
- Other files reachable only through static imports from deferred chunks and whose `inputs` are under `node_modules/<pkg>` are `kind: 'shared-library'` with `library = <pkg>`.

### Template conventions for the demos

```html
<!-- placeholder, loading, error and content all report their state -->
<app-demo-section demoId="trig-hover-implicit" title="on hover (placeholder)" [code]="code">
  @defer (on hover) {
    <span deferState="complete" deferDemo="trig-hover-implicit"></span>
    <markdown-card-hover />
  } @placeholder {
    <div deferState="placeholder" deferDemo="trig-hover-implicit" class="placeholder">Hover me</div>
  } @loading {
    <div deferState="loading" deferDemo="trig-hover-implicit">Loading…</div>
  } @error {
    <div deferState="error" deferDemo="trig-hover-implicit">Failed to load</div>
  }
</app-demo-section>
```

The implicit-trigger placeholders have a single root element, as the docs require.

### Pitfall implementations

| Id | How the "bad" case is built |
|---|---|
| `pit-barrel` | `heavy/barrel/index.ts` re-exports `PitBarrelCard` and `PitBarrelOtherCard`; the host imports from `./barrel` |
| `pit-direct` | Same card imported from its own file, for comparison |
| `pit-ngmodule` | `LegacyModule` declares a non-standalone `LegacyCard`; the host imports `LegacyModule` |
| `pit-outside` | The host template renders the same component in a hidden `@if (false)` outside the `@defer` block |
| `pit-viewchild` | The host also declares `viewChild(PitViewChildCard)` |

Each case shows a "No separate chunk was downloaded" badge when the Stats Panel sees no chunk for that demo. The Stats Panel always shows the initial bundle size.

## Data Models

```ts
type DeferBlockState = 'placeholder' | 'loading' | 'complete' | 'error';

interface ChunkRecord {
  key: string;                    // normalized path, e.g. "chunk-X7K2.js"
  kind: 'initial' | 'deferred';
  status: 'downloading' | 'done' | 'failed';
  startedAt: number | null;       // ms, performance.now() timeline
  endedAt: number | null;
  bytesReceived: number;          // running count while downloading
  totalBytes: number | null;      // from content-length when known and uncompressed
  sizeBytes: number | null;       // final decoded size, null until done
  transferBytes: number | null;   // encodedBodySize if known
  compressed: boolean;
  prefetched: boolean;
  seenBy: ('sw' | 'perf')[];      // for dedup diagnostics
}

interface StatsState {
  records: Record<string, ChunkRecord>;      // key -> record, exactly one per file
  stateHistory: Record<string, { state: DeferBlockState; t: number }[]>; // per demo
}

type StatsEvent =
  | { source: 'sw';   msg: SwToPage }
  | { source: 'perf'; entry: { name: string; startTime: number; responseEnd: number;
                               decodedBodySize: number; encodedBodySize: number; transferSize: number } }
  | { source: 'state'; demoId: string; state: DeferBlockState; t: number };

interface StatsContext {
  manifest: ChunkManifest | null;
  baseHref: string;
  bootTime: number;               // first-render timestamp, used for classification without a manifest
}
```

Rules inside `reduce`:
- **Identity**: `key = normalizeUrl(url, baseHref)`. Events for the same key update one record.
- **Size**: `sizeBytes = sw end bytes` if a Service Worker end event exists, else `decodedBodySize || encodedBodySize || transferSize` from the Performance entry.
- **Classification**: `initial` if the key is in `manifest.initial`. Without a manifest, a file whose start time is before `bootTime` is `initial`, and other files are `deferred`.
- **Prefetched**: a deferred chunk is `prefetched` when its manifest `triggerLabel` contains `prefetch` and the owning demo's latest state at the chunk's end time is `placeholder`. The prefetch demos include an `@loading` block so this rule holds.
- **Failed**: a `fail` message sets `status = 'failed'` and leaves `sizeBytes` null; failed files do not count toward totals.
- **Totals** (derived): `total = Σ sizeBytes` over `done` records. `initialBytes` and `deferredBytes` are the sums for each `kind`.

Persisted browser state: `localStorage['defer-playground:delay']` holds the delay in ms. The broken-chunk selection lives only in memory and in the Service Worker config, and is cleared by reset.

## Error Handling

| Situation | Behavior |
|---|---|
| Browser has no service worker support | `SwBridgeService.supported = false`. The Stats Panel uses Performance entries only. A notice states that live progress, delay and failure simulation are unavailable and the Controls Bar disables those controls. |
| First visit, page not yet controlled | Banner: "Reload once to enable live tracking". Initial files still appear from Performance entries. |
| Service Worker registration fails (insecure context, bad path) | Same fallback as unsupported, with the error message shown in the notice. |
| `chunk-manifest.json` missing (for example `ng serve`) | `ChunkManifestService.manifest = null`. Raw file names are shown. "Break" toggles are disabled with the hint "Run `npm run demo` for named chunks". |
| Manifest_Script cannot find the metafile | Exit code 1 and a message naming the expected path. The npm script chain stops. |
| Chunk request returns 500 or the network fails | The `@defer` block renders `@error`. The record becomes `failed` and the panel shows a red badge. |
| Service Worker config lost after the worker was stopped | The worker restores the last config from Cache Storage on wake. The page re-sends config on startup and on `controllerchange`. |
| Compressed response (hosted environment) | Progress is indeterminate, with bytes counted shown. Final size is decoded bytes. |
| Duplicate reports of one file (Performance API and Service Worker) | Merged into one record by `key`. The total counts it once. |
| Unknown or out-of-order events (`progress` before `start`, `end` without `start`) | The reducer creates the record on first sight and keeps the earliest `startedAt`. It never throws. |
| Library animation fails inside a deferred component | The error is caught inside the wrapper and logged. The card still renders its static content. |

## Testing Strategy

**Runner and libraries.** The Angular CLI default unit-test runner (`ng test`) and `fast-check` for property-based tests. Each property test runs at least 100 iterations and carries the tag `Feature: angular-defer-playground, Property N: <title>`. Each design property below maps to exactly one property test.

**Property-based tests** cover the pure logic: the stats reducer, helpers, Service Worker core functions and the manifest builder.

**Example-based tests**
- Component tests with `TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual })` and `getDeferBlocks()` step each demo through placeholder, loading, complete and error. These also serve Requirement 17.6.
- Layout, Demo_Section structure, Controls_Bar and Stats_Panel rendering are tested as examples.
- Service Worker wiring (`install`, `activate`, `message`, registration, banner) is tested against fakes.
- `IntersectionObserver` is mocked for viewport demos. Hover, click and keydown are dispatched for the interaction demos. Fake timers cover `timer`, `@placeholder (minimum)` and `@loading (after; minimum)`.

**Integration and smoke tests**
- A fixture metafile test runs `build-manifest.mjs` and checks the output file and the exit code when the metafile is missing.
- A build smoke check runs after `ng build --stats-json` and verifies that the manifest lists a chunk for every correctly deferred demo and no chunk for `pit-barrel`, `pit-ngmodule`, `pit-outside` and `pit-viewchild` host components.
- Lint, `ng test` and the production build must pass.

**Manual browser checks** (not automatable): sticky panel, bottom-bar behavior on small screens, animations, `prefers-reduced-motion`, viewport demos requiring scroll, first-visit banner, end-to-end `@error` with a broken chunk and delayed `@loading`, and deployed behavior on a static host.

### Requirement coverage

| Requirement | Covered by |
|---|---|
| 1 Layout | `LayoutShell`; component examples; manual responsive check |
| 2 Stats panel | `StatsPanel`, `reduce`; Properties 1, 2, 3, 4, 5, 6 |
| 3 Initial load stats | `ChunkStatsService`; Properties 1, 2, 5; examples for Performance API usage |
| 4 Service Worker tracking | `SwBridgeService`, Service Worker core; Properties 7, 8 |
| 5 Controls | `ControlsBar`, Service Worker core; Properties 9, 10, 11 |
| 6 Manifest | `Manifest_Script`, `buildManifest`; Properties 6, 12 |
| 7 Demo section | `DemoSection`, `DeferStateService`; Property 13 |
| 8 Sub-blocks | Basics demos; Manual defer component tests |
| 9 Triggers | Trigger demos; Property 14 |
| 10 Viewport and when | Viewport and when demos; Property 15 |
| 11 Prefetch | Prefetch demos; Property 4 |
| 12 Nested | Nested demos, waterfall; Property 5 |
| 13 Pitfalls | Pitfall hosts; build smoke check |
| 14 Advanced | Advanced demos and info cards; example tests |
| 15 Animation | CSS and library animations; Property 16; manual checks |
| 16 Heavy components | `heavy/` folder and adapters; build smoke check |
| 17 Build, run, docs | `package.json` scripts, README; example checks |
| 18 Static hosting | Build output, `resolveAsset`; Property 17; deployment README |

## Correctness Properties

*A property is a characteristic that should hold across all valid executions of the system. It is a formal statement of what the system must do, and it links the requirements to automated verification.*

### Property 1: Totals count each file once

*For any* sequence of Service Worker and Performance API events in any order, in which some files are reported more than once, the state SHALL contain exactly one record per distinct normalized file, and `total` SHALL equal the sum of `sizeBytes` over the records with status `done`.

**Validates: Requirements 2.1, 2.4, 3.4**

### Property 2: Initial plus deferred equals total

*For any* reduced state and any manifest, `initialBytes + deferredBytes` SHALL equal `total`, and every `done` record SHALL be classified as exactly one of `initial` or `deferred`. Files listed in `manifest.initial` SHALL be `initial`.

**Validates: Requirements 2.5, 3.5, 13.7**

### Property 3: Progress is bounded and monotonic

*For any* non-decreasing series of byte counts and any total (or an unknown or compressed total), `progressPercent` SHALL return `null` or a value in the range 0 to 100, and the returned values SHALL not decrease as the byte count grows.

**Validates: Requirements 2.3**

### Property 4: Prefetched label rule

*For any* chunk end event and any demo state history, the chunk SHALL be marked `prefetched` if and only if its manifest trigger label contains `prefetch` and the owning demo's latest state at the end time is `placeholder`.

**Validates: Requirements 2.6, 11.4**

### Property 5: Downloads are ordered by start time

*For any* set of chunk records delivered in any order, the derived file list and waterfall SHALL be sorted by `startedAt`, and every waterfall bar SHALL have `end >= start` and lie within the overall time span.

**Validates: Requirements 12.3, 12.4**

### Property 6: Display name resolution

*For any* file name and any manifest, `displayName` SHALL return the manifest component name as primary and the file name as secondary when an entry exists. Otherwise it SHALL return the file name as primary and `null` as secondary.

**Validates: Requirements 2.2, 6.3, 6.4**

### Property 7: Service Worker stream accounting

*For any* response body split into any sequence of byte chunks, `countingStream` SHALL emit the bytes unchanged, its progress values SHALL never decrease, and the final progress value and the `end` event byte count SHALL equal the total number of bytes in the body.

**Validates: Requirements 4.3, 4.4**

### Property 8: Interception only for same-origin JavaScript

*For any* request URL, origin and scope, `shouldIntercept` SHALL return true if and only if the URL has the same origin, lies under the scope path, and its path ends with `.js`. All other requests SHALL pass through.

**Validates: Requirements 4.8**

### Property 9: Delay is applied before delivery

*For any* configured delay between 0 and 5000 ms and a fake clock, the Service Worker response for an intercepted request SHALL not resolve before the delay has elapsed and SHALL resolve once the delay has elapsed.

**Validates: Requirements 5.3**

### Property 10: Broken chunks answer 500

*For any* set of broken URLs and any intercepted request URL, `buildResponse` SHALL return an HTTP 500 response if and only if the normalized request URL is in the broken set. Otherwise it SHALL return the fetched response.

**Validates: Requirements 5.5**

### Property 11: Reset preserves delay and clears the rest

*For any* control state and stats state, the reset function SHALL return a state with empty statistics and an empty broken set, and with the delay value unchanged.

**Validates: Requirements 5.6, 5.7**

### Property 12: Manifest covers every deferred chunk

*For any* generated metafile with N dynamic-import chunks, each containing exactly one annotated component input, `buildManifest` SHALL produce exactly N `component` entries, each with the annotated component name, section, and trigger label. The `initial` list SHALL be disjoint from the chunk keys.

**Validates: Requirements 6.1, 6.2**

### Property 13: Latest reported state wins

*For any* sequence of state reports for a demo, `DeferStateService.current(demoId)` SHALL equal the last reported state, and reports for other demos SHALL not change it.

**Validates: Requirements 7.4**

### Property 14: Countdown fraction

*For any* non-negative elapsed time and positive duration, `remainingFraction` SHALL be within 0 to 1, SHALL not increase as elapsed time grows, and SHALL be 0 when elapsed time is at or beyond the duration.

**Validates: Requirements 9.7**

### Property 15: Root margin round trip

*For any* margin with each side given in pixels or percent and any CSS shorthand form (one to four values), `parseRootMargin(formatRootMargin(m))` SHALL equal `m`, and parsing a shorthand string SHALL expand it to four sides following CSS rules.

**Validates: Requirements 10.6**

### Property 16: Count-up interpolation

*For any* `from`, `to` and progress `p` in 0 to 1, `countUp(from, to, p)` SHALL lie between `from` and `to`, SHALL equal `from` at `p = 0` and `to` at `p = 1`, and SHALL be monotonic in `p`.

**Validates: Requirements 15.4**

### Property 17: Asset path resolution

*For any* base href (with or without a trailing slash) and any file name, `resolveAsset` SHALL return a path that starts with the normalized base, ends with the file name, and contains no duplicated slash at the join.

**Validates: Requirements 18.2**
