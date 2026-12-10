import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const script = 'src/cqc-lot3-static-costumes-20261203.js';
const expected = [
  "core__venom:leather-jacket",
  "core__venom:sv-sneaking-suit",
  "core__venom:wetwork",
  "core__snake:mgs3-scientist-uniform",
  "core__snake:mgs3-tuxedo",
  "core__snake:mgs3-officer-raikov-mask",
  "core__snake:mgs3-us-ceremony-uniform",
  "core__snake:mgs3-officer-unmasked",
  "core__snake:mgs3-maintenance-uniform",
  "core__raiden_mgs4:zombie",
  "core__raiden_mgs4:furry",
  "pass40__raiden_r00:survive",
  "core__raiden_mgs4:metalgear",
  "pass40__raiden_r00:zombie",
  "pass40__raiden_r00:metalgear",
  "core__quiet:zombie",
  "core__quiet:metalgear",
  "roster50__kaz_mgsv:survive",
  "roster50__kaz_mgsv:zombie",
  "roster50__kaz_mgsv:furry",
  "roster50__kaz_mgsv:metalgear"
];
const heights = {
  "core__venom": 230,
  "core__snake": 220,
  "core__raiden_mgs4": 230,
  "pass40__raiden_r00": 222,
  "core__quiet": 230,
  "roster50__kaz_mgsv": 204
};
const r00 = 'pass40__raiden_r00';

async function createRuntime(nativeR00 = false) {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout});
  const files = ['src/cqc-sprite-catalog.js'];
  if (nativeR00) files.push('src/cqc-pass40-r00-sprite-catalog.js');
  files.push('src/cqc-sprite-renderer.js', 'src/cqc-pass17-costumes.js',
    'src/cqc-pass19-costume-request-data.js', 'src/cqc-pass19-costumes.js',
    'src/cqc-pass21-wardrobe-policy.js', 'src/cqc-parallaxe-static-costumes.js');
  for (const file of files) vm.runInContext(await readFile(new URL(file, runtime), 'utf8'), root, {filename:file});
  root.CQC_PASS21_WARDROBE_POLICY.install();
  vm.runInContext(await readFile(new URL('src/cqc-missing-static-costumes-20261203.js', runtime), 'utf8'), root);
  const previous = root.CQC_PASS19_COSTUMES.addRoster;
  const calls = [];
  const predecessor = function () {
    const result = previous.apply(this, arguments);
    calls.push({receiver:this, result});
    return result;
  };
  root.CQC_PASS19_COSTUMES.addRoster = predecessor;
  const source = await readFile(new URL(script, runtime), 'utf8');
  vm.runInContext(source, root, {filename:script});
  return {root, calls, predecessor, source};
}

async function admitR00(root) {
  vm.runInContext(await readFile(new URL('src/cqc-pass40-r00-native.js', runtime), 'utf8'), root);
  return root.CQC_PASS40_R00_NATIVE.install([]);
}

test('Core keeps 18 admitted options and defers the three unavailable R-00 options without inventing an actor', async () => {
  const {root, source} = await createRuntime();
  const receipt = root.CQC_LOT3_STATIC_COSTUMES_20261203;
  assert.equal(receipt.requested, 21);
  assert.equal(receipt.accepted, 18);
  assert.equal(receipt.pending.length, 3);
  assert.ok(Array.from(receipt.pending).every(key => key.startsWith(r00 + ':')));
  assert.equal(root.CQC_COMBAT_SPRITES.has(r00), false);
  assert.equal(root.CQC_PASS19_COSTUME_REQUEST_DATA.entries[r00], undefined);
  assert.equal(root.CQC_MISSING_STATIC_COSTUMES_20261203.accepted, 24);
  assert.equal(root.CQC_PARALLAXE_STATIC_COSTUMES.accepted, 7);
  const before = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  receipt.install();
  vm.runInContext(source, root, {filename:script});
  assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), before);
  assert.equal(receipt.accepted, 18);
});

