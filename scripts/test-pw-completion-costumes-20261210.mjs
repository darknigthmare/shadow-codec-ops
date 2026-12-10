import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access, readFile, readdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import test from 'node:test';

const repository = new URL('../', import.meta.url);
const runtime = new URL('public/cqc/', repository);
const dossier = new URL('docs/cqc-reprise/2026-12-10/pw-completion/', repository);
const scriptName = 'src/cqc-pw-completion-costumes-20261210.js';
const source = await readFile(new URL(scriptName, runtime), 'utf8');
const oldSource = await readFile(new URL('src/cqc-reconciled-static-costumes-20261210.js', runtime), 'utf8');
const reviewBytes = await readFile(new URL('qa/art-review.json', dossier));
const review = JSON.parse(reviewBytes);
const approved = review.costumes.filter(row => row.status === 'approved');
const held = review.costumes.filter(row => row.status === 'hold');
const options = JSON.parse(await readFile(new URL('admission/approved-options.json', dossier)));
const bindings = JSON.parse(await readFile(new URL('admission/reviewed-bindings.json', dossier)));
const baseline = JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-costume-catalog.json.gz', repository))));
const snapshots = Object.fromEntries(await Promise.all(['default', 'optin'].map(async name => [name, JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-10/recovery/snapshots/final-' + name + '-runtime.json.gz', repository))))])));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const key = row => row.uid + ':' + (row.runtimeCostumeId || row.id);
const oldPW = ['pw-tuxedo', 'pw-sneaking-suit', 'pw-jungle-fatigues-navy-blue', 'pw-jungle-fatigues-red', 'pw-jungle-fatigues-green', 'pw-jungle-fatigues-water'];

async function combatRuntime({install = true, alias = false, Image} = {}) {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout, ...(Image ? {Image} : {})});
  for (const file of ['src/cqc-sprite-catalog.js', 'src/cqc-sprite-renderer.js', 'src/cqc-pass17-costumes.js', 'src/cqc-pass19-costume-request-data.js', 'src/cqc-pass19-costumes.js', 'src/cqc-pass21-wardrobe-policy.js']) {
    vm.runInContext(await readFile(new URL(file, runtime), 'utf8'), root, {filename: file});
  }
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
  root.CQC_COMBAT_COSTUME_CATALOG = plain(baseline);
  const configured = root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG);
  assert.equal(configured.accepted, 208);
  assert.deepEqual(plain(configured.rejected), []);
  vm.runInContext(oldSource, root, {filename: 'src/cqc-reconciled-static-costumes-20261210.js'});
  assert.equal(root.CQC_RECONCILED_COMBAT_COSTUMES_20261210.accepted, 6);
  if (alias) {
    const samePeriod = plain(options[0]);
    samePeriod.option.id = 'same-period-white-already-reviewed';
    root.CQC_PASS19_COSTUMES.registerBatch([samePeriod]);
  }
  const previous = plain(root.CQC_COMBAT_COSTUME_CATALOG);
  const native = JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG);
  if (install) vm.runInContext(source, root, {filename: scriptName});
  return {root, previous, native, api: root.CQC_PW_COMPLETION_COSTUMES_20261210};
}

// The published baselines include lazy descriptors as well as native options.
// Admission itself still runs through the real native validator/registerBatch.
function pairs(root, snapshot) {
  const found = new Set();
  for (const row of snapshot.rows) {
    for (const option of root.CQC_COMBAT_COSTUME_CATALOG.entries[row.uid]?.options || []) if (option.id !== 'original') found.add(row.uid + ':' + option.id);
    for (const option of row.available || []) if (option.id !== 'original') found.add(row.uid + ':' + option.id);
  }
  return found;
}

