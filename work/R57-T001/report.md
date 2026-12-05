# R57-T001 Report: Keyboard Accessibility Testing for `30 - Whack A Mole/index-START.html`

## Tool Versions & Environment

Checked on 2026-12-04:
- **Node.js:** `v26.14.0` (`/usr/local/bin/node`)
- **npm:** `11.21.3` (`/usr/local/bin/npm`)
- **Playwright:** `1.65.2` (headless Chromium)

## Baseline Observations (Before Changes — Original `master` in Chrome)

The unmodified `master` version was served locally from `/tmp/JavaScript30-baseline` using `python3 -m http.server 8001` and tested manually in Chrome on 2026-12-05.

| Input / Action | Expected accessible behavior | Actual baseline observation |
|---|---|---|
| Press `Tab` once after refreshing | Keyboard focus should move to the Start button and be visible | Start button received focus; a blue outline appeared around it |
| Press `Tab` a second time | Focus should move to the next focusable page element, if one exists | Focus moved to the browser address bar; no second focusable page element was observed |
| Check focus visibility | Focus indicator should be clearly visible | Blue outline was visible around the Start button |
| Focus Start and press `Enter` | The button should activate | No visible action occurred |
| Focus Start and press `Space` | The button should activate | No visible action occurred |

**Additional baseline findings:**

- **Skip link / landmarks:** No skip-to-content link and no `<main>` landmark.
- **Game state:** Incomplete static starter demo; the original page did not visibly start the game when the Start button was activated.
- **Console:** JavaScript console errors were not checked during this manual baseline test.
- **Browser version:** Not recorded.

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
