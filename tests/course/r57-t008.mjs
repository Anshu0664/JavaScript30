import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const playwrightPkg = require(path.join(process.cwd(), 'node_modules/playwright/package.json'));

const ROOT_DIR = process.cwd();
const WORK_DIR = path.join(ROOT_DIR, 'work', 'R57-T008');
const RESULTS_PATH = path.join(WORK_DIR, 'results.json');
const COMPANION_REL = '/08%20-%20Fun%20with%20HTML5%20Canvas/safe-text.html';

const expectedXss = "<img src=x onerror=alert(1)>";
const expectedMarkdown = "[image](https://github.com/S-AI-Final-Projects-SMRU/JavaScript30/issues/x)";
const XSS_FIXTURE = "<img src=x onerror=alert(1)>";
const MARKDOWN_FIXTURE = "[image](https://github.com/S-AI-Final-Projects-SMRU/JavaScript30/issues/x)";
const NORMAL_TEXT = 'Hello, Canvas safe text!';
const EMPTY_TEXT = '';
const KEYBOARD_TEXT = 'Keyboard accessible <script>alert(1)</script>';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function getNpmVersion() {
  try {
    return execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim();
  } catch (err) {
    return `unavailable (${err.message})`;
  }
}

function startStaticServer(rootDir) {
  const resolvedRoot = path.resolve(rootDir);
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const filePath = path.resolve(resolvedRoot, reqPath.replace(/^\/+/, ''));
    const rel = path.relative(resolvedRoot, filePath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(err.code === 'ENOENT' ? 404 : 500);
        res.end(err.message);
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    });
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function checkServerResponse(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let bodyBytes = 0;
      res.on('data', (chunk) => {
        bodyBytes += chunk.length;
      });
      res.on('end', () => {
        resolve({
          url,
          statusCode: res.statusCode,
          contentType: res.headers['content-type'] || null,
          bodyBytes,
        });
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => {
      req.destroy(new Error('HTTP server readiness check timed out after 5000ms'));
    });
  });
}

async function submitAndInspect(page, value) {
  await page.fill('#text-input', value);
  await page.click('#render-btn');
  return page.evaluate(() => {
    const output = document.querySelector('#output');
    const status = document.querySelector('#status');
    return {
      textContent: output ? output.textContent : null,
      innerHTML: output ? output.innerHTML : null,
      childElementCount: output ? output.children.length : null,
      imgCountInOutput: output ? output.querySelectorAll('img').length : null,
      totalImgCount: document.querySelectorAll('img').length,
      totalAnchorCount: document.querySelectorAll('a').length,
      statusText: status ? status.textContent : null,
    };
  });
}