function transportImage(failFile = null) {
  const requested = [];
  // This transport double reads native IHDR dimensions. It tests readiness and
  // decode-failure propagation; it does not substitute for browser/art review.
  class NativePNGTransport {
    set src(value) {
      this.url = value; requested.push(value);
      readFile(new URL(value)).then(bytes => {
        this.naturalWidth = bytes.readUInt32BE(16);
        this.naturalHeight = bytes.readUInt32BE(20);
        this.onload?.();
      }, () => this.onerror?.());
    }
    decode() { return this.url.endsWith(failFile || '\u0000') ? Promise.reject(Error('deliberate native decode failure')) : Promise.resolve(); }
  }
  return {Image: NativePNGTransport, requested};
}

test('the 11 admissions are exactly the independent signed pairs, with 15 explicit holds', () => {
  assert.equal(sha(reviewBytes), '8b5733282795a5341ea298b971eac3fcd36b9f27f0ed82f255e1ed8d6a7f433a');
  assert.deepEqual(review.counts, {requested: 26, approved: 11, hold: 15, rejected: 0});
  assert.equal(bindings.reviewSHA256, sha(reviewBytes));
  assert.equal(bindings.approved, 11); assert.equal(bindings.blocked, 15); assert.equal(bindings.views, 22);
  assert.deepEqual(options.map(row => row.uid + ':' + row.option.id).sort(), approved.map(key).sort());
  assert.deepEqual(bindings.costumes.map(key).sort(), approved.map(key).sort());
  for (const row of approved) {
    const option = options.find(item => item.option.id === row.runtimeCostumeId).option;
    const binding = bindings.costumes.find(item => item.id === row.runtimeCostumeId);
    assert.equal(row.uid, 'core__snake_pw');
    assert.equal(row.verdict, 'accepted_closest');
    assert.equal(row.geometryValidated, true); assert.equal(row.nativePixelBytesUnchanged, true);
    assert.equal(row.rightPhysicallyViewed, true); assert.equal(row.leftPhysicallyViewed, true);
    assert.equal(option.family, 'canonical'); assert.equal(option.provenance.sourceUID, row.uid);
    assert.equal(option.label, option.provenance.costumeName);
    assert.equal(option.provenance.originalDesign, false); assert.equal(option.provenance.canonicalAppearanceAttested, true);
    assert.match(option.provenance.incarnation, /age39 in1974.*PSP2010/);
    assert.doesNotMatch(option.provenance.incarnation, /Battle Dress/);
    assert.equal(option.sprite.review.independentReportSHA256, sha(reviewBytes));
    assert.equal(option.sprite.review.signedPairProjectionSHA256, row.signedPairProjectionSHA256);
    assert.equal(binding.signedPairProjectionSHA256, row.signedPairProjectionSHA256);
    assert.equal(option.sprite.review.absolute1to1Certified, false);
    assert.equal(option.sprite.review.nativeUHD, false);
  }
});

test('real registration preserves 523/530 existing pairs and all six earlier PW costumes', async () => {
  const {root, previous, native, api} = await combatRuntime({install: false});
  assert.equal(pairs(root, snapshots.default).size, 523);
  assert.equal(pairs(root, snapshots.optin).size, 530);
  vm.runInContext(source, root, {filename: scriptName});
  const receipt = root.CQC_PW_COMPLETION_COSTUMES_20261210;
  assert.equal(api, undefined);
  assert.equal(receipt.requested, 26); assert.equal(receipt.approved, 11);
  assert.equal(receipt.accepted, 11); assert.equal(receipt.blocked, 15);
  assert.deepEqual(plain(receipt.pending), []); assert.deepEqual(plain(receipt.pendingReasons), []);
  assert.deepEqual(Array.from(receipt.keys).sort(), approved.map(key).sort());
  assert.deepEqual(Array.from(receipt.blockedReasons, row => row.key).sort(), held.map(key).sort());
  for (const row of receipt.blockedReasons) assert.ok(row.reason.startsWith('HOLD_'));
  assert.equal(pairs(root, snapshots.default).size, 534);
  assert.equal(pairs(root, snapshots.optin).size, 541);
  for (const [uid, record] of Object.entries(previous.entries)) for (const old of record.options) {
    assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(option => option.id === old.id)), old);
  }
  for (const id of oldPW) assert.equal(root.CQC_PASS19_COSTUMES.selectable('core__snake_pw', id), true);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG), native);
  for (const row of held) {
    assert.equal(root.CQC_PASS19_COSTUMES.selectable(row.uid, row.runtimeCostumeId), false);
    assert.equal(root.CQC_COMBAT_SPRITES.getEntry(row.uid, {costume: row.runtimeCostumeId}), null);
    assert.equal(root.CQC_COMBAT_SPRITES.preload(row.uid, {costume: row.runtimeCostumeId}), false);
  }
  const installed = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  receipt.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(root.CQC_PW_COMPLETION_COSTUMES_20261210, receipt);
  assert.equal(receipt.accepted, 11); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), installed);
});

