import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const playwrightPath = process.env.PLAYWRIGHT_PATH || '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright';
const { chromium } = require(playwrightPath);

const rootDir = process.cwd();
const shotDesktop = process.env.SHOT_DESKTOP || '';
const shotMobile = process.env.SHOT_MOBILE || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(rootDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(rootDir)) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not Found'); return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu']
});

async function runProfile(name, viewport, shotPath) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', err => pageErrors.push(String(err)));
  page.on('response', res => { if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`); });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const checkOverflow = async (label) => {
    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth
    }));
    if (m.scrollWidth > m.clientWidth) {
      throw new Error(`[${name}:${label}] Horizontal overflow: ${m.scrollWidth} > ${m.clientWidth}`);
    }
    return m;
  };

  const titleOverflow = await checkOverflow('title');

  // Test Dex drawer from title
  await page.click('#title-dex');
  await page.waitForTimeout(200);
  const dexOverflow = await checkOverflow('dex');
  await page.click('#back');
  await page.waitForTimeout(150);

  // Test Challenge drawer from title
  await page.click('#start-challenge');
  await page.waitForTimeout(200);
  const chOverflow = await checkOverflow('challenges');
  // Start LAB-01 challenge
  await page.click('.ch-play-btn[data-ch="ch1"]');
  await page.waitForTimeout(350);

  // Drop pieces in challenge mode via pointer interaction on #board
  const box = await page.locator('#board').boundingBox();
  await page.mouse.move(box.x + box.width * 0.48, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.52, box.y + 80);
  await page.mouse.up();
  await page.waitForTimeout(450);

  // Spawn several realistic components and trigger a merge so the board looks lively & tests merge FX + unlock
  await page.evaluate(() => {
    const g = window.__game;
    const st = g.state();
    g.spawn(1, st.width * 0.35, st.height * 0.72);
    g.spawn(1, st.width * 0.35 + 6, st.height * 0.65);
    g.spawn(2, st.width * 0.62, st.height * 0.74);
    g.spawn(3, st.width * 0.48, st.height * 0.80);
    g.spawn(5, st.width * 0.25, st.height * 0.84);
  });
  await page.waitForTimeout(750);

  // Test Mute toggle
  const mutedBefore = await page.evaluate(() => window.__game.state().muted);
  await page.click('#mute');
  await page.waitForTimeout(100);
  const mutedAfter = await page.evaluate(() => window.__game.state().muted);
  if (mutedBefore === mutedAfter) throw new Error(`[${name}] Mute toggle failed`);
  await page.click('#mute'); // restore

  // Test anti-misclick restart modal
  await page.click('#btn-restart-hud');
  await page.waitForTimeout(150);
  const confirmOpen = await page.evaluate(() => window.__game.state().confirmRestartOpen);
  if (!confirmOpen) throw new Error(`[${name}] Confirm restart dialog did not open`);
  await page.click('#cancel-restart');
  await page.waitForTimeout(150);

  // On desktop, also verify both sidebars are visible and inspect a component on right panel
  let desktopPanelsOk = null;
  if (viewport.width >= 980) {
    desktopPanelsOk = await page.evaluate(() => {
      const l = document.getElementById('panel-left').getBoundingClientRect();
      const r = document.getElementById('panel-right').getBoundingClientRect();
      return l.width > 200 && r.width > 200;
    });
    if (!desktopPanelsOk) throw new Error('Desktop sidebars not visible');
  }

  const gameOverflow = await checkOverflow('game');
  const finalState = await page.evaluate(() => window.__game.state());

  if (shotPath) {
    await page.screenshot({ path: shotPath, fullPage: false });
  }

  await context.close();

  if (consoleErrors.length || pageErrors.length || failedRequests.length) {
    throw new Error(`[${name}] Errors: console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(pageErrors)} http=${JSON.stringify(failedRequests)}`);
  }

  return {
    name,
    viewport,
    overflows: { title: titleOverflow, dex: dexOverflow, challenges: chOverflow, game: gameOverflow },
    desktopPanelsOk,
    score: finalState.score,
    merges: finalState.merges,
    stepsUsed: finalState.stepsUsed,
    bodies: finalState.bodies.length,
    unlockedCount: finalState.unlockedCount,
    consoleErrors: consoleErrors.length,
    pageErrors: pageErrors.length,
    failedRequests: failedRequests.length
  };
}

try {
  const desktop = await runProfile('desktop', { width: 1440, height: 900 }, shotDesktop);
  const mobile = await runProfile('mobile', { width: 390, height: 844 }, shotMobile);
  console.log(JSON.stringify({ ok: true, desktop, mobile }, null, 2));
} finally {
  await browser.close();
  server.close();
}
