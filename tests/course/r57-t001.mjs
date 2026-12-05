import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const lessonDir = path.resolve(__dirname, '../../30 - Whack A Mole');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safeRelPath = reqPath === '/' ? 'index-START.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.resolve(rootDir, safeRelPath);

      if (!fullPath.startsWith(rootDir + path.sep) && fullPath !== rootDir) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/index-START.html` });
    });
  });
}

async function withFreshPage(browser, url, fn) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err));

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await fn(page, pageErrors);
    assert.equal(
      pageErrors.length,
      0,
      `Expected no unexpected page errors, got: ${pageErrors.map((e) => e.message).join('; ')}`
    );
  } finally {
    await context.close();
  }
}

async function closeServer(server) {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

async function run() {
  const { server, url } = await startStaticServer(lessonDir);
  let browser;
  let testError;

  try {
    browser = await chromium.launch({ headless: true });

    // 1. Original DOM structure, CSS preservation, Tab/Shift+Tab navigation, visible focus, skip-link activation
    await withFreshPage(browser, url, async (page) => {
      const structure = await page.evaluate(() => {
        const htmlStyle = getComputedStyle(document.documentElement);
        const game = document.querySelector('.game');
        const gameStyle = game ? getComputedStyle(game) : null;
        const firstHole = document.querySelector('.hole');
        const holeStyle = firstHole ? getComputedStyle(firstHole) : null;
        const moles = Array.from(document.querySelectorAll('.mole'));
        const firstMoleStyle = moles[0] ? getComputedStyle(moles[0]) : null;

        return {
          hasMain: Boolean(document.querySelector('main#main-content[tabindex="-1"]')),
          hasSkipLink: Boolean(document.querySelector('a.skip-link[href="#main-content"]')),
          scoreText: document.querySelector('.score')?.textContent?.trim(),
          holeCount: document.querySelectorAll('.hole').length,
          moleCount: moles.length,
          moleTabIndices: moles.map((m) => m.tabIndex),
          positiveTabIndexElements: Array.from(document.querySelectorAll('[tabindex]'))
            .filter((el) => el.tabIndex > 0)
            .map((el) => ({
              tagName: el.tagName,
              id: el.id,
              className: el.className,
              tabIndex: el.tabIndex,
            })),
          htmlBg: htmlStyle.backgroundColor,
          gameDisplay: gameStyle?.display,
          gameFlexWrap: gameStyle?.flexWrap,
          gameWidth: gameStyle?.width,
          gameHeight: gameStyle?.height,
          holeOverflow: holeStyle?.overflow,
          holeHeight: firstHole?.clientHeight ?? 0,
          molePosition: firstMoleStyle?.position,
          moleTop: firstMoleStyle?.top,
          moleTransitionProperty: firstMoleStyle?.transitionProperty,
          moleTransitionDuration: firstMoleStyle?.transitionDuration,
        };
      });

      assert.equal(structure.hasMain, true, 'Expected <main id="main-content" tabindex="-1">');
      assert.equal(structure.hasSkipLink, true, 'Expected skip-link to #main-content');
      assert.equal(structure.scoreText, '0', 'Expected initial score to be 0');
      assert.equal(structure.holeCount, 6, 'Expected 6 .hole elements');
      assert.equal(structure.moleCount, 6, 'Expected 6 .mole elements');
      assert.deepEqual(
        structure.moleTabIndices,
        [-1, -1, -1, -1, -1, -1],
        'Expected moles to remain non-focusable in static starter demo'
      );
      assert.deepEqual(
        structure.positiveTabIndexElements,
        [],
        'Expected no elements with positive tabindex'
      );
      assert.equal(structure.htmlBg, 'rgb(255, 198, 0)', 'Expected original #ffc600 background');
      assert.equal(structure.gameDisplay, 'flex', 'Expected .game display: flex');
      assert.equal(structure.gameFlexWrap, 'wrap', 'Expected .game flex-wrap: wrap');
      assert.equal(structure.gameWidth, '600px', 'Expected .game width: 600px');
      assert.equal(structure.gameHeight, '400px', 'Expected .game height: 400px');
      assert.equal(structure.holeOverflow, 'hidden', 'Expected .hole overflow: hidden');
      assert.equal(structure.molePosition, 'absolute', 'Expected .mole position: absolute');
      assert.ok(
        Math.abs(parseFloat(structure.moleTop) - structure.holeHeight) <= 1,
        `Expected .mole top to equal 100% of hole height (${structure.holeHeight}px), got ${structure.moleTop}`
      );
      assert.equal(structure.moleTransitionProperty, 'all', 'Expected .mole transition-property: all');
      assert.equal(structure.moleTransitionDuration, '0.4s', 'Expected .mole transition-duration: 0.4s');

      // Verify .hole.up .mole positioning
      await page.evaluate(() => {
        document.querySelector('.hole1')?.classList.add('up');
      });
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('.hole1 .mole')).top === '0px',
        undefined,
        { timeout: 2000 }
      );
      const upMoleTop = await page.evaluate(
        () => getComputedStyle(document.querySelector('.hole1 .mole')).top
      );
      assert.equal(upMoleTop, '0px', 'Expected .hole.up .mole to have top: 0px');
      await page.evaluate(() => {
        document.querySelector('.hole1')?.classList.remove('up');
      });

      // Tab #1 -> skip-link
      await page.keyboard.press('Tab');
      const skipFocused = await page.evaluate(() => {
        const el = document.activeElement;
        const style = el ? getComputedStyle(el) : null;
        const rect = el ? el.getBoundingClientRect() : null;
        return {
          tagName: el?.tagName,
          className: el?.className,
          outlineStyle: style?.outlineStyle,
          outlineWidth: style?.outlineWidth,
          width: rect?.width ?? 0,
          height: rect?.height ?? 0,
        };
      });
      assert.equal(skipFocused.tagName, 'A');
      assert.equal(skipFocused.className, 'skip-link');
      assert.ok(skipFocused.width > 1 && skipFocused.height > 1, 'Expected focused skip-link to be visible');
      assert.notEqual(skipFocused.outlineStyle, 'none', 'Expected visible outline on focused skip-link');
      assert.ok(parseFloat(skipFocused.outlineWidth) >= 2, 'Expected outlineWidth >= 2px on skip-link');

      // Tab #2 -> Start! button
      await page.keyboard.press('Tab');
      const buttonFocused = await page.evaluate(() => {
        const el = document.activeElement;
        const style = el ? getComputedStyle(el) : null;
        return {
          tagName: el?.tagName,
          text: el?.textContent?.trim(),
          ariaPressed: el?.getAttribute('aria-pressed'),
          outlineStyle: style?.outlineStyle,
          outlineWidth: style?.outlineWidth,
          outlineColor: style?.outlineColor,
        };
      });
      assert.equal(buttonFocused.tagName, 'BUTTON');
      assert.equal(buttonFocused.text, 'Start!');
      assert.equal(buttonFocused.ariaPressed, null, 'Start button must not use aria-pressed');
      assert.notEqual(buttonFocused.outlineStyle, 'none', 'Expected visible outline on Start button');
      assert.ok(parseFloat(buttonFocused.outlineWidth) >= 2, 'Expected outlineWidth >= 2px on Start button');
      assert.equal(buttonFocused.outlineColor, 'rgb(0, 0, 0)', 'Expected high-contrast black outline on Start button');

      // Shift+Tab -> back to skip-link
      await page.keyboard.press('Shift+Tab');
      const backToSkip = await page.evaluate(() => document.activeElement?.className);
      assert.equal(backToSkip, 'skip-link', 'Expected Shift+Tab to return focus to skip-link');

      // Enter on skip-link -> moves focus to #main-content
      await page.keyboard.press('Enter');
      const mainFocusedId = await page.evaluate(() => document.activeElement?.id);
      assert.equal(mainFocusedId, 'main-content', 'Expected Enter on skip-link to focus #main-content');
    });

    // 2. Start button activation via Enter in a fresh context
    await withFreshPage(browser, url, async (page) => {
      await page.keyboard.press('Tab'); // skip-link
      await page.keyboard.press('Tab'); // Start! button
      await page.keyboard.press('Enter');

      const afterEnter = await page.evaluate(() => ({
        statusText: document.querySelector('#demo-status')?.textContent?.trim(),
        scoreText: document.querySelector('.score')?.textContent?.trim(),
        upHoles: document.querySelectorAll('.hole.up').length,
      }));

      assert.equal(
        afterEnter.statusText,
        'Starter demo: startGame() is not implemented yet.',
        'Expected honest starter-demo status message after Enter'
      );
      assert.equal(afterEnter.scoreText, '0', 'Expected score to remain 0 (no fake game state)');
      assert.equal(afterEnter.upHoles, 0, 'Expected no moles to pop up (game not implemented)');
    });

    // 3. Start button activation via Space in a fresh context
    await withFreshPage(browser, url, async (page) => {
      await page.keyboard.press('Tab'); // skip-link
      await page.keyboard.press('Tab'); // Start! button
      await page.keyboard.press('Space');

      const afterSpace = await page.evaluate(() => ({
        statusText: document.querySelector('#demo-status')?.textContent?.trim(),
        scoreText: document.querySelector('.score')?.textContent?.trim(),
        upHoles: document.querySelectorAll('.hole.up').length,
      }));

      assert.equal(
        afterSpace.statusText,
        'Starter demo: startGame() is not implemented yet.',
        'Expected honest starter-demo status message after Space'
      );
      assert.equal(afterSpace.scoreText, '0', 'Expected score to remain 0 (no fake game state)');
      assert.equal(afterSpace.upHoles, 0, 'Expected no moles to pop up (game not implemented)');
    });

    console.log('PASS: tests/course/r57-t001.mjs (all assertions passed)');
  } catch (err) {
    testError = err;
  } finally {
    let cleanupError;
    try {
      await browser?.close();
    } catch (err) {
      cleanupError = err;
    } finally {
      try {
        await closeServer(server);
      } catch (err) {
        cleanupError ??= err;
      }
    }

    if (testError) {
      throw testError;
    }
    if (cleanupError) {
      throw cleanupError;
    }
  }
}

run().catch((err) => {
  console.error('FAIL: tests/course/r57-t001.mjs');
  console.error(err);
  process.exitCode = 1;
});
