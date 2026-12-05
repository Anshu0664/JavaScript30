# 30 - Whack A Mole

Starter files and completed solution for Day 30 of JavaScript30.

## Running Locally

Serve this folder with any static HTTP server (or open `index-START.html` directly in a browser), for example:

```bash
python3 -m http.server 8000 --directory "30 - Whack A Mole"
```

Then open `http://localhost:8000/index-START.html`.

## Keyboard Accessibility Test (`R57-T001`)

`tests/course/r57-t001.mjs` verifies:
- `Tab` / `Shift+Tab` keyboard navigation between the skip link and `Start!` button
- Visible `:focus-visible` outlines on the skip link and `Start!` button
- Skip-link activation (`Enter` moves focus to `#main-content`)
- `Start!` button `Enter` / `Space` activation without `ReferenceError` or fake game state
- Preservation of the starter DOM and CSS (`.game` flex and `flex-wrap: wrap`, `.hole` `overflow: hidden`, `.mole` `position: absolute`, `top: 100%`, `transition: all 0.4s`, and `.hole.up .mole` `top: 0px`)
- Zero unexpected `pageerror` events

Prerequisites: Node.js (`>=18`) and the `playwright` npm package with a Chromium browser installed (verified with Node.js `v26.14.0` and Playwright `1.65.2`).

Run from the repository root:

```bash
node tests/course/r57-t001.mjs
```
