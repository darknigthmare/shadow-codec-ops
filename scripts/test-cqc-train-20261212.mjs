import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { discoverReferences, isRuntimePath } from './sync-cqc-runtime.mjs';

const project = new URL('../', import.meta.url);
const runtime = new URL('public/cqc/', project);
const id = 'acid2_cargo_train';
const script = 'src/cqc-train-20261212.js';
const source = await readFile(new URL(script, runtime), 'utf8');
const sandbox = vm.createContext({ module: { exports: {} } });
async function load(file) {
  vm.runInContext(await readFile(new URL('src/' + file + '.js', runtime), 'utf8'), sandbox);
  return sandbox.module.exports;
}
vm.runInContext(source, sandbox);
const catalog = sandbox.CQC_STAGE_LAYER_DATA;
const stage = catalog.stages[0];
const engine = await load('cqc-stage-layers');
const bridge = (await load('cqc-pass12-stage-bridge')).createAdapter({ catalog });
const registryFactory = await load('cqc-pass26-stage-registry');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('Cargo Train registers once and keeps the separate PSP sequel and Atlas identities', async () => {
  vm.runInContext(source, sandbox);
  assert.equal(sandbox.CQC_STAGE_LAYER_DATA, catalog);
  assert.equal(catalog.stages.length, 1);
  assert.equal(stage.id, id);
  assert.deepEqual([...engine.validateStage(stage)], []);
  assert.equal(stage.review.absolute1to1Certified, false);
  assert.equal(stage.geometry.collisionChange, false);
  const core = [], versus = [];
  assert.equal(bridge.appendCoreStages(core), 1);
  assert.equal(bridge.appendCoreStages(core), 0);
  assert.equal(bridge.appendVersusStages(versus), 1);
  assert.equal(bridge.appendVersusStages(versus), 0);
  assert.equal(core[0].episodeId, 'acid2');
  assert.equal(versus[0].ep, 'AC!D 2');
  assert.equal(bridge.resolve(id, 'core'), id);
  assert.equal(bridge.resolve(id, 'episode'), id);
  const registry = registryFactory.createRegistry({ catalog, renderer: engine.createRenderer(catalog), validateStage: engine.validateStage });
  assert.equal(registry.resolve(id, { titleID: 'acid2' }).id, id);
  assert.equal(registry.resolve(id, { titleID: 'acid' }), null);
  const atlas = JSON.parse(await readFile(new URL('data/cqc-p63-source-atlas.json', runtime)));
  const archive = atlas.assets.find(asset => asset.id === 'acid2-cargo-train');
  assert.equal(archive.combatReady, false);
  assert.equal(sha(await readFile(new URL('assets/p63/acid2-cargo-train.png', runtime))), archive.sha256);
  assert.ok(stage.layers.every(layer => layer.sha256 !== archive.sha256));
});

test('six native PNGs are discoverable from the runtime script, two captures stay documentation only', async () => {
  const files = new Set(stage.layers.map(layer => layer.file));
  assert.equal(files.size, 6);
  const discovered = discoverReferences(source, script, files);
  assert.deepEqual(discovered.references, [...files].sort());
  assert.deepEqual(discovered.omittedReferences.filter(isRuntimePath), []);
  for (const layer of stage.layers) {
    const bytes = await readFile(new URL(layer.file, runtime));
    assert.equal(sha(bytes), layer.sha256);
    assert.equal(bytes.length, layer.bytes);
    assert.equal(bytes.readUInt32BE(0), 0x89504e47);
    assert.equal(bytes.readUInt32BE(16), layer.width);
    assert.equal(bytes.readUInt32BE(20), layer.height);
    assert.equal(bytes[25], layer.transparent ? 6 : 2);
    const { sourceRect, rect } = layer;
    assert.ok(Math.abs(rect.width / rect.height - sourceRect.width / sourceRect.height) < 1e-8);
  }
  assert.equal(stage.references.length, 2);
  for (const ref of stage.references) {
    assert.equal(isRuntimePath(ref.file), false);
    assert.equal(sha(await readFile(new URL(ref.file, project))), ref.sha256);
  }
});

