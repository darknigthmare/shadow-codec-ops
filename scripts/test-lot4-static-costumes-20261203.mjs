import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const script = 'src/cqc-lot4-static-costumes-20261203.js';
const receiptName = 'CQC_LOT4_STATIC_COSTUMES_20261203';
const review = JSON.parse(await readFile(new URL('../docs/cqc-reprise/2026-12-03/lot4/qa/costumes/accepted-art.json', import.meta.url), 'utf8'));

async function install() {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout});
  for (const file of ['src/cqc-sprite-catalog.js', 'src/cqc-sprite-renderer.js',
    'src/cqc-pass17-costumes.js', 'src/cqc-pass19-costume-request-data.js',
    'src/cqc-pass19-costumes.js', 'src/cqc-pass21-wardrobe-policy.js',
    'src/cqc-parallaxe-static-costumes.js', 'src/cqc-missing-static-costumes-20261203.js',
    'src/cqc-lot3-static-costumes-20261203.js']) {
    vm.runInContext(await readFile(new URL(file, runtime), 'utf8'), root, {filename:file});
  }
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG);
  const previous = JSON.parse(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG));
  const native = JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG);
  const source = await readFile(new URL(script, runtime), 'utf8');
  vm.runInContext(source, root, {filename:script});
  return {root, previous, native, source};
}

test('reviewed LOT4 costumes register once, keep previous costumes and preserve original actors', async () => {
  const {root, previous, native, source} = await install();
  const receipt = root[receiptName];
  const expected = review.costumes.map(row => row.uid + ':' + row.id).sort();
  assert.equal(new Set(expected).size, expected.length);
  assert.equal(receipt.requested, expected.length);
  assert.equal(receipt.accepted, expected.length);
  assert.equal(receipt.pending.length, 0);
  assert.deepEqual(Array.from(receipt.keys).sort(), expected);
  for (const [uid, options] of Object.entries(previous.entries)) {
    for (const entry of options.options) {
      const current = root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(option => option.id === entry.id);
      assert.deepEqual(JSON.parse(JSON.stringify(current)), entry);
    }
  }
  for (const {uid, id} of review.costumes) {
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, id), true);
    assert.equal(root.CQC_PASS19_COSTUMES.fighterFor({uid}, 0).costume, id);
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, 'original'), true);
    assert.equal(Object.hasOwn(root.CQC_PASS19_COSTUMES.fighterFor({uid}, 0), 'costume'), false);
  }
  const before = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  receipt.install();
  vm.runInContext(source, root, {filename:script});
  assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), before);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG), native);
});

test('both native views match independently reviewed source hashes and preserve stature and support axes', async () => {
  const {root} = await install();
  const cache = new Map();
  for (const row of review.costumes) {
    const entry = root.CQC_COMBAT_SPRITES.getEntry(row.uid, {costume:row.id});
    assert.equal(entry.coverage, 'static-pose');
    assert.equal(entry.mirror, false);
    assert.equal(entry.displayHeight, root.CQC_COMBAT_SPRITES.getEntry(row.uid)?.displayHeight ?? row.baseDisplayHeight);
    if (row.id === 'retro') assert.equal(entry.renderStyle, 'pixel');
    for (const actions of [entry.actions, entry.oppositeActions]) {
      assert.deepEqual(Object.keys(actions), ['idle']);
      const frame = actions.idle.frames[0];
      if (!cache.has(frame.file)) cache.set(frame.file, await readFile(new URL(frame.file, runtime)));
      const bytes = cache.get(frame.file);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256, row.uid + ':' + row.id);
      assert.equal(frame.sha256, row.sha256);
      assert.equal(bytes.readUInt32BE(0), 0x89504e47);
      assert.ok(frame.rect[0] >= 0 && frame.rect[1] >= 0);
      assert.ok(frame.rect[0] + frame.rect[2] <= bytes.readUInt32BE(16));
      assert.ok(frame.rect[1] + frame.rect[3] <= bytes.readUInt32BE(20));
      const bounds = frame.previewStatureBounds;
      assert.ok(bounds.top >= 0 && bounds.bottom <= frame.rect[3]);
      assert.ok(Math.abs((bounds.bottom - bounds.top) - entry.sourceFrameHeights[frame.file]) < .001);
      assert.ok(Math.abs(bounds.bottom - frame.pivot[1] * frame.rect[3]) < .001);
      assert.ok(Math.abs(frame.previewDatumX - frame.pivot[0] * frame.rect[2]) < .001);
    }
  }
});

test('Core and Versus install LOT4 before wardrobe binding and expose durable evidence only', async () => {
  for (const file of ['modules/core-v032.html', 'modules/unified-versus-v055.html']) {
    const page = await readFile(new URL(file, runtime), 'utf8');
    const include = 'src="../' + script + '"';
    assert.equal(page.split(include).length, 2);
    assert.ok(page.indexOf(include) > page.indexOf('src="../src/cqc-lot3-static-costumes-20261203.js"'));
    assert.ok(page.indexOf(include) < page.indexOf('src="../src/cqc-pass19-native-wardrobe-binding.js"'));
  }
  const source = await readFile(new URL(script, runtime), 'utf8');
  assert.equal(source.includes('/tmp/'), false);
  assert.equal(source.includes('/workspace/'), false);
});
