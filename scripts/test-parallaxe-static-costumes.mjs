import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const uid = 'oc__parallaxe';
const expected = ['nextgen', 'cyborg', 'survive', 'metalgear', 'tuxedo', 'zombie', 'furry'];
const script = 'src/cqc-parallaxe-static-costumes.js';
async function createRuntime() {
  const context = vm.createContext({ URL, console, setTimeout, clearTimeout });
  for (const file of [
    'src/cqc-sprite-catalog.js',
    'src/cqc-sprite-renderer.js',
    'src/cqc-pass17-costumes.js',
    'src/cqc-pass19-costume-request-data.js',
    'src/cqc-pass19-costumes.js',
    'src/cqc-pass21-wardrobe-policy.js'
  ]) {
    vm.runInContext(await readFile(new URL(file, runtime), 'utf8'), context, { filename: file });
  }
  context.CQC_PASS21_WARDROBE_POLICY.install();
  const original = JSON.stringify(context.CQC_COMBAT_SPRITES.getEntry(uid));
  const source = await readFile(new URL(script, runtime), 'utf8');
  vm.runInContext(source, context, { filename: script });
  return { context, source, original };
}

// Exercise the real validation and selector APIs, including the cyborg policy wrapper.
test('seven static costumes register under Parallaxe and preserve his original body', async () => {
  const { context: root, source, original } = await createRuntime();
  const options = root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options;
  assert.deepEqual(Array.from(options, option => option.id), ['original', ...expected]);
  assert.equal(root.CQC_PARALLAXE_STATIC_COSTUMES.accepted, 7);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITES.getEntry(uid)), original);
  assert.equal(Object.keys(root.CQC_COMBAT_COSTUME_CATALOG.entries).filter(key => key === uid).length, 1);
  vm.runInContext(source, root, { filename: script });
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.length, 8);
  for (const id of expected) {
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, id), true);
    assert.equal(root.CQC_PASS19_COSTUMES.fighterFor({ uid }, 0).costume, id);
    assert.equal(root.CQC_PASS19_COSTUMES.status(uid, id).art, 'static-pose');
  }
  assert.equal(root.CQC_COSTUMES_PASS17.select(0, uid, 'original'), true);
  assert.equal(Object.hasOwn(root.CQC_PASS19_COSTUMES.fighterFor({ uid }, 0), 'costume'), false);
});

test('both drawn directions retain complete source crops and the same displayed stature and floor', async () => {
  const { context: root } = await createRuntime();
  for (const id of expected) {
    const entry = root.CQC_COMBAT_SPRITES.getEntry(uid, { costume: id });
    assert.equal(entry.mirror, false);
    assert.equal(entry.coverage, 'static-pose');
    assert.deepEqual(Object.keys(entry.actions), ['idle']);
    assert.deepEqual(Object.keys(entry.oppositeActions), ['idle']);
    for (const actions of [entry.actions, entry.oppositeActions]) {
      const frame = actions.idle.frames[0];
      const image = await readFile(new URL(frame.file, runtime));
      assert.equal(createHash('sha256').update(image).digest('hex'), frame.sha256);
      assert.equal(image.readUInt32BE(0), 0x89504e47);
      const width = image.readUInt32BE(16), height = image.readUInt32BE(20);
      assert.ok(frame.rect[0] + frame.rect[2] <= width);
      assert.ok(frame.rect[1] + frame.rect[3] <= height);
      assert.ok(width >= 1200 && height >= 800);
      const body = frame.previewStatureBounds;
      assert.ok(Math.abs(entry.displayHeight * (body.bottom - body.top) / entry.sourceFrameHeights[frame.file] - 230) < 1e-8);
      assert.ok(Math.abs(body.bottom - frame.pivot[1] * frame.rect[3]) < 1e-8);
    }
    const right = entry.actions.idle.frames[0], left = entry.oppositeActions.idle.frames[0];
    assert.notEqual(right.file, left.file);
    assert.ok(right.rect[0] + right.rect[2] <= left.rect[0]);
    assert.equal(root.CQC_COMBAT_SPRITES.selectFrame(entry, { walk: true }).action, 'idle');
  }
});

test('Core and Versus include the costume registration before the wardrobe is mounted', async () => {
  for (const file of ['modules/core-v032.html', 'modules/unified-versus-v055.html']) {
    const source = await readFile(new URL(file, runtime), 'utf8');
    const addition = source.indexOf('src="../' + script + '"');
    assert.ok(addition > source.indexOf('src="../src/cqc-pass21-wardrobe-policy.js"'));
    assert.ok(addition < source.indexOf('src="../src/cqc-pass19-native-wardrobe-binding.js"'));
    assert.equal(source.split('src="../' + script + '"').length, 2);
  }
});
