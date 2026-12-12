/* Run with CQC_BROWSER_PATH if Chromium is installed outside Playwright's cache. */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, process.env.CQC_TEST_DIST === '1' ? '../dist' : '../public');
const evidence = process.env.CQC_BROWSER_EVIDENCE
  ? path.resolve(process.env.CQC_BROWSER_EVIDENCE)
  : await mkdtemp(path.join(tmpdir(), 'cqc-veilbreak-compact-'));
await mkdir(evidence, { recursive: true });
const modulePath = process.env.CQC_PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = await import(path.isAbsolute(modulePath) ? pathToFileURL(modulePath).href : modulePath);
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(root + path.sep)) throw Error('Outside public directory');
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/cqc/';
const report = { viewports: [], errors: [], checks: [] };
let browser;

async function pageFor(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(Math.max(15000, Math.min(120000, Number(process.env.CQC_BROWSER_TIMEOUT_MS) || 0)));
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('response', r => {
    if (r.url().startsWith(base) && r.status() >= 400) report.errors.push(r.status() + ' ' + r.url());
  });
  return page;
}

// Evaluated in the actual battle iframe. Check every exposed control, not only
// the two being tapped. A tap can otherwise scroll the fighters out of view.
function layout() {
  const boxes = {};
  const failures = [];
  const controls = '#arena, #pauseButton, .utility-actions button, .touch-body button, #trainingTools label, #trainingReset';
  for (const element of document.querySelectorAll(controls)) {
    if (element.closest('[hidden]')) continue;
    const id = element.id || element.dataset.input || element.querySelector('input,select').id;
    const box = element.getBoundingClientRect();
    boxes[id] = [box.x, box.y, box.width, box.height].map(Math.round);
    if (box.width <= 0 || box.height <= 0 || box.left < -1 || box.top < -1 ||
        box.right > innerWidth + 1 || box.bottom > innerHeight + 1) failures.push('offscreen: ' + id);
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    if (!element.contains(hit)) failures.push('obscured: ' + id);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1 ||
      document.documentElement.scrollHeight > innerHeight + 1) failures.push('battle viewport overflow');
  const phase = document.querySelector('#phaseNotice');
  if (!phase.hidden && phase.getBoundingClientRect().top < boxes.arena[1] + boxes.arena[3] * .75)
    failures.push('phase notice covers the fight');
  const { paused, frame, errors } = window.VeilbreakBattle.snapshot();
  return { width: innerWidth, height: innerHeight, boxes, paused, frame, failures: [...failures, ...errors] };
}

