# R57-T008 Baseline Observation

**Task:** Keep fixture text as text (Issue #8)  
**Lesson:** `08 - Fun with HTML5 Canvas`  
**Branch:** `R57-T008`

## Environment Versions

- **Node:** `v26.14.0`
- **npm:** `11.21.3`
- **Playwright:** `1.65.2`
- **Chromium:** `159.0.8154.6`

## Original Canvas Files (Unmodified)

Both original lesson files were inspected and tested over a local HTTP server in headless Chromium prior to adding the companion page. Neither file was modified.

### `08 - Fun with HTML5 Canvas/index-START.html`

- **Title:** `HTML5 Canvas`
- **DOM structure:** Contains `<canvas id="draw" width="800" height="800"></canvas>` and an empty `<script>` tag.
- **Interactive controls:** `0` (`input`, `textarea`, `button` count = 0).
- **Canvas drawing behavior:** Simulated pointer drag (`mousedown` -> `mousemove` -> `mouseup`) produced no drawn pixels (`hasDrawnPixels: false`), as expected for the starter file.
- **Page errors:** `[]` (none).

### `08 - Fun with HTML5 Canvas/index-FINISHED.html`

- **Title:** `HTML5 Canvas`
- **DOM structure:** Contains `<canvas id="draw" width="800" height="800"></canvas>`, resized at runtime to `window.innerWidth` x `window.innerHeight` (`1280` x `720` in the default Playwright viewport).
- **Interactive controls:** `0` (`input`, `textarea`, `button` count = 0).
- **Canvas drawing behavior:** Simulated pointer drag (`mousedown` -> `mousemove` -> `mouseup`) drew colored stroke pixels onto the 2D canvas (`hasDrawnPixels: true`).
- **Page errors:** `[]` (none).

## Gap & Scope Decision

Because neither `index-START.html` nor `index-FINISHED.html` contains any text input or text rendering surface, an isolated companion page (`08 - Fun with HTML5 Canvas/safe-text.html`) was created to demonstrate and regression-test safe plain-text rendering via `textContent` without altering the original Canvas lesson behavior.
