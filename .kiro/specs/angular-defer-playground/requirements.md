# Requirements Document

## Introduction

The Angular Defer Playground is a new single-page Angular 22 application (standalone components, zoneless change detection, esbuild application builder) that teaches the `@defer` template feature described at https://angular.dev/guide/templates/defer. The intended reader is a developer who knows Angular but has never used `@defer`.

The page has two columns. The left column is a learning path of live, interactive demos, one for every feature in the official documentation. The right column is a sticky Stats Panel that shows the total size of downloaded JavaScript, the chunk currently downloading with its size, and the list of downloaded files. The list is populated on first load and updates as the user interacts with the demos.

A Service Worker observes chunk requests so the app can report download progress, add an artificial network delay, and simulate chunk failures. This keeps the application fully static so it can be deployed to a free static host. Animations (CSS plus libraries bundled inside deferred components) explain the lifecycle visually and add realistic weight to the deferred chunks.

## Glossary

- **Playground_App**: The Angular application as a whole.
- **Layout_Shell**: The root component that renders the two columns.
- **Demo_Column**: The left, scrollable column that contains the Demo_Sections.
- **Stats_Panel**: The right, sticky column that shows download statistics.
- **Demo_Section**: A left-column component that explains one `@defer` concept and contains a live demo, a code snippet, a "What to notice" note, and a Lifecycle_Stepper.
- **Deferred_Chunk**: A separate JavaScript file produced by the build for the content of a `@defer` block.
- **Initial_Bundle**: The set of JavaScript files the browser downloads before any Deferred_Chunk is requested (for example main and polyfills).
- **Heavy_Component**: A standalone component deliberately built on a large third-party library so its Deferred_Chunk size is visible.
- **Service_Worker**: The script `defer-sw.js` that intercepts same-origin JavaScript requests.
- **Chunk_Stats_Service**: The Angular service that merges Service_Worker events and Performance API entries into signals consumed by the Stats_Panel.
- **Controls_Bar**: The UI that holds the network delay slider, per-chunk "break" toggles, and the reset button.
- **Chunk_Manifest**: The generated file `chunk-manifest.json` that maps a chunk file name to a component name, a Demo_Section, and a trigger label.
- **Manifest_Script**: The Node script `scripts/build-manifest.mjs` that generates the Chunk_Manifest from the build metafile.
- **Defer_State_Service**: The Angular service that records the current lifecycle state (placeholder, loading, complete, error) of each Demo_Section.
- **Defer_State_Directive**: The small eagerly loaded directive `[deferState]` that reports a lifecycle state to the Defer_State_Service.
- **Lifecycle_Stepper**: The animated component inside a Demo_Section that highlights the current lifecycle state.
- **Trigger_Visual**: An animated element that illustrates how a specific trigger works (for example a countdown ring or an intersection line).
- **Custom_Idle_Service**: The demo implementation of `IdleService` registered with `provideIdleServiceWith`.
- **Test_Suite**: The unit and component tests run with `ng test`.

## Requirements

### Requirement 1: Two-column page layout

**User Story:** As a learner, I want the demos and the download statistics visible side by side, so that I can see the effect of each interaction immediately.

#### Acceptance Criteria

1. THE Layout_Shell SHALL render the Demo_Column on the left and the Stats_Panel on the right.
2. THE Demo_Column SHALL scroll vertically as a single page containing all Demo_Sections in learning order.
3. WHILE the user scrolls the Demo_Column, THE Stats_Panel SHALL remain visible in the viewport.
   - IF the Stats_Panel becomes hidden while the user scrolls the Demo_Column, THEN THE Layout_Shell SHALL restore the Stats_Panel to the viewport.
4. WHILE the viewport width is below the small-screen breakpoint, THE Layout_Shell SHALL present the Stats_Panel as a collapsible bar fixed to the bottom of the viewport.
5. THE Layout_Shell SHALL order the Demo_Sections from basic concepts to advanced concepts.

### Requirement 2: Stats panel content

**User Story:** As a learner, I want to see what the browser has downloaded and what is downloading right now, so that I understand when `@defer` actually loads code.

#### Acceptance Criteria

