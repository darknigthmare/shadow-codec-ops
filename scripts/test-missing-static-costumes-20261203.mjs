import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const script = 'src/cqc-missing-static-costumes-20261203.js';
const expected = [
  ['core__boss', 'mgs3-boss-poncho-rokovoj'],
  ['core__snake', 'mgs3-crocodile-cap'],
  ['core__snake', 'mgs3-camo-barracuda'],
  ['core__snake', 'mgs3-camo-soviet-woodland'],
  ['core__snake', 'mgs3-sneaking-suit-post-injury'],
  ['core__snake', 'mgs3-camo-olive-drab'],
  ['core__venom', 'parasite-suit'],
  ['core__venom', 'battle-dress'],
  ['core__venom', 'sneaking-suit'],
  ['core__venom', 'olive-drab-scarf'],
  ['core__venom', 'golden-tiger'],
  ['core__venom', 'splitter'],
  ['core__meryl_mgs4', 'survive'],
  ['core__fortune', 'survive'],
  ['core__fortune', 'metalgear'],
  ['core__fortune', 'furry'],
  ['core__meryl_mgs4', 'furry'],
  ['core__meryl_mgs4', 'metalgear'],
  ['core__fox', 'zombie'],
  ['core__eva_mgs3', 'cyborg'],
  ['core__fox', 'survive'],
  ['core__fox', 'furry'],
  ['core__eva_mgs3', 'zombie'],
  ['core__eva_mgs3', 'metalgear']
];

async function createRuntime() {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout});
  for (const file of [
    'src/cqc-sprite-catalog.js',
    'src/cqc-sprite-renderer.js',
    'src/cqc-pass17-costumes.js',
    'src/cqc-pass19-costume-request-data.js',
    'src/cqc-pass19-costumes.js',
    'src/cqc-pass21-wardrobe-policy.js',
    'src/cqc-parallaxe-static-costumes.js'
  ]) {
    vm.runInContext(await readFile(new URL(file, runtime), 'utf8'), root, {filename: file});
  }
  root.CQC_PASS21_WARDROBE_POLICY.install();
  const originals = new Map(expected.map(([uid]) => [uid, JSON.stringify(root.CQC_COMBAT_SPRITES.getEntry(uid))]));
  const catalogBefore = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  const source = await readFile(new URL(script, runtime), 'utf8');
  vm.runInContext(source, root, {filename: script});
  return {root, originals, catalogBefore, source};
}

test('24 reviewed static options retain the same-era identity, selector behavior and original bodies', async () => {
  const {root, originals, source} = await createRuntime();
  assert.equal(root.CQC_MISSING_STATIC_COSTUMES_20261203.accepted, 24);
  assert.deepEqual(Array.from(root.CQC_MISSING_STATIC_COSTUMES_20261203.keys).sort(), expected.map(([uid,id]) => uid + ':' + id).sort());
  for (const [uid, id] of expected) {
    const option = root.CQC_PASS19_COSTUMES.optionFor(uid, id);
    assert.equal(option.provenance.sourceUID, uid);
    assert.equal(option.sprite.uid, uid);
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, id), true);
    assert.equal(root.CQC_PASS19_COSTUMES.fighterFor({uid}, 0).costume, id);
    assert.equal(root.CQC_PASS19_COSTUMES.status(uid, id).art, 'static-pose');
    assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITES.getEntry(uid)), originals.get(uid));
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, 'original'), true);
    assert.equal(Object.hasOwn(root.CQC_PASS19_COSTUMES.fighterFor({uid}, 0), 'costume'), false);
    if (option.family === 'canonical') {
      const request = root.CQC_PASS19_COSTUMES.requestFor(uid, 'canonical');
      assert.equal(request.canonicalEnumerationComplete, false);
      assert.equal(request.status, 'partial-reviewed-appearances');
    }
  }
  const after = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  vm.runInContext(source, root, {filename: script});
  assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), after);
  assert.equal(root.CQC_PARALLAXE_STATIC_COSTUMES.accepted, 7);
});

test('48 source views keep valid PNGs, distinct orientations, anatomical datum and native scale', async () => {
  const {root} = await createRuntime();
  for (const [uid, id] of expected) {
    const entry = root.CQC_COMBAT_SPRITES.getEntry(uid, {costume: id});
    const original = root.CQC_COMBAT_SPRITES.getEntry(uid);
    assert.equal(entry.coverage, 'static-pose');
    // Meryl's native base is attached by later production modules in the full app.
    assert.ok(original || uid === 'core__meryl_mgs4');
    assert.equal(entry.displayHeight, original?.displayHeight ?? 230);
    assert.equal(entry.mirror, false);
    assert.equal(root.CQC_COMBAT_SPRITES.selectFrame(entry, {walk: true}).action, 'idle');
    for (const actions of [entry.actions, entry.oppositeActions]) {
      assert.deepEqual(Object.keys(actions), ['idle']);
      const frame = actions.idle.frames[0];
      const bytes = await readFile(new URL(frame.file, runtime));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), frame.sha256);
      assert.equal(bytes.readUInt32BE(0), 0x89504e47);
      const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
      assert.ok(frame.rect[0] >= 0 && frame.rect[1] >= 0);
      assert.ok(frame.rect[0] + frame.rect[2] <= width && frame.rect[1] + frame.rect[3] <= height);
      const body = frame.previewStatureBounds;
      assert.ok(Math.abs((body.bottom - body.top) / entry.sourceFrameHeights[frame.file] - 1) < 1e-8);
      assert.ok(Math.abs(body.bottom - frame.pivot[1] * frame.rect[3]) < 1e-8);
      assert.ok(Math.abs(frame.previewDatumX - frame.pivot[0] * frame.rect[2]) < 1e-8);
    }
  }
  const cap = root.CQC_COMBAT_SPRITES.getEntry('core__snake', {costume:'mgs3-crocodile-cap'});
  assert.ok(cap.actions.idle.frames[0].previewStatureBounds.top > 0);
  const cyborg = root.CQC_PASS19_COSTUMES.optionFor('core__eva_mgs3', 'cyborg');
  assert.equal(root.CQC_PASS21_WARDROBE_POLICY.cyborgReason('core__eva_mgs3', cyborg), null);
});

test('both normal pages register the batch before the wardrobe is mounted', async () => {
  for (const file of ['modules/core-v032.html', 'modules/unified-versus-v055.html']) {
    const source = await readFile(new URL(file, runtime), 'utf8');
    const include = 'src="../' + script + '"';
    assert.equal(source.split(include).length, 2);
    assert.ok(source.indexOf(include) > source.indexOf('src="../src/cqc-pass21-wardrobe-policy.js"'));
    assert.ok(source.indexOf(include) < source.indexOf('src="../src/cqc-pass19-native-wardrobe-binding.js"'));
  }
});