async function main() {
  assert.equal(XSS_FIXTURE, expectedXss, 'XSS_FIXTURE must match expectedXss');
  assert.equal(XSS_FIXTURE.length, 28, 'XSS_FIXTURE must be 28 characters');
  assert.equal(MARKDOWN_FIXTURE, expectedMarkdown, 'MARKDOWN_FIXTURE must match expectedMarkdown');
  assert.equal(MARKDOWN_FIXTURE.length, 74, 'MARKDOWN_FIXTURE must be 74 characters');
  console.log('XSS_FIXTURE:', JSON.stringify(XSS_FIXTURE), 'length:', XSS_FIXTURE.length);
  console.log('MARKDOWN_FIXTURE:', JSON.stringify(MARKDOWN_FIXTURE), 'length:', MARKDOWN_FIXTURE.length);

  const server = await startStaticServer(ROOT_DIR);
  let browser;
  let context;
  const results = {
    task: 'R57-T008',
    timestamp: new Date().toISOString(),
    environment: {
      node: process.version,
      npm: getNpmVersion(),
      playwright: playwrightPkg.version,
      chromium: null,
    },
    targetUrl: null,
    serverReadiness: null,
    cases: [],
    pageErrors: [],
    consoleErrors: [],
    dialogs: [],
    passed: false,
  };

  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object', 'Expected HTTP server address');
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const targetUrl = `${baseUrl}${COMPANION_REL}`;
    results.targetUrl = targetUrl;

    const readiness = await checkServerResponse(targetUrl);
    results.serverReadiness = readiness;
    assert.equal(readiness.statusCode, 200, `Expected 200 from HTTP readiness check, got ${readiness.statusCode}`);
    assert.ok(readiness.bodyBytes > 0, 'Expected non-empty HTML response');

    browser = await chromium.launch({ headless: true });
    results.environment.chromium = browser.version();

    context = await browser.newContext();
    const page = await context.newPage();

    page.on('pageerror', (err) => {
      results.pageErrors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        results.consoleErrors.push(msg.text());
      }
    });
    page.on('dialog', async (dialog) => {
      results.dialogs.push({ type: dialog.type(), message: dialog.message() });
      await dialog.dismiss();
    });

    const response = await page.goto(targetUrl, { waitUntil: 'load' });
    assert.ok(response && response.ok(), `Expected HTTP 2xx loading ${targetUrl}`);

    // Verify safe text rendering implementation in page source (textContent, no innerHTML)
    const sourceCheck = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script')).map((s) => s.textContent || '');
      const joined = scripts.join('\n');
      return {
        usesTextContent: joined.includes('.textContent'),
        usesInnerHTML: joined.includes('innerHTML'),
        hasNotice: Boolean(document.querySelector('.notice')?.textContent?.includes('plain text')),
        hasLabel: Boolean(document.querySelector('label[for="text-input"]')),
        hasOutputRegion: Boolean(document.querySelector('#output[role="region"]')),
      };
    });
    assert.equal(sourceCheck.usesTextContent, true, 'Companion script must use textContent');
    assert.equal(sourceCheck.usesInnerHTML, false, 'Companion script must never use innerHTML');
    assert.equal(sourceCheck.hasNotice, true, 'Page must explain that input is displayed as plain text');
    assert.equal(sourceCheck.hasLabel, true, 'Input must have an associated label');
    assert.equal(sourceCheck.hasOutputRegion, true, 'Page must have a dedicated output region');
    results.cases.push({
      name: 'static-structure-and-safe-api',
      expected: { usesTextContent: true, usesInnerHTML: false, hasNotice: true, hasLabel: true, hasOutputRegion: true },
      actual: sourceCheck,
      passed: true,
    });

    // Case 1: XSS img onerror fixture
    const xssActual = await submitAndInspect(page, XSS_FIXTURE);
    assert.equal(xssActual.textContent, expectedXss, 'XSS fixture must render literally as text');
    assert.equal(xssActual.childElementCount, 0, 'Output must contain no child elements');
    assert.equal(xssActual.imgCountInOutput, 0, 'No img element may be injected into output');
    assert.equal(xssActual.totalImgCount, 0, 'No img element may exist in document');
    assert.equal(xssActual.innerHTML, '&lt;img src=x onerror=alert(1)&gt;', 'innerHTML must reflect escaped text only');
    assert.equal(results.dialogs.length, 0, 'No alert/dialog may execute');
    results.cases.push({
      name: 'xss-img-onerror-fixture',
      input: XSS_FIXTURE,
      expected: { textContent: expectedXss, childElementCount: 0, imgCountInOutput: 0, dialogs: 0 },
      actual: xssActual,
      passed: true,
    });

    // Case 2: Markdown-style image link fixture
    const mdActual = await submitAndInspect(page, MARKDOWN_FIXTURE);
    assert.equal(mdActual.textContent, expectedMarkdown, 'Markdown fixture must render literally as text');
    assert.equal(mdActual.childElementCount, 0, 'Output must contain no child elements for markdown fixture');
    assert.equal(mdActual.imgCountInOutput, 0, 'No img element may be created for markdown fixture');
    assert.equal(mdActual.totalAnchorCount, 0, 'No anchor element may be created for markdown fixture');
    results.cases.push({
      name: 'markdown-image-fixture',
      input: MARKDOWN_FIXTURE,
      expected: { textContent: expectedMarkdown, childElementCount: 0, imgCountInOutput: 0, totalAnchorCount: 0 },
      actual: mdActual,
      passed: true,
    });

    // Case 3: Normal text
    const normalActual = await submitAndInspect(page, NORMAL_TEXT);
    assert.equal(normalActual.textContent, NORMAL_TEXT, 'Normal text must render accurately');
    assert.equal(normalActual.childElementCount, 0, 'Output must have no child elements for normal text');
    results.cases.push({
      name: 'normal-text',
      input: NORMAL_TEXT,
      expected: { textContent: NORMAL_TEXT, childElementCount: 0 },
      actual: normalActual,
      passed: true,
    });

    // Case 4: Empty input
    const emptyActual = await submitAndInspect(page, EMPTY_TEXT);
    assert.equal(emptyActual.textContent, EMPTY_TEXT, 'Empty input must clear output to empty string');
    assert.equal(emptyActual.childElementCount, 0, 'Output must have no child elements for empty input');
    assert.ok(emptyActual.statusText && emptyActual.statusText.includes('empty'), 'Status must note empty input');
    results.cases.push({
      name: 'empty-input',
      input: EMPTY_TEXT,
      expected: { textContent: EMPTY_TEXT, childElementCount: 0 },
      actual: emptyActual,
      passed: true,
    });

    // Case 5: Keyboard accessibility (Tab to input, type, Tab to button, press Enter)
    await page.click('h1');
    await page.keyboard.press('Tab');
    const focusedInputId = await page.evaluate(() => document.activeElement?.id || null);
    assert.equal(focusedInputId, 'text-input', 'First Tab must focus #text-input');

    await page.keyboard.type(KEYBOARD_TEXT);
    await page.keyboard.press('Tab');
    const focusedBtnId = await page.evaluate(() => document.activeElement?.id || null);
    assert.equal(focusedBtnId, 'render-btn', 'Next Tab must focus #render-btn');

    await page.keyboard.press('Enter');
    const keyboardActual = await page.evaluate(() => {
      const output = document.querySelector('#output');
      return {
        textContent: output ? output.textContent : null,
        childElementCount: output ? output.children.length : null,
      };
    });
    assert.equal(keyboardActual.textContent, KEYBOARD_TEXT, 'Keyboard Enter on focused button must render text literally');
    assert.equal(keyboardActual.childElementCount, 0, 'Keyboard submission must not inject HTML elements');
    assert.equal(results.dialogs.length, 0, 'No alert/dialog may execute during keyboard test');
    results.cases.push({
      name: 'keyboard-accessibility',
      input: KEYBOARD_TEXT,
      expected: { focusedInputId: 'text-input', focusedBtnId: 'render-btn', textContent: KEYBOARD_TEXT, childElementCount: 0 },
      actual: { focusedInputId, focusedBtnId, ...keyboardActual },
      passed: true,
    });

    assert.deepEqual(results.pageErrors, [], `Unexpected page errors: ${results.pageErrors.join('; ')}`);
    assert.deepEqual(results.consoleErrors, [], `Unexpected console errors: ${results.consoleErrors.join('; ')}`);
    assert.deepEqual(results.dialogs, [], 'Unexpected browser dialog executed');

    results.passed = true;
    console.log(`PASS: All ${results.cases.length} regression checks passed for ${COMPANION_REL}`);
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
    if (browser) {
      await browser.close().catch(() => {});
    }
    if (server) {
      await new Promise((resolve) => server.close(() => resolve()));
    }
    fs.mkdirSync(WORK_DIR, { recursive: true });
    fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2) + '\n', 'utf8');
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