test('canonical same-incarnation aliases remain selectable without a duplicate costume', async () => {
  const {root, api} = await combatRuntime({alias: true});
  assert.equal(api.approved, 11); assert.equal(api.accepted, 10); assert.equal(api.blocked, 15);
  assert.deepEqual(plain(api.pending), []);
  assert.deepEqual(plain(api.coveredExisting), [{requested: 'core__snake_pw:pw-jungle-fatigues-white', existing: 'core__snake_pw:same-period-white-already-reviewed'}]);
  assert.equal(root.CQC_PASS19_COSTUMES.selectable('core__snake_pw', 'same-period-white-already-reviewed'), true);
  assert.equal(root.CQC_PASS19_COSTUMES.selectable('core__snake_pw', 'pw-jungle-fatigues-white'), false);
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.filter(option => option.provenance?.costumeName === options[0].option.provenance.costumeName).length, 1);
});

test('an occupied ID with a different costume provenance remains unchanged and cannot become an implicit admission', async () => {
  const {root} = await combatRuntime({install: false});
  // Use an already validated, independently authored zombie option as a real
  // collision. No mock registerBatch or weakened validator is involved.
  const occupied = plain(root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.find(option => option.id === 'zombie'));
  occupied.id = options[0].option.id;
  root.CQC_PASS19_COSTUMES.registerBatch([{uid: 'core__snake_pw', option: occupied}]);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_PW_COMPLETION_COSTUMES_20261210;
  assert.equal(api.accepted, 10); assert.equal(api.blocked, 15);
  assert.deepEqual(plain(api.pending), ['core__snake_pw:' + occupied.id]);
  assert.deepEqual(plain(api.coveredExisting), []);
  assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.find(option => option.id === occupied.id)), occupied);
  const catalog = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(api.accepted, 10); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), catalog);
});

test('a same-UID canonical ID collision cannot claim coverage for a different official costume name', async () => {
  const {root} = await combatRuntime({install: false});
  const auscam = plain(options.find(row => row.option.id === 'pw-jungle-fatigues-auscam'));
  auscam.option.id = 'pw-jungle-fatigues-white';
  root.CQC_PASS19_COSTUMES.registerBatch([auscam]);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_PW_COMPLETION_COSTUMES_20261210;
  assert.equal(api.accepted, 9); assert.equal(api.blocked, 15);
  assert.deepEqual(plain(api.pending), ['core__snake_pw:pw-jungle-fatigues-white']);
  assert.deepEqual(plain(api.coveredExisting), [{requested: 'core__snake_pw:pw-jungle-fatigues-auscam', existing: 'core__snake_pw:pw-jungle-fatigues-white'}]);
  assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.find(option => option.id === auscam.option.id)), auscam.option);
  const catalog = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  api.install(); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), catalog);
});

