/** End-to-end test of the actual Versus settings, stage picker, pads and pause. */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const source = process.env.CQC_TEST_DIST === '1' ? 'dist' : 'public';
const root = path.resolve(import.meta.dirname, '..', source, 'cqc');
const evidence = process.env.CQC_BROWSER_EVIDENCE
  ? path.resolve(process.env.CQC_BROWSER_EVIDENCE)
  : await mkdtemp(path.join(tmpdir(), 'cqc-versus-'));
await mkdir(evidence, {recursive: true});
const browser = await chromium.launch({executablePath: process.env.CQC_BROWSER_PATH || undefined});
const report = {source, browser: browser.version(), matches: []};

function measure() {
  const box = el => {
    const b = el.getBoundingClientRect();
    return [b.x, b.y, b.width, b.height].map(Math.round);
  };
  const fight = box(document.querySelector('#game'));
  const controls = [...document.querySelectorAll('#pauseBtn, #tauntBtn, #touch45 button, #teamHudP74:not([hidden]) button')];
  const failures = [];
  for (const control of controls) {
    const [x,y,w,h] = box(control);
    const id = control.dataset.code || control.ariaLabel || control.id;
    if (w < 32 || h < 32 || x < 0 || y < 0 || x + w > innerWidth + 1 || y + h > innerHeight + 1)
      failures.push('bounds ' + id);
    if (!control.contains(document.elementFromPoint(x + w/2, y + h/2))) failures.push('covered ' + id);
    if (x + w > fight[0] + 1 && x < fight[0] + fight[2] - 1 &&
        y + h > fight[1] + 1 && y < fight[1] + fight[3] - 1) failures.push('overlap ' + id);
  }
  return {width: innerWidth, height: innerHeight, fight, controls: controls.length, failures};
}

try {
  for (const team of [false, true]) {
    const page = await browser.newPage({viewport: {width:844, height:390}, isMobile:true, hasTouch:true});
    page.setDefaultTimeout(20000);
    const errors = [], layers = new Set(), layouts = [];
    page.on('pageerror', e => errors.push(e.message));
    // Only the game's own files are needed for this route.
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost' || !url.pathname.startsWith('/cqc/')) return route.abort();
      const file = path.resolve(root, decodeURIComponent(url.pathname.slice(5)));
      if (!file.startsWith(root + path.sep)) return route.abort();
      try {
        await route.fulfill({path:file});
        if (url.pathname.startsWith('/cqc/assets/train-20261212/')) layers.add(path.basename(file));
      } catch {
        errors.push(url.pathname);
        await route.abort();
      }
    });
    try {
      await page.goto('http://localhost/cqc/modules/unified-versus-v055.html', {waitUntil:'domcontentloaded'});
      if (team) {
        await page.locator('#matchSettingsButtonPass17').click();
        await page.locator('.cqc-team-select summary').click();
        await page.locator('#teamEnabledP74').check();
        await page.locator('#matchSettingsPass17 [type=submit]').click();
      }
      await page.locator('#launch').click();
      await page.locator('#stageSearchPass17').fill('Train de fret');
      await page.locator('#stageGridPass17 button').filter({hasText:/AC!D 2/i}).click();
      await page.waitForFunction(() => window.CQC_STAGE_LAYERS?.status('acid2_cargo_train').state === 'ready');
      await page.locator('#stageConfirmPass17').click();
      await page.locator('#touch45 [data-code="KeyJ"]').waitFor();
      await page.waitForFunction(enabled => document.body.classList.contains('cqc-team-match') === enabled, team);
      await page.waitForTimeout(1700);
      assert.equal(layers.size, 6);
      for (const [width, height] of [[844,390],[667,375],[568,272],[390,844],[768,1024],[1366,768]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const layout = await page.evaluate(measure);
        layouts.push(layout);
        assert.equal(layout.controls, team ? 18 : 14);
        assert.ok(layout.fight[2] >= 350 && layout.fight[3] >= 190);
        assert.deepEqual(layout.failures, [], JSON.stringify(layout));
        if (width === 844 || width === 390 || width === 1366) await page.screenshot({
          path:path.join(evidence, 'versus-' + (team ? 'duo-' : 'solo-') + width + '.jpg'), quality:92
        });
      }
      await page.setViewportSize({width:844,height:390});
      await page.locator('#touch45 [data-code="KeyJ"]').tap();
      await page.locator('#pauseBtn').tap();
      await page.locator('#resume43').tap();
      await page.locator('#pause43').waitFor({state:'hidden'});
      assert.deepEqual(errors, []);
      report.matches.push({team, layouts, layers:[...layers].sort(), pauseResume:true, errors});
    } finally { await page.close(); }
  }
  await writeFile(path.join(evidence, 'versus-touch.json'), JSON.stringify(report,null,2) + '\n');
  console.log('Versus OK — 2 matches, 12 layouts, 6 train layers, pause and resume');
} finally { await browser.close(); }