test('the deck, foreground and sky cover camera extremes and no moving layer can move the floor', () => {
  const deck = stage.layers.find(layer => layer.role === 'ground');
  const face = stage.layers.find(layer => layer.role === 'foreground');
  assert.equal(face.parallax, deck.parallax);
  const row = deck.rect.y + (stage.registration.nativeGroundSourceY - deck.sourceRect.y) *
    deck.rect.height / deck.sourceRect.height;
  assert.equal(row, 568);
  for (const camera of [-220, 0, 220]) for (const zoom of [.75, .78, .9, 1, 1.15, 1.24]) {
    const options = { camera, zoom };
    for (const layer of stage.layers.filter(layer => !layer.railScroll)) {
      const t = engine.layerTransform(layer, options);
      const x = t.x + layer.rect.x * t.scale;
      assert.ok(x <= 0 && x + layer.rect.width * t.scale >= 1280, layer.id);
      if (layer.role === 'sky') assert.ok(t.y + layer.rect.y * t.scale <= 0);
      if (layer.role === 'foreground') assert.ok(t.y + layer.rect.y * t.scale >= 609);
      if (layer.role === 'ground') {
        assert.equal(t.y + row * t.scale, 568);
        assert.ok(t.y + (layer.rect.y + layer.rect.height) * t.scale >= 720);
      }
    }
  }
});

test('the rail renderer rejects moving a floor, changing stages, unbounded repetition or nonfinite speed', () => {
  const invalid = (change) => {
    const modified = structuredClone(stage);
    change(modified);
    assert.ok(engine.validateStage(modified).some(msg => msg.includes('Rail motion')));
  };
  invalid(s => { s.id = 'another_stage'; });
  invalid(s => { s.layers.find(l => l.role === 'ground').railScroll = s.layers[1].railScroll; });
  invalid(s => { s.layers[1].railScroll.segments = 100; });
  invalid(s => { s.layers[1].railScroll.period = 0; });
  invalid(s => { s.layers[1].railScroll.speed = Infinity; });
});

test('scenery travels at three independent speeds, keeps identical paused frames, respects reduced motion and culls hidden tiles', async () => {
  class Image {
    naturalWidth = 1672;
    naturalHeight = 941;
    set src(value) { this.name = value.split('/').pop().split('.')[0]; this.onload(); }
  }
  let reduced = false;
  const renderer = engine.createRenderer(catalog, { Image, reducedMotion: () => reduced });
  assert.equal(await renderer.preload(id), true);
  assert.equal(renderer.cacheInfo().images, 6);
  const commands = [];
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, beginPath() {}, rect() {}, clip() {},
    drawImage(image, sx, sy, sw, sh, x, y, w, h) { commands.push({ name: image.name, x, y, w, h }); }
  };
  function render(time, motion = true) {
    const options = { time, motion };
    commands.length = 0;
    assert.ok(renderer.drawBackground(ctx, id, options));
    assert.ok(renderer.drawForeground(ctx, id, options));
    assert.equal(renderer.cacheInfo().pinnedStages.length, 0);
    return commands.slice();
  }
  const start = render(0);
  assert.deepEqual(render(.1).filter(d => d.name === 'container' || d.name === 'fascia'), start.slice(-2));
  assert.deepEqual(render(5), render(5));
  assert.deepEqual(render(5, false), start);
  reduced = true;
  assert.deepEqual(render(5), start);
  reduced = false;
  const x = (name, time) => render(time).find(d => d.name === name).x;
  for (const layer of stage.layers.filter(l => l.railScroll)) {
    const t = layer.id === 'wagons' ? 5 : 0;
    const dx = x(layer.id, t + .1) - x(layer.id, t);
    assert.ok(Math.abs(dx + layer.railScroll.speed * .1) < 1e-8);
    assert.equal(x(layer.id, t + layer.railScroll.period / layer.railScroll.speed), x(layer.id, t));
  }
  assert.equal(render(16).some(d => d.name === 'cutting'), false);
  assert.equal(render(5).some(d => d.name === 'wagons'), true);
  for (let t = 0; t < 75; t += .25) {
    const draws = render(t);
    assert.ok(draws.length <= 9);
    assert.ok(draws.every(d => d.x < 1280 && d.x + d.w > 0));
  }
});

test('all six stage consumers load the extension before taking the renderer snapshot', async () => {
  for (const page of ['core-v032', 'unified-versus-v055', 'arsenal-files-v044', 'support-network-v053',
    'chronicles-v056', 'episode-archives-v052']) {
    const html = await readFile(new URL('modules/' + page + '.html', runtime), 'utf8');
    assert.equal(html.split(script).length, 2, page);
    assert.ok(html.indexOf(script) < html.indexOf('src/cqc-stage-layers.js'), page);
  }
});