test('all 22 native views retain signed bytes, source rectangles, independent directions and per-file stature', async () => {
  const {root} = await combatRuntime();
  const rightFiles = new Set(); const leftFiles = new Set();
  for (const row of bindings.costumes) {
    const signed = approved.find(item => item.runtimeCostumeId === row.id);
    const entry = root.CQC_COMBAT_SPRITES.getEntry(row.uid, {costume: row.id});
    assert.equal(entry.mirror, false); assert.equal(entry.fallbackMissingActions, false);
    assert.equal(entry.coverage, 'static-pose'); assert.equal(entry.displayHeight, 230);
    const forward = entry.actions.idle.frames[0], backward = entry.oppositeActions.idle.frames[0];
    assert.notEqual(forward.file, backward.file); assert.notEqual(forward.sha256, backward.sha256);
    for (const [direction, actions] of [['right', entry.actions], ['left', entry.oppositeActions]]) {
      assert.deepEqual(Object.keys(actions), ['idle']); assert.equal(actions.idle.frames.length, 1);
      const frame = actions.idle.frames[0], expected = row.directions[direction];
      const signedGeometry = signed.geometry[direction];
      const data = await readFile(new URL(frame.file, runtime));
      assert.equal(sha(data), signed[direction + 'SHA256']); assert.equal(frame.sha256, signed[direction + 'SHA256']);
      assert.deepEqual(plain(frame.rect), expected.rect); assert.deepEqual(plain(frame.pivot), expected.pivot);
      assert.deepEqual(plain(frame.previewStatureBounds), expected.previewStatureBounds);
      for (const field of ['rect', 'pivot', 'previewDatumX', 'previewStatureBounds']) assert.deepEqual(plain(frame[field]), signedGeometry[field]);
      assert.equal(expected.bodyHeight, signedGeometry.bodyHeight);
      assert.deepEqual(expected.nativeDimensions, signedGeometry.nativeDimensions);
      assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], expected.nativeDimensions);
      assert.ok(frame.rect[0] >= 0 && frame.rect[1] >= 0 && frame.rect[0] + frame.rect[2] <= data.readUInt32BE(16) && frame.rect[1] + frame.rect[3] <= data.readUInt32BE(20));
      const bounds = frame.previewStatureBounds;
      assert.equal(entry.sourceFrameHeights[frame.file], expected.bodyHeight);
      assert.ok(Math.abs(bounds.bottom - bounds.top - expected.bodyHeight) < 1e-8);
      assert.ok(Math.abs(bounds.bottom - frame.pivot[1] * frame.rect[3]) < 1e-8);
      assert.ok(Math.abs(frame.previewDatumX - frame.pivot[0] * frame.rect[2]) < 1e-8);
      (direction === 'right' ? rightFiles : leftFiles).add(frame.file);
    }
  }
  assert.equal(rightFiles.size, 11); assert.equal(leftFiles.size, 11);
  for (const [id, height] of [['tree-bark', 503], ['dpm', 503], ['comrade', 502], ['g-and-j', 502]]) {
    const entry = root.CQC_COMBAT_SPRITES.getEntry('core__snake_pw', {costume: 'pw-jungle-fatigues-' + id});
    assert.equal(entry.sourceFrameHeights[entry.actions.idle.frames[0].file], height);
  }
  const naked = bindings.costumes.find(row => row.id === 'pw-naked');
  assert.equal(naked.historicalRightReplaced, true); assert.match(naked.rightSHA256, /^9d389234/);
});

test('approved previews share the body centre, floor and stature in both native facings', async () => {
  const {root} = await combatRuntime();
  const box = {x: 31, y: 17, width: 420, height: 610, padding: 18};
  let standingHeight = null, floor = null;
  for (const row of approved) {
    const fighter = {uid: row.uid, costume: row.runtimeCostumeId};
    assert.equal(root.CQC_PASS19_COSTUMES.displayHeight(fighter), 230);
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, row.runtimeCostumeId), true);
    assert.equal(root.CQC_PASS19_COSTUMES.fighterFor({uid: row.uid}, 0).costume, row.runtimeCostumeId);
    for (const face of [1, -1]) {
      const geometry = root.CQC_COMBAT_SPRITES.previewGeometry(fighter, box, face);
      assert.ok(geometry); assert.equal(geometry.face, face); assert.equal(geometry.staturePixels, 230);
      assert.ok(Math.abs(geometry.bodyX - (box.x + box.width / 2)) < 1e-8);
      assert.ok(Math.abs(geometry.x - geometry.bodyX) < 1e-8);
      assert.ok(Math.abs(geometry.y - geometry.floor) < 1e-8);
      assert.ok(Math.abs(geometry.datum.sourceX - geometry.datum.pivotX) < 1e-8);
      standingHeight ??= geometry.standingHeight; floor ??= geometry.floor;
      assert.ok(Math.abs(geometry.standingHeight - standingHeight) < 1e-8);
      assert.ok(Math.abs(geometry.floor - floor) < 1e-8);
    }
  }
  assert.equal(root.CQC_COSTUMES_PASS17.select(0, 'core__snake_pw', 'original'), true);
  assert.equal(Object.hasOwn(root.CQC_PASS19_COSTUMES.fighterFor({uid: 'core__snake_pw'}, 0), 'costume'), false);
});