1. THE Stats_Panel SHALL display the total size of all downloaded JavaScript files.
2. THE Stats_Panel SHALL display the list of downloaded files, each with its file name, its component name when known, and its size.
3. WHILE a chunk is downloading, THE Stats_Panel SHALL display the chunk name, its size, and a progress indicator.
4. WHEN a chunk download completes, THE Stats_Panel SHALL add the chunk to the downloaded files list and update the total size.
5. WHEN a chunk download completes, THE Stats_Panel SHALL show the Initial_Bundle size next to the combined size of all downloaded Deferred_Chunks.
6. WHEN a Deferred_Chunk is downloaded before its content is rendered, THE Stats_Panel SHALL label that chunk as "prefetched".
   - WHEN a chunk labeled "prefetched" is later rendered, THE Stats_Panel SHALL keep the "prefetched" label.
7. WHILE no chunk is downloading, THE Stats_Panel SHALL display an idle indicator in place of the current-chunk area.

### Requirement 3: Initial load statistics

**User Story:** As a learner, I want the files downloaded on first load to be listed, so that I can see the baseline before any deferred content loads.

#### Acceptance Criteria

1. WHEN the Playground_App finishes its first render, THE Stats_Panel SHALL list every JavaScript file the browser has already downloaded, including files downloaded before the Service_Worker took control.
2. THE Chunk_Stats_Service SHALL read already-completed resource entries with `performance.getEntriesByType('resource')`.
3. THE Chunk_Stats_Service SHALL subscribe to new resource entries with a `PerformanceObserver` configured with `buffered: true`.
4. WHEN the same file is reported by both the Performance API and the Service_Worker, THE Chunk_Stats_Service SHALL count the file only once in the total size.
   - WHEN the Performance API and the Service_Worker report different size values for the same file, THE Chunk_Stats_Service SHALL use the size reported by the Performance API.
5. THE Stats_Panel SHALL mark the files in the Initial_Bundle as "initial" to distinguish them from Deferred_Chunks.

### Requirement 4: Service Worker download tracking

**User Story:** As a learner, I want to see a chunk while it is still downloading, so that the loading phase of `@defer` is visible.

#### Acceptance Criteria

1. WHEN the Playground_App starts in a browser that supports service workers, THE Playground_App SHALL register the Service_Worker.
2. WHEN the Service_Worker intercepts a same-origin JavaScript request, THE Service_Worker SHALL send a start event containing the URL to the page.
3. WHILE a response body is streaming, THE Service_Worker SHALL send progress events containing the number of bytes received.
4. WHEN a response body finishes streaming, THE Service_Worker SHALL send an end event containing the URL, the total bytes, and the duration.
5. WHEN the Service_Worker is installed, THE Service_Worker SHALL call `clients.claim()` so it controls the current page after activation.
6. IF the page is not yet controlled by the Service_Worker on first visit, THEN THE Playground_App SHALL display a banner that asks the user to reload once to enable live tracking.
7. IF the browser does not support service workers, THEN THE Playground_App SHALL fall back to Performance API entries and SHALL display a notice that live progress, delay, and failure simulation are unavailable.
8. THE Service_Worker SHALL pass through all non-JavaScript requests without modification.

### Requirement 5: Network simulation controls

**User Story:** As a learner, I want to slow down or break chunk loading, so that I can see the `@loading` and `@error` states.

#### Acceptance Criteria

1. THE Controls_Bar SHALL provide a network delay slider with a range from 0 to 5 seconds.
2. WHEN the user changes the delay value, THE Controls_Bar SHALL send the new value to the Service_Worker.
3. WHEN the Service_Worker intercepts a JavaScript chunk request while a delay is set, THE Service_Worker SHALL wait for the configured delay before delivering the response.
4. THE Controls_Bar SHALL provide a "break this chunk" toggle for each Heavy_Component chunk.
5. IF a chunk is marked as broken, THEN THE Service_Worker SHALL answer requests for that chunk with an HTTP 500 response.
6. WHEN the user activates the reset button, THE Playground_App SHALL clear the recorded statistics, clear the broken-chunk selection, and reload the page.
   - WHEN the user activates the reset button, THE Playground_App SHALL reload the page only after the Service_Worker confirms that the broken-chunk selection is cleared.
