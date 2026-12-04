nano work/R57-T001/report.mdnano work/R57-T001/report.mdnano work/R57-T001/report.mdnano work/R57-T001/report.md# R57-T001 Report: Keyboard Accessibility Testing for `30 - Whack A Mole/index-START.html`

## Tool Versions & Environment

Checked on 2026-12-04:
- **Node.js:** `v26.14.0` (`/usr/local/bin/node`)
- **npm:** `11.21.3` (`/usr/local/bin/npm`)
- **Playwright:** `1.65.2` (headless Chromium)

## Baseline Observations (Before Changes — Static Inspection Only)

*Note: No automated browser test was executed against the unmodified starter files; the baseline below was established by inspecting `30 - Whack A Mole/index-START.html` and `30 - Whack A Mole/style.css`.*

- **Skip link / landmarks:** No skip-to-content link and no `<main>` landmark.
- **Tab navigation:** Only `<button onClick="startGame()">Start!</button>` was focusable. The 6 `.hole` and 6 `.mole` `<div>` elements were non-focusable (`tabIndex === -1`).
- **Focus visibility:** `style.css` defined no `:focus` or `:focus-visible` rules, leaving `Start!` with only the browser default outline against `#ffc600`.
- **Start button activation (`Enter` / `Space`):** `startGame()` was not defined in the inline `<script>`, so activating `Start!` would throw `ReferenceError: startGame is not defined`.
- **Game state:** Incomplete static starter demo; `.mole` elements are hidden at `top: 100%` inside `.hole { overflow: hidden; }` and never pop up.

## Changes Made

1. **`30 - Whack A Mole/index-START.html`**
   - Added `<a href="#main-content" class="skip-link">Skip to main content</a>` as the first element in `<body>`.
   - Wrapped `<h1>`, `<button>`, status element, and `.game` in `<main id="main-content" tabindex="-1">`.
   - Added `type="button"` to `<button type="button" onClick="startGame()">Start!</button>` (without `aria-pressed`).
   - Added `<p class="demo-status" id="demo-status" role="status" aria-live="polite"></p>` and a minimal `startGame()` handler that honestly reports `"Starter demo: startGame() is not implemented yet."` without creating fake game state.
2. **`30 - Whack A Mole/style.css`**
   - Preserved all existing layout, `.hole`, `.mole`, `.hole.up .mole`, and `#ffc600` background rules unchanged.
   - Added `.skip-link` (off-screen until `:focus` / `:focus-visible`) and high-contrast `:focus-visible` outlines for `button` and `#main-content`.
   - Added `.demo-status:empty { display: none; }` so initial layout is unchanged on load.
3. **`tests/course/r57-t001.mjs`**
   - Created standalone Playwright `.mjs` script with an embedded static HTTP server, fresh browser contexts (`withFreshPage`), `pageerror` tracking, and `try/finally` cleanup that awaits `server.close()`, closes the server even if `browser.close()` fails, and preserves non-zero exit status on failure.
   - Added CSS preservation assertions for `.game` (`display: flex`, `flex-wrap: wrap`, `600px × 400px`), `.hole` (`overflow: hidden`), `.mole` (`position: absolute`, `top` matching hole height, `transition: all 0.4s`), and `.hole.up .mole` (`top: 0px`).
4. **`30 - Whack A Mole/README.md`**
   - Documented local static serving and the `node tests/course/r57-t001.mjs` test command.

## Final Test Results (Executed After All Edits)

- **Command:** `node tests/course/r57-t001.mjs`
- **Exit Code:** `0`
- **Output:**
  ```text
  PASS: tests/course/r57-t001.mjs (all assertions passed)
  ```
- **Verified Behaviors:**
  - Zero `pageerror` events across all three fresh browser contexts.
  - Original DOM structure (`6` `.hole`s, `6` `.mole`s with `tabIndex === -1`, initial `.score` of `'0'`) and CSS (`#ffc600`, `.game` flex/wrap `600px × 400px`, `.mole` `absolute`/`100%`/`all 0.4s`, `.hole.up .mole` `top: 0px`) preserved.
  - `Tab` / `Shift+Tab` navigation between `.skip-link` and `Start!` button, visible `:focus-visible` outlines, skip-link `Enter` -> `#main-content`, and `Start!` `Enter` / `Space` -> honest starter-demo status message.
## Test Inputs and Expected vs Actual Results

| Input / Action | Expected Result | Actual Result |
|---|---|---|
| Press `Tab` once | Focus moves to skip link; focus is visible | PASS |
| Press `Tab` again | Focus moves to Start button; focus is visible | PASS |
| Press `Shift+Tab` | Focus returns to skip link | PASS |
| Press `Enter` on skip link | Focus moves to main content | PASS |
| Press `Enter` on Start button | Status message appears without a page error | PASS |
| Press `Space` on Start button | Status message appears without a page error | PASS |
| Add `.up` to a hole | Mole moves to `top: 0px` | PASS |

**Unexpected page errors:** 0

**Test command:** `node tests/course/r57-t001.mjs`

**Exit code:** `0`