test('held artwork is preserved by SHA outside runtime and never becomes a preload source', async () => {
  const relocations = JSON.parse(await readFile(new URL('admission/held-relocations.json', dossier)));
  assert.equal(relocations.count, 15); assert.equal(relocations.sourcePixelsChanged, false);
  assert.deepEqual(relocations.rows.map(key).sort(), held.map(key).sort());
  for (const row of relocations.rows) {
    assert.equal(row.runtimeAdmitted, false); assert.match(row.archivePath, /^docs\//);
    assert.equal(sha(await readFile(new URL(row.archivePath, repository))), row.sha256);
    if (row.oldRuntimePath) await assert.rejects(access(new URL(row.oldRuntimePath, repository)), {code: 'ENOENT'});
  }
  const nativeFiles = (await Promise.all(['right', 'left'].map(async side => (await readdir(new URL('assets/pw-completion-20261210/' + side + '/', runtime))).filter(name => name.endsWith('.png'))))).flat();
  assert.equal(nativeFiles.length, 22);
});

test('native preload decodes both directions and reports transport decode failure as not ready', async () => {
  const transport = transportImage();
  const {root} = await combatRuntime({Image: transport.Image});
  for (const row of approved) {
    assert.equal(root.CQC_COMBAT_SPRITES.preload(row.uid, {costume: row.runtimeCostumeId}), true);
    assert.equal(await root.CQC_PASS19_COSTUMES.whenReady({uid: row.uid, costume: row.runtimeCostumeId}), true);
    const status = root.CQC_COMBAT_SPRITES.status(row.uid, {costume: row.runtimeCostumeId});
    assert.equal(status.renderer, 'png'); assert.equal(status.coverage, 'static-pose'); assert.equal(status.ready, true);
  }
  assert.equal(new Set(transport.requested).size, 22);
  const failed = approved[0];
  for (const side of ['left', 'right']) {
    const target = 'assets/pw-completion-20261210/' + side + '/' + failed.runtimeCostumeId + '.png';
    const brokenTransport = transportImage(target);
    const broken = (await combatRuntime({Image: brokenTransport.Image})).root;
    const actor = {uid: failed.uid, costume: failed.runtimeCostumeId};
    assert.equal(await broken.CQC_PASS19_COSTUMES.whenReady(actor), false, side + ' decode must block readiness');
    const prepared = await broken.CQC_PASS19_COSTUMES.prepareSlots([actor, actor], {owner: 'pw-completion-decode-test-' + side});
    assert.equal(prepared.ready, false);
    assert.ok(Array.from(broken.CQC_COMBAT_SPRITES.status(actor.uid, actor).states).includes('failed'));
  }
});

test('without registration dependencies the module remains inert and keeps only approved work pending', () => {
  let network = 0;
  const root = vm.createContext({URL, fetch() { network++; throw Error('unexpected metadata fetch'); }});
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_PW_COMPLETION_COSTUMES_20261210;
  assert.equal(api.requested, 26); assert.equal(api.approved, 11); assert.equal(api.accepted, 0); assert.equal(api.blocked, 15);
  assert.deepEqual(Array.from(api.pending).sort(), approved.map(key).sort());
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(root.CQC_PW_COMPLETION_COSTUMES_20261210, api); assert.equal(network, 0);
  assert.equal(Object.hasOwn(root, 'CQC_COMBAT_COSTUME_CATALOG'), false);
});