7. WHEN the user activates the reset button, THE Playground_App SHALL preserve the configured delay value.
8. THE Controls_Bar SHALL show the current delay value and the list of chunks currently marked as broken.

### Requirement 6: Chunk manifest and naming

**User Story:** As a learner, I want chunks shown with component names instead of hashed file names, so that I can connect each download to the demo that caused it.

#### Acceptance Criteria

1. WHEN the production build completes, THE Manifest_Script SHALL read the build metafile and write the Chunk_Manifest.
2. THE Chunk_Manifest SHALL map each Deferred_Chunk file name to a component name, a Demo_Section identifier, and a trigger label.
3. WHEN the Stats_Panel displays a chunk that has a Chunk_Manifest entry, THE Stats_Panel SHALL show the component name and the raw file name.
4. IF a chunk has no Chunk_Manifest entry or the Chunk_Manifest is unavailable, THEN THE Stats_Panel SHALL show the raw file name only.
5. IF the build metafile is missing, THEN THE Manifest_Script SHALL exit with a non-zero status and a message that names the missing file.
6. THE Manifest_Script SHALL be runnable through an npm script chained after the production build.

### Requirement 7: Demo section structure

**User Story:** As a learner, I want every demo to explain itself, so that I can understand it without prior `@defer` knowledge.

#### Acceptance Criteria

1. THE Demo_Section SHALL display a title, a plain-language explanation, the template code snippet that produces the demo, and the live demo.
2. THE Demo_Section SHALL display a "What to notice" note describing what to look for in the demo and in the Stats_Panel.
3. THE Demo_Section SHALL display a Lifecycle_Stepper showing the states placeholder, loading, complete, and error.
4. WHEN the Defer_State_Service receives a new state for a Demo_Section, THE Lifecycle_Stepper SHALL highlight that state.
   - WHEN the Defer_State_Service receives states in any order, including a state from a destroyed defer block instance, THE Lifecycle_Stepper SHALL highlight the most recently received state.
5. THE Playground_App SHALL report states by placing the Defer_State_Directive in the placeholder, loading, error, and main blocks of each demo.
6. WHEN the user activates the "Reset this demo" control, THE Demo_Section SHALL destroy and re-create its `@defer` block so the demo can run again.
7. THE Demo_Section SHALL state that the content of `@placeholder`, `@loading`, and `@error` blocks is loaded eagerly with the Initial_Bundle.

### Requirement 8: Sub-block demos

**User Story:** As a learner, I want to see each sub-block of `@defer`, so that I know how to handle every stage of deferred loading.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo of a basic `@defer` block that uses the default idle trigger.
2. THE Playground_App SHALL include a demo of `@placeholder` content that is shown before the trigger fires.
3. THE Playground_App SHALL include a demo of `@placeholder (minimum 500ms)` that shows the placeholder for at least the minimum time when the chunk loads quickly.
4. THE Playground_App SHALL include a demo of `@loading` content that replaces the placeholder once loading starts.
5. THE Playground_App SHALL include a demo of `@loading (after 100ms; minimum 1s)` that shows the effect of both parameters.
6. THE Playground_App SHALL include a demo of `@error` content that is shown when the chunk fails to load.
7. WHEN the user marks the chunk as broken and triggers the demo, THE Playground_App SHALL render the `@error` content.

### Requirement 9: Event trigger demos

**User Story:** As a learner, I want to try every `on` trigger, so that I know which one fits each situation.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo for each of the triggers `immediate`, `timer`, `idle`, `interaction`, and `hover`.
2. THE Playground_App SHALL include a demo of `idle` with a timeout argument, such as `on idle(500)`.
3. THE Playground_App SHALL include a demo of `timer` with a duration argument, such as `on timer(2s)`.
4. THE Playground_App SHALL include a demo of `interaction` and a demo of `hover`, each in an implicit placeholder variant and a template reference variable variant.
5. WHEN the `interaction` trigger is used, THE Playground_App SHALL load the deferred content after a click or keydown on the trigger element.
6. WHEN the `hover` trigger is used, THE Playground_App SHALL load the deferred content after a mouseover or focusin on the trigger element.
7. WHILE a `timer` demo is waiting, THE Trigger_Visual SHALL show a countdown ring that reflects the remaining time.
8. WHILE an `idle` demo is waiting, THE Trigger_Visual SHALL show a busy-to-idle indicator.
9. THE Demo_Section for implicit triggers SHALL state that the placeholder must have a single root element.