async function testTouch() {
  const page = await pageFor({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await page.goto(base + '?module=veilbreak');
  const portal = page.frameLocator('#moduleFrame');
  await portal.locator('#duoToggle').check();
  await portal.locator('#trainingMode').click();
  assert.ok(await portal.locator('#controlLabel').isHidden(), 'Training has no local opponent control');
  await portal.locator('#opponentSelect').selectOption('vb_boss_stilt_04');
  await portal.locator('#launchFree').click();
  const battle = portal.frameLocator('#battleFrame');
  await battle.locator('#fighterHUD').waitFor();
  await portal.locator('#battleLoading').waitFor({ state: 'hidden' });
  const canvas = battle.locator('#arena');
  for (const [width, height] of [[844, 390], [667, 375], [568, 320], [320, 568], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const before = await canvas.evaluate(layout);
    await battle.locator('[data-input=right]').tap();
    await battle.locator('[data-input=light]').tap();
    await page.waitForFunction(frame => document.querySelector('#moduleFrame').contentDocument
      .querySelector('#battleFrame').contentWindow.VeilbreakBattle.snapshot().frame > frame, before.frame);
    const after = await canvas.evaluate(layout);
    report.viewports.push({ width, height, before, after });
    await page.screenshot({ path: path.join(evidence, 'touch-' + width + 'x' + height + '.png') });
    assert.deepEqual([...before.failures, ...after.failures], [], width + 'x' + height);
    assert.deepEqual(after.boxes.arena, before.boxes.arena);
    assert.ok(after.boxes.assist && after.boxes.dummySelect && !after.paused);
  }
  await page.setViewportSize({ width: 667, height: 375 });
  await battle.locator('#dummySelect').selectOption('guard');
  await battle.locator('#freeResource').check();
  assert.equal(await battle.locator('#dummySelect').inputValue(), 'guard');
  assert.ok(await battle.locator('#freeResource').isChecked());
  await battle.locator('#pauseButton').tap();
  const paused = await canvas.evaluate(layout);
  await page.waitForTimeout(140);
  assert.ok(paused.paused && (await canvas.evaluate(layout)).frame === paused.frame);
  await battle.locator('#resumeButton').tap();
  await page.waitForFunction(frame => document.querySelector('#moduleFrame').contentDocument
    .querySelector('#battleFrame').contentWindow.VeilbreakBattle.snapshot().frame > frame, paused.frame);
  await battle.locator('#exitButton').tap();
  await portal.locator('#battleOverlay').waitFor({ state: 'hidden' });
  await portal.locator('.brand').first().click();
  await page.waitForFunction(() => document.querySelector('#moduleFrame').src === 'about:blank');
  report.checks.push('CQC → training with reserve and boss → touch controls, target, resource, pause, resume → CQC');
  await page.close();
}

// Play a real local match against an idle J2. Advance only RAF timestamps and
// send keyboard input. The client computes and reports its own outcome.
async function testLocalResult() {
  const page = await pageFor({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(() => {
    if (!location.pathname.endsWith('/veilbreak/battle.html')) return;
    const raf = window.requestAnimationFrame.bind(window);
    let elapsed = 0;
    const signal = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { bubbles: true, code }));
    window.requestAnimationFrame = fn => raf(now => {
      const match = window.VeilbreakBattle?.snapshot();
      if (!match?.config || match.paused) return fn(now);
      const distance = match.actors[1].x - match.actors[0].x;
      signal(distance > 40 ? 'keydown' : 'keyup', 'KeyD');
      signal(distance < -40 ? 'keydown' : 'keyup', 'KeyA');
      if (Math.abs(distance) < 110) {
        signal('keydown', 'KeyJ');
        signal('keyup', 'KeyJ');
      }
      elapsed = Math.max(elapsed, now) + 134;
      return fn(elapsed);
    });
  });
  await page.goto(base + 'originals/veilbreak/');
  await page.click('#versusMode');
  await page.selectOption('#controlSelect', 'local');
  await page.click('#launchFree');
  await page.waitForSelector('#resultDialog[open]', { timeout: 90000 });
  report.localResult = await page.locator('#resultDialog').innerText();
  await page.screenshot({ path: path.join(evidence, 'local-result.png') });
  assert.ok(await page.locator('#resultNext').isHidden());
  assert.match(await page.locator('#campaignCount').innerText(), /^0 \/ 40/);
  await page.click('#resultBack');
  assert.ok(await page.locator('#resultDialog').isHidden());
  report.checks.push('Local match with accelerated RAF and keyboard events has no Next action or campaign progress');
  await page.close();
}

try {
  browser = await chromium.launch({ executablePath: process.env.CQC_BROWSER_PATH || undefined, headless: true,
    args: ['--disable-dev-shm-usage'] });
  await testTouch();
  await testLocalResult();
  assert.deepEqual(report.errors, []);
  report.ok = true;
} catch (error) {
  report.ok = false;
  report.errors.push(error.message);
  throw error;
} finally {
  await browser?.close();
  server.close();
  await writeFile(path.join(evidence, 'compact.json'), JSON.stringify(report, null, 2) + '\n');
  console.log({ ok: report.ok, viewports: report.viewports.length, checks: report.checks, evidence });
}
