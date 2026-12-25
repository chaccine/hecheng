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
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
});

async function runProfile(name, viewport, shotPath, finalSkin) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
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

  const ovTitle = await checkOverflow('title');

  // Open Achievements wall from title & check overflow
  await page.click('#title-ach');
  await page.waitForTimeout(180);
  const ovAch = await checkOverflow('achievements');
  await page.click('#ach-back');
  await page.waitForTimeout(120);

  // Open Dex drawer & check overflow
  await page.click('#title-dex');
  await page.waitForTimeout(180);
  const ovDex = await checkOverflow('dex');
  await page.click('#back');
  await page.waitForTimeout(120);

  // Start Daily Lab Seed mode!
  await page.click('#start-daily');
  await page.waitForTimeout(300);
  const dailyState = await page.evaluate(() => window.__game.state());
  if (dailyState.mode !== 'daily' || !dailyState.dailySeed) {
    throw new Error(`[${name}] Daily mode failed to initialize`);
  }

  // Test PCB skin switching (all 3 skins!)
  await page.evaluate(() => {
    window.__game.applySkin('green');
    window.__game.applySkin('tek');
    window.__game.applySkin('enig');
  });
  await page.evaluate((sk) => window.__game.applySkin(sk), finalSkin);
  const activeSkin = await page.evaluate(() => document.body.dataset.skin);
  if (activeSkin !== finalSkin) throw new Error(`[${name}] Skin switch failed`);

  // Test Swap tool (60 -> 45 energy)
  await page.click('#tool-swap');
  await page.waitForTimeout(100);
  const afterSwapEnergy = await page.evaluate(() => window.__game.state().labEnergy);
  if (afterSwapEnergy !== 45) throw new Error(`[${name}] Swap energy expected 45, got ${afterSwapEnergy}`);

  // Spawn an ENIG Gold Lv.2 + normal Lv.2 pair + nearby Cold Solder Lv.4 to test gold merge 2x + hot-air reflow!
  await page.evaluate(() => {
    const g = window.__game;
    const st = g.state();
    g.spawn(2, st.width * 0.45, st.height * 0.78, 'gold');
    g.spawn(2, st.width * 0.45 + 6, st.height * 0.70, 'normal');
    g.spawn(4, st.width * 0.56, st.height * 0.80, 'cold');
    g.spawn(5, st.width * 0.24, st.height * 0.84, 'normal');
    g.spawn(1, st.width * 0.78, st.height * 0.84, 'normal');
  });
  await page.waitForTimeout(700);

  const afterMutated = await page.evaluate(() => window.__game.state());
  if (afterMutated.goldMerges < 1) throw new Error(`[${name}] ENIG Gold merge did not register`);
  if (afterMutated.coldRepairs < 1) throw new Error(`[${name}] Cold Solder reflow did not register`);

  // Test Degauss tool
  await page.click('#tool-degauss');
  await page.waitForTimeout(250);

  // Refill energy via another gold merge, then test Desolder tool click on a spawned piece
  await page.evaluate(() => {
    const g = window.__game;
    const st = g.state();
    g.spawn(1, st.width * 0.3, st.height * 0.60, 'gold');
    g.spawn(1, st.width * 0.3 + 4, st.height * 0.55, 'normal');
  });
  await page.waitForTimeout(500);

  const beforeDesolder = await page.evaluate(() => window.__game.state().bodies.length);
  await page.click('#tool-desolder');
  await page.waitForTimeout(100);
  const targetPos = await page.evaluate(() => {
    const st = window.__game.state();
    const b = st.bodies[st.bodies.length - 1];
    const rect = document.getElementById('board').getBoundingClientRect();
    return { x: rect.left + b.x, y: rect.top + b.y };
  });
  await page.mouse.click(targetPos.x, targetPos.y);
  await page.waitForTimeout(250);
  const afterDesolder = await page.evaluate(() => window.__game.state().bodies.length);
  if (afterDesolder >= beforeDesolder) throw new Error(`[${name}] Desolder tool did not remove body`);

  // Spawn one fresh Gold + Cold showcase piece so screenshot vividly shows v3.0 visual mutations!
  await page.evaluate(() => {
    const g = window.__game;
    const st = g.state();
    g.spawn(6, st.width * 0.32, st.height * 0.62, 'gold');
    g.spawn(3, st.width * 0.72, st.height * 0.66, 'cold');
  });
  await page.waitForTimeout(550);

  // Verify PNG Report Card generation
  const pngUrl = await page.evaluate(() => window.__game.exportReportCard());
  if (!pngUrl.startsWith('data:image/png;base64,') || pngUrl.length < 5000) {
    throw new Error(`[${name}] PNG report card generation failed`);
  }

  const ovGame = await checkOverflow('game');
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
    skin: finalSkin,
    overflows: { title: ovTitle, ach: ovAch, dex: ovDex, game: ovGame },
    mode: finalState.mode,
    dailyDate: finalState.dailyDate,
    dailySeed: finalState.dailySeed,
    score: finalState.score,
    goldMerges: finalState.goldMerges,
    coldRepairs: finalState.coldRepairs,
    achievementsUnlocked: finalState.achievements,
    pngBytes: pngUrl.length,
    consoleErrors: consoleErrors.length,
    pageErrors: pageErrors.length,
    failedRequests: failedRequests.length
  };
}

try {
  const desktop = await runProfile('desktop', { width: 1440, height: 900 }, shotDesktop, 'enig');
  const mobile = await runProfile('mobile', { width: 390, height: 844 }, shotMobile, 'green');
  console.log(JSON.stringify({ ok: true, desktop, mobile }, null, 2));
} finally {
  await browser.close();
  server.closeAllConnections?.(); server.close(); process.exit(0);
}