### Requirement 10: Viewport and when demos

**User Story:** As a learner, I want to see scroll-based and condition-based loading, so that I can defer content that is off-screen or conditional.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo of `on viewport` that watches the placeholder.
2. THE Playground_App SHALL include a demo of `on viewport(ref)` that watches a template reference variable.
3. THE Playground_App SHALL include a demo of `on viewport` with an options object that sets `rootMargin`, `threshold`, and `scrollMargin`.
4. THE Demo_Column SHALL place the viewport demos below the initial viewport so that scrolling is required to trigger them.
5. WHEN the watched element enters the viewport, THE Playground_App SHALL load the deferred content.
6. WHILE the options-object viewport demo is visible, THE Trigger_Visual SHALL show an intersection line that reflects the configured `rootMargin`.
7. THE Playground_App SHALL include a demo of `when condition` with a toggle that sets the condition.
8. WHEN the `when` condition becomes truthy, THE Playground_App SHALL load and render the deferred content.
9. WHEN the `when` condition returns to a falsy value after the content has rendered, THE Playground_App SHALL keep the deferred content rendered.
10. THE `when` Demo_Section SHALL state that the trigger is a one-time operation.

### Requirement 11: Prefetch and multiple triggers

**User Story:** As a learner, I want to see how prefetching and combined triggers work, so that I can make deferred content feel instant.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo of `@defer (on interaction; prefetch on idle)`.
2. THE Playground_App SHALL include a demo of prefetch with an idle timeout, such as `prefetch on idle(500)`.
3. THE Playground_App SHALL include a demo of a prefetch trigger that differs from the main trigger, such as `prefetch on hover`.
4. WHEN the prefetch trigger fires before the main trigger, THE Stats_Panel SHALL show the chunk as downloaded while the demo still shows the placeholder.
5. WHEN the main trigger fires after the chunk was prefetched, THE Playground_App SHALL render the deferred content without starting a new download.
6. THE Playground_App SHALL include a demo of multiple triggers separated by semicolons that loads the content when any one trigger fires.

### Requirement 12: Nested defer demo

**User Story:** As a learner, I want to see why nested `@defer` blocks should use different triggers, so that I can avoid cascading requests.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo of nested `@defer` blocks that use the same trigger.
2. THE Playground_App SHALL include a demo of nested `@defer` blocks that use different triggers.
3. WHEN the nested demos run, THE Stats_Panel SHALL show the order and start times of the chunk downloads.
4. THE Playground_App SHALL display a request waterfall in the nested demo that shows the cascading downloads for the same-trigger case and the separated downloads for the different-trigger case.
5. THE nested Demo_Section SHALL state the best practice of using different triggers for nested blocks.

### Requirement 13: Pitfalls demo

**User Story:** As a learner, I want to see when `@defer` does not split code, so that I can avoid common mistakes.

#### Acceptance Criteria

1. THE Playground_App SHALL include a card where a component imported through a barrel file is used in a `@defer` block.
2. THE Playground_App SHALL include a card where a component imported directly from its own file is used in a `@defer` block.
3. THE Playground_App SHALL include a card where a non-standalone NgModule-based dependency is used in a `@defer` block.
4. THE Playground_App SHALL include a card where a deferred component is also referenced outside the `@defer` block in the same file.
5. THE Playground_App SHALL include a card where a deferred component is also referenced through a `ViewChild` query.
6. WHEN a pitfall card is triggered, THE Stats_Panel SHALL show that no separate Deferred_Chunk was downloaded for the eagerly loaded dependency.
7. THE Stats_Panel SHALL show the Initial_Bundle size so the user can see that eagerly loaded dependencies are included in it.
8. THE Demo_Section for pitfalls SHALL explain the cause of each eager loading case in plain language.

### Requirement 14: Advanced and informational sections

**User Story:** As a learner, I want the remaining documented topics covered, so that the playground is complete.

#### Acceptance Criteria

