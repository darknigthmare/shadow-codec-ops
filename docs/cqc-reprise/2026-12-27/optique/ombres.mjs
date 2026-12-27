import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../2026-12-12/scale/archive/local-browser.mjs';

const modulePath = fileURLToPath(new URL('../../../../public/cqc/src/cqc-optique.js', import.meta.url));
const browser = await chromium.launch({
  executablePath: process.env.CQC_BROWSER_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader']
});
try {
  for (const backend of ['webgl2', 'canvas2d']) {
    const page = await browser.newPage();
    if (backend === 'canvas2d') await page.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args);
      };
    });
    await page.addScriptTag({path: modulePath});
    const report = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      const opt = window.CQC_OPTIQUE, stage = {id: 'test'}, floor = 568;
      const rgb = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
      function draw({shadows = true, jump = 0, flash = false, old = false, x = 640} = {}) {
        ctx.fillStyle = '#809090';
        ctx.fillRect(0, 0, 1280, 720);
        ctx.fillStyle = 'white';
        ctx.fillRect(560, 0, 120, 100); // Lumière presque verticale.
        const action = opt.begin(ctx, stage, {shadows});
        const actor = opt.actor(action);
        actor.fillStyle = '#884422';
        actor.fillRect(x - 30, floor - jump - 160, 60, 160);
        // Témoin du défaut : le mode screen sur un calque vide ne produit aucun éclair.
        action.save();
        if (old) action.globalCompositeOperation = 'screen';
        opt.place(action, actor, flash && !old);
        action.restore();
        opt.finish(action, stage, {shadows});
        const strip = ctx.getImageData(x, floor, 1, 720 - floor).data;
        const rows = [];
        for (let i = 0; i < strip.length; i += 4) {
          if (strip[i + 1] < 130) rows.push(floor + i / 4);
        }
        return {
          body: rgb(x, floor - jump - 80),
          ground: rgb(640, floor + 5),
          background: rgb(100, 300),
          span: rows.length ? [rows[0], rows.at(-1)] : []
        };
      }
      const classic = draw({shadows: false}), idle = draw(), old = draw({flash: true, old: true});
      const hit = draw({flash: true}), jump = draw({jump: 120}), moved = draw({x: 840});
      return {backend: opt.status().backend, classic, idle, old, hit, jump, moved};
    });
    await page.close();
    const {classic, idle, old, hit, jump, moved} = report;
    assert.equal(report.backend, backend);
    assert.deepEqual(classic.span, []);
    assert.deepEqual(idle.body, classic.body);
    assert.deepEqual(old.body, idle.body);
    assert.ok(hit.body.every((v, i) => v > idle.body[i] + 20), 'Flash invisible');
    assert.deepEqual(hit.background, idle.background);
    assert.deepEqual(hit.ground, idle.ground);
    assert.deepEqual(hit.span, idle.span);
    assert.equal(idle.span[0], 568, 'Ombre décollée des pieds');
    assert.ok(Math.abs(idle.span[1] - 609) <= 2);
    // 120 pixels de saut se projettent sur 120 × 146 / 568 ≈ 31 pixels de sol.
    for (const i of [0, 1]) assert.ok(Math.abs(jump.span[i] - idle.span[i] - 31) <= 2);
    assert.deepEqual(jump.ground, idle.background);
    assert.deepEqual(moved.span, idle.span);
    assert.deepEqual(moved.ground, idle.background, 'Ombre résiduelle après déplacement');
    console.log(JSON.stringify({backend, before: old.body, after: hit.body,
      ground: idle.span, jump: jump.span, moved: moved.span}));
  }
} finally {
  await browser.close();
}
