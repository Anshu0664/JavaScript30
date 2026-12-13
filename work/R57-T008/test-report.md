# R57-T008 Test Report

**Task:** Keep fixture text as text (Issue #8)  
**Target:** `08 - Fun with HTML5 Canvas/safe-text.html`  
**Test Script:** `tests/course/r57-t008.mjs` (`npm run test:r57-t008`)  
**Machine-Readable Results:** `work/R57-T008/results.json`

## Environment Versions

- **Node:** `v26.14.0`
- **npm:** `11.21.3`
- **Playwright:** `1.65.2`
- **Chromium:** `159.0.8154.6`

## Execution Summary

- **Command:** `node tests/course/r57-t008.mjs`
- **HTTP Readiness:** `GET http://127.0.0.1:55013/08%20-%20Fun%20with%20HTML5%20Canvas/safe-text.html` -> `200 OK` (`text/html; charset=utf-8`, `4333` bytes)
- **Overall Result:** `PASS` (6/6 test cases passed)
- **Page Errors:** `0`
- **Console Errors:** `0`
- **Browser Dialogs (`alert`/`confirm`/`prompt`):** `0`

## Companion Behavior vs. Original Lesson

- **Original `index-START.html` & `index-FINISHED.html`:** Unchanged; no text inputs, Canvas-only lesson.
- **New `safe-text.html`:** Isolated companion page with labeled `<input id="text-input">`, submit `<button id="render-btn">`, plain-text explanation notice, and `<div id="output" role="region" aria-live="polite">` rendered exclusively with `textContent` (no `innerHTML`).

## Test Cases

| Case | Input | Expected | Actual | Status |
| :--- | :--- | :--- | :--- | :--- |
| `static-structure-and-safe-api` | N/A | `usesTextContent: true`, `usesInnerHTML: false`, `hasNotice: true`, `hasLabel: true`, `hasOutputRegion: true` | All `true` / `false` matched | PASS |
| `xss-img-onerror-fixture` | `<img src=x onerror=alert(1)>` | Literal `textContent`, `0` child elements, `0` `<img>` elements, `0` dialogs | Literal `textContent`, `innerHTML` escaped (`&lt;img src=x onerror=alert(1)&gt;`), `0` children, `0` `<img>`, `0` dialogs | PASS |
| `markdown-image-fixture` | `[image](https://github.com/S-AI-Final-Projects-SMRU/JavaScript30/issues/x)` | Literal `textContent`, `0` child elements, `0` `<img>`, `0` `<a>` | Literal `textContent`, `0` children, `0` `<img>`, `0` `<a>` | PASS |
| `normal-text` | `Hello, Canvas safe text!` | Literal `textContent`, `0` child elements | `Hello, Canvas safe text!`, `0` children | PASS |
| `empty-input` | `""` | Empty `textContent`, `0` child elements, empty status | `""`, `0` children, `"Input is empty. Output cleared."` | PASS |
| `keyboard-accessibility` | `Keyboard accessible <script>alert(1)</script>` | `Tab` -> `text-input`, `Tab` -> `render-btn`, `Enter` renders literal text with `0` child elements | Focused `text-input`, then `render-btn`, rendered literal text with `0` children | PASS |