1. THE Playground_App SHALL include a demo that registers a Custom_Idle_Service with `provideIdleServiceWith`.
2. WHEN the user enables the Custom_Idle_Service demo, THE Playground_App SHALL show that idle scheduling goes through the Custom_Idle_Service.
3. THE Playground_App SHALL include a demo that wraps a `@defer` block in an element with `aria-live="polite"` and `aria-atomic="true"`.
4. THE Playground_App SHALL include an information card about layout shift that explains why visible-on-load content should not be deferred.
5. THE Playground_App SHALL include an information card about server-side rendering that states a `@defer` block renders its `@placeholder` on the server.
6. THE Playground_App SHALL include an information card about hot module replacement that states HMR loads all defer chunks eagerly and that the app must run with `--no-hmr`.
7. THE Playground_App SHALL include a testing card that links to a spec in the repository using `DeferBlockBehavior.Manual`.
8. THE Playground_App SHALL include an information card about NgModule compatibility.

### Requirement 15: Animation

**User Story:** As a learner, I want animated visuals, so that the lifecycle and downloads are easier to understand.

#### Acceptance Criteria

1. WHEN a Heavy_Component is rendered, THE Heavy_Component SHALL play an animation that uses its bundled library.
2. WHEN the state of a Demo_Section changes, THE Lifecycle_Stepper SHALL animate the transition to the new state.
3. WHEN a chunk download completes, THE Stats_Panel SHALL animate the chunk entering the downloaded files list.
4. WHEN the total size changes, THE Stats_Panel SHALL animate the displayed value counting from the old value to the new value.
5. THE Playground_App SHALL implement animations that are not part of a Heavy_Component with CSS transitions and keyframes.
6. WHERE the user has enabled the `prefers-reduced-motion` setting, THE Playground_App SHALL disable non-essential animations.
7. THE Playground_App SHALL state in the placeholder and loading demos that animation code placed in `@placeholder` or `@loading` is part of the Initial_Bundle.

### Requirement 16: Heavy components

**User Story:** As a learner, I want deferred chunks with clearly different sizes, so that the savings from `@defer` are visible.

#### Acceptance Criteria

1. THE Playground_App SHALL include Heavy_Components built on Chart.js, GSAP, lottie-web, canvas-confetti, and marked.
2. THE Playground_App SHALL implement each Heavy_Component as a standalone component.
3. THE Playground_App SHALL import each Heavy_Component directly from its own file.
4. WHERE two Heavy_Components share a library, THE Demo_Section SHALL explain that the shared library goes into a shared chunk.
5. THE Playground_App SHALL NOT reference a Heavy_Component outside a `@defer` block except in the pitfall cards that demonstrate eager loading.

### Requirement 17: Build, run, and documentation

**User Story:** As a solo developer, I want simple commands and documentation, so that I can run, understand, and extend the project later.

#### Acceptance Criteria

1. THE Playground_App SHALL provide an npm `start` script that runs `ng serve --no-hmr`.
2. THE Playground_App SHALL provide an npm script that runs the production build, the Manifest_Script, and a local static server.
3. THE Playground_App SHALL document the required Node.js version in the README.
4. THE README SHALL explain what the Service_Worker does and why `--no-hmr` is required.
5. THE README SHALL list the Demo_Sections in learning order.
6. THE Test_Suite SHALL include a spec that uses `DeferBlockBehavior.Manual` to step through placeholder, loading, and complete states.
7. THE Playground_App SHALL pass the lint script and the production build without errors.

### Requirement 18: Static hosting deployment

**User Story:** As a solo developer, I want to deploy to a free static host, so that I can share the playground at no cost.

#### Acceptance Criteria

1. THE Playground_App SHALL build to static files that need no server-side code.
2. THE Playground_App SHALL resolve the Service_Worker path and Chunk_Manifest path relative to the configured base href.
3. THE Playground_App SHALL provide deployment instructions for Cloudflare Pages, Netlify, and GitHub Pages.
4. WHERE the app is deployed to GitHub Pages, THE deployment instructions SHALL describe the `--base-href` option and the `404.html` copy of `index.html`.
5. THE deployment instructions SHALL state that a secure context (HTTPS or localhost) is required for the Service_Worker.