test('the real late roster admission installs R-00 once and preserves addRoster return and rejection semantics', async () => {
  const {root, calls, predecessor} = await createRuntime(true);
  const api = root.CQC_PASS19_COSTUMES;
  const receipt = root.CQC_LOT3_STATIC_COSTUMES_20261203;
  assert.equal(receipt.accepted, 18);
  const marker = {};
  assert.equal(api.addRoster.call(marker, []), 0);
  assert.equal(calls.at(-1).receiver, marker);
  assert.equal(calls.at(-1).result, 0);
  assert.throws(() => api.addRoster([{uid:'unknown-identity', requests:[]}]), /Corps natif approuvé absent/);
  assert.equal(receipt.accepted, 18);
  assert.deepEqual(Array.from((await admitR00(root)).added), [r00]);
  assert.equal(receipt.accepted, 21);
  assert.equal(receipt.pending.length, 0);
  assert.deepEqual(Array.from(receipt.keys).sort(), [...expected].sort());
  assert.equal(api.addRoster, predecessor);
  assert.equal(calls.at(-1).result, 1);
  for (const key of expected) {
    const [uid, id] = key.split(':');
    const original = JSON.stringify(root.CQC_COMBAT_SPRITES.getEntry(uid));
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, id), true);
    assert.equal(api.fighterFor({uid}, 0).costume, id);
    assert.equal(api.status(uid, id).art, 'static-pose');
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, 'original'), true);
    assert.equal(Object.hasOwn(api.fighterFor({uid}, 0), 'costume'), false);
    assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITES.getEntry(uid)), original);
  }
  receipt.install();
  assert.equal(receipt.accepted, 21);
});

test('a wrapper installed later remains installed after the pending roster completes', async () => {
  const {root} = await createRuntime(true);
  const api = root.CQC_PASS19_COSTUMES;
  const wrapped = api.addRoster;
  const later = function () { return wrapped.apply(this, arguments); };
  api.addRoster = later;
  await admitR00(root);
  assert.equal(root.CQC_LOT3_STATIC_COSTUMES_20261203.accepted, 21);
  assert.equal(api.addRoster, later);
});

test('42 views retain native hashes, complete crops, body stature and source-calibrated datum', async () => {
  const {root} = await createRuntime(true);
  await admitR00(root);
  for (const key of expected) {
    const [uid, id] = key.split(':');
    const entry = root.CQC_COMBAT_SPRITES.getEntry(uid, {costume:id});
    assert.equal(entry.coverage, 'static-pose');
    assert.equal(entry.mirror, false);
    assert.equal(entry.displayHeight, root.CQC_COMBAT_SPRITES.getEntry(uid)?.displayHeight ?? heights[uid]);
    for (const actions of [entry.actions, entry.oppositeActions]) {
      assert.deepEqual(Object.keys(actions), ['idle']);
      const frame = actions.idle.frames[0];
      const bytes = await readFile(new URL(frame.file, runtime));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), frame.sha256);
      assert.equal(bytes.readUInt32BE(0), 0x89504e47);
      assert.ok(frame.rect[0] + frame.rect[2] <= bytes.readUInt32BE(16));
      assert.ok(frame.rect[1] + frame.rect[3] <= bytes.readUInt32BE(20));
      const bounds = frame.previewStatureBounds;
      assert.ok(Math.abs((bounds.bottom - bounds.top) / entry.sourceFrameHeights[frame.file] - 1) < 1e-8);
      assert.ok(Math.abs(bounds.bottom - frame.pivot[1] * frame.rect[3]) < .001);
      assert.ok(Math.abs(frame.previewDatumX - frame.pivot[0] * frame.rect[2]) < .001);
    }
  }
});

test('both pages include LOT3 after the prior lot and before wardrobe binding, with durable source links', async () => {
  for (const file of ['modules/core-v032.html','modules/unified-versus-v055.html']) {
    const page = await readFile(new URL(file, runtime), 'utf8');
    const include = 'src="../' + script + '"';
    assert.equal(page.split(include).length, 2);
    assert.ok(page.indexOf(include) > page.indexOf('src="../src/cqc-missing-static-costumes-20261203.js"'));
    assert.ok(page.indexOf(include) < page.indexOf('src="../src/cqc-pass19-native-wardrobe-binding.js"'));
  }
  const source = await readFile(new URL(script, runtime), 'utf8');
  assert.equal(source.includes('/tmp/'), false);
  assert.equal(source.includes('/workspace/'), false);
});
