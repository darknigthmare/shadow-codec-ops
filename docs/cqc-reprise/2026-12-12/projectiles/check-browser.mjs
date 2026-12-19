/** Run from this checkout with node; set CQC_BROWSER_PATH if using a system Chromium.
 * Source files are served unchanged via Playwright's local route. No external network.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const source = process.env.CQC_TEST_DIST === '1' ? 'dist' : 'public';
const publicRoot = fileURLToPath(new URL('../../../../' + source + '/', import.meta.url));
const data = JSON.parse(await readFile(publicRoot + 'cqc/data/veilbreak-content.json', 'utf8'));
const effects = data.projectiles.filter(x => x.artStatus === 'generated_flight_effect');
assert.equal(effects.length, 3);
const origin = 'http://localhost';
const base = origin + '/cqc/originals/veilbreak/';
const browser = await chromium.launch({executablePath: process.env.CQC_BROWSER_PATH || undefined});
const report = {
  scope: source + ' VEILBREAK portal and battles. Native Canvas calls observed after drawImage; no game state overrides.',
  browser: browser.version(),
  dossiers: [],
  combats: [],
  errors: []
};

try {
  const page = await browser.newPage({viewport: {width: 1440, height: 940}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(15000);
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !url.pathname.startsWith('/cqc/')) return route.abort();
    const file = publicRoot + url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : '');
    await route.fulfill({path: file});
  });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) report.errors.push([r.status(), r.url()]); });
  await page.addInitScript(() => {
    window.draws = [];
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      const result = Reflect.apply(draw, this, [image, ...args]);
      if (this.canvas.id === 'arena' && image?.src?.includes('/projectiles/') && !window.draws.length) {
        const mat = this.getTransform();
        window.draws.push({
          image: image.src.split('/').at(-1),
          source: args.slice(0, 4),
          target: args.slice(4),
          horizontalOrientation: Math.sign(mat.a)
        });
      }
      return result;
    };
  });

  await page.goto(base);
  await page.click('#tab-arsenal');
  assert.equal(await page.locator('.roster-card img').count(), 40);
  assert.equal(await page.locator('.roster-card .technical-art').count(), 0);
  for (const effect of effects) {
    await page.click('[data-detail="' + effect.id + '"]');
    const entry = await page.locator('#dossierDialog .dossier-art').evaluate(async img => {
      await img.decode();
      return {image: img.src.split('/').at(-1), width: img.naturalWidth, height: img.naturalHeight};
    });
    assert.equal(entry.image, effect.id + '.png');
    assert.deepEqual([entry.width, entry.height], effect.generationResult.nativeDimensions);
    assert.ok((await page.locator('#dossierDialog').textContent()).includes(effect.description));
    report.dossiers.push(entry);
    await page.keyboard.press('Escape');
  }

  const cases = [
    {key: 'KeyI', mode: 'training', side: 0},
    {key: 'KeyO', mode: 'training', side: 0},
    {key: 'Numpad4', mode: 'local', side: 1}
  ];
  for (const effect of effects) for (const owner of effect.owner_ids) {
    for (const {key, mode, side} of cases) {
      const fighterId = side ? 'vb_latch' : owner;
      const opponentId = side ? owner : 'vb_latch';
      await page.goto(base + 'battle.html?' + new URLSearchParams({fighterId, opponentId, mode}));
      await page.waitForFunction(() => {
        const s = window.VeilbreakBattle?.snapshot();
        return s?.phase === 'fight' && s.frame > 4;
      });
      const snap = await page.evaluate(() => window.VeilbreakBattle.snapshot());
      assert.ok(snap.objectAssets.includes(effect.id), owner);
      assert.equal(snap.config.fighterId, fighterId);
      assert.equal(snap.config.opponentId, opponentId);
      assert.deepEqual(snap.errors, []);
      await page.keyboard.press(key);
      await page.waitForFunction(() => window.draws.length);
      const actual = await page.evaluate(() => window.draws[0]);
      assert.equal(actual.image, effect.id + '.png');
      assert.equal(actual.horizontalOrientation, side ? -1 : 1);
      const [x, y, w, h] = actual.source;
      const [width, height] = effect.generationResult.nativeDimensions;
      assert.ok(x > 0 && y > 0 && x + w < width && y + h < height);
      assert.ok(actual.target[2] >= 20 && actual.target[3] >= 4);
      assert.ok(Math.abs(actual.target[2] / actual.target[3] - w / h) < 1e-6);
      report.combats.push({owner, mode, key, ...actual});
    }
  }
  assert.equal(report.combats.length, 12);
  assert.deepEqual(report.errors, []);
  console.log(JSON.stringify({...report, status: 'passed'}, null, 2));
} finally {
  await browser.close();
}
