# 08 - Fun with HTML5 Canvas

## Original Canvas Lesson

This folder contains the original JavaScript30 Lesson 08 files:

- `index-START.html`: Starter template with an empty `<canvas id="draw" width="800" height="800"></canvas>` and no drawing script.
- `index-FINISHED.html`: Completed HTML5 2D Canvas drawing app that resizes the canvas to the viewport and draws smooth, rainbow-hued strokes (`hsl(hue, 100%, 50%)`) with oscillating `lineWidth` on `mousedown` / `mousemove` / `mouseup` / `mouseout`.

Neither `index-START.html` nor `index-FINISHED.html` accepts or renders user text input.

## Why `safe-text.html` Was Added

For coursework task **R57-T008** (Issue #8: *Keep fixture text as text*), an isolated companion page [`safe-text.html`](./safe-text.html) was added to demonstrate safe plain-text rendering without altering the original Canvas lesson files.

## How Safe Text Rendering Works

`safe-text.html` provides:

1. An accessible `<form>` with a labeled `<input id="text-input" type="text">` and `<button id="render-btn" type="submit">`.
2. A dedicated output region (`<div id="output" role="region" aria-live="polite">`) and status message (`<p id="status" role="status" aria-live="polite">`).
3. A clear notice explaining that all input is displayed strictly as plain text.
4. Rendering via `output.textContent = value` (never `innerHTML`), so HTML payloads such as `<img src=x onerror=alert(1)>` and Markdown-like strings such as `[image](https://github.com/S-AI-Final-Projects-SMRU/JavaScript30/issues/x)` are displayed literally and never parsed into DOM elements or executed.

## How to Run the Example

Serve the repository over HTTP from the repository root (for example, using Python or Node):

```bash
python3 -m http.server 8000
```

Then open:

```text
http://127.0.0.1:8000/08%20-%20Fun%20with%20HTML5%20Canvas/safe-text.html
```

## How to Run the Regression Test

From the repository root, run:

```bash
node tests/course/r57-t008.mjs
```

Or via npm:

```bash
npm run test:r57-t008
```

The Playwright + Chromium regression test starts an ephemeral local HTTP server, opens a fresh browser context, verifies literal rendering of both required fixtures, checks normal text, empty input, keyboard accessibility, and absence of injected elements, dialogs, or page errors, and writes machine-readable results to `work/R57-T008/results.json`.
