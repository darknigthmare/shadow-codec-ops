import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access, link, mkdir, mkdtemp, readFile, rm, unlink, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import test from 'node:test';

const repository = new URL('../', import.meta.url), runtime = new URL('public/cqc/', repository);
const dossier = new URL('docs/cqc-reprise/2026-12-10/cyborg20/', repository);
const scriptName = 'src/cqc-cyborg20-costumes-20261210.js';
const source = await readFile(new URL(scriptName, runtime), 'utf8');
const options = JSON.parse(await readFile(new URL('admission/approved-options.json', dossier)));
const bindings = JSON.parse(await readFile(new URL('admission/reviewed-bindings.json', dossier)));
const selection = JSON.parse(await readFile(new URL('input/selection.json', dossier)));
const reviewBytes = bindings.reviewFile ? await readFile(new URL(bindings.reviewFile, repository)) : null;
const review = reviewBytes ? JSON.parse(reviewBytes) : {costumes: []};
const policyBytes = bindings.policyReviewFile ? await readFile(new URL(bindings.policyReviewFile, repository)) : null;
const policyReview = policyBytes ? JSON.parse(policyBytes) : {rows: []};
const approved = review.costumes.filter(row => row.status === 'approved');
const held = review.costumes.filter(row => row.status === 'hold');
const baseline = JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-costume-catalog.json.gz', repository))));
const snapshots = Object.fromEntries(await Promise.all([['default', 'standard'], ['optin', 'optin']].map(async ([name, file]) => [name, JSON.parse(await readFile(new URL('docs/cqc-reprise/2026-12-10/bb-nextgen/qa/final-' + file + '-runtime.json', repository)))])));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const key = row => row.uid + ':' + (row.runtimeCostumeId || row.id);
const readRuntime = file => readFile(new URL(file, runtime), 'utf8');

async function combatRuntime({install = true, early = false, Image, storage = new Map(), moduleSource = source} = {}) {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout, AbortController,
    localStorage: {getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value)}, ...(Image ? {Image} : {})});
  root.window = root;
  if (early) vm.runInContext(moduleSource, root, {filename: scriptName});
  for (const file of ['src/cqc-sprite-catalog.js', 'src/cqc-pass16-sprite-catalog.js', 'src/cqc-pass18-sprite-catalog.js', 'src/cqc-pass18-retro-sprite-catalog.js', 'src/cqc-pass18-npc2-sprite-catalog.js', 'src/cqc-sprite-renderer.js', 'src/cqc-pass17-costumes.js', 'src/cqc-pass19-costume-request-data.js', 'src/cqc-pass19-costumes.js', 'src/cqc-pass21-wardrobe-policy.js']) vm.runInContext(await readRuntime(file), root, {filename: file});
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
  root.CQC_COMBAT_COSTUME_CATALOG = plain(baseline);
  assert.deepEqual(plain(root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG)), {accepted: 208, rejected: []});
  for (const file of ['src/cqc-reconciled-static-costumes-20261210.js', 'src/cqc-pw-completion-costumes-20261210.js', 'src/cqc-bb-nextgen-costumes-20261210.js', 'src/cqc-pass17-core-costumes.js', 'src/cqc-p74-team-controls.js', 'src/cqc-pass19-native-wardrobe-launch.js']) vm.runInContext(await readRuntime(file), root, {filename: file});
  for (const item of selection.rows) {
    const original = root.CQC_COMBAT_SPRITES.getEntry(item.uid);
    assert.ok(original, 'The real engine catalogue must supply Original: ' + item.uid);
    assert.equal(original.displayHeight, item.displayHeight);
    assert.equal(original.actions.idle.frames[0].sha256, item.baseOriginal.sha256);
  }
  const previous = plain(root.CQC_COMBAT_COSTUME_CATALOG), native = JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG);
  if (install) {if (early) root.CQC_CYBORG20_COSTUMES_20261210.install(); else vm.runInContext(moduleSource, root, {filename: scriptName});}
  return {root, previous, native, api: root.CQC_CYBORG20_COSTUMES_20261210};
}
function pairs(root, snapshot) {
  return new Set(snapshot.rows.flatMap(row => [...(root.CQC_COMBAT_COSTUME_CATALOG.entries[row.uid]?.options || []), ...(row.available || [])].filter(option => option.id !== 'original').map(option => row.uid + ':' + option.id)));
}
function transportImage(failFile = null) {
  const requested = [];
  class NativePNGTransport {
    set src(url) {this.url = url; requested.push(url); readFile(new URL(url)).then(bytes => {this.naturalWidth = bytes.readUInt32BE(16); this.naturalHeight = bytes.readUInt32BE(20); this.onload?.();}, () => this.onerror?.());}
    decode() {return this.url.endsWith(failFile || '\u0000') ? Promise.reject(Error('deliberate native decode failure')) : Promise.resolve();}
  }
  return {Image: NativePNGTransport, requested};
}

test('all twenty separate identities are accounted for and only independently signed pairs can be admitted', () => {
  assert.equal(selection.requested, 20); assert.equal(new Set(selection.rows.map(row => row.uid)).size, 20);
  assert.deepEqual(selection.before, {standard: 542, optin: 549, profiles: 380, optinProfiles: 381});
  assert.equal(snapshots.default.rows.length, 380); assert.equal(snapshots.optin.rows.length, 381);
  assert.equal(bindings.requested, 20); assert.equal(bindings.approved, approved.length);
  assert.equal(bindings.blocked, held.length); assert.equal(bindings.views, approved.length * 2);
  assert.deepEqual(options.map(row => row.uid + ':' + row.option.id).sort(), approved.map(key).sort());
  assert.deepEqual(bindings.costumes.map(key).sort(), approved.map(key).sort());
  if (reviewBytes) {assert.equal(bindings.reviewSHA256, sha(reviewBytes)); assert.equal(review.costumes.length, 20);
    assert.equal(bindings.policyReviewSHA256, sha(policyBytes)); assert.equal(policyReview.artReviewSHA256, sha(reviewBytes));}

  for (const row of approved) {
    const item = selection.rows.find(item => item.uid === row.uid), option = options.find(item => item.uid === row.uid).option;
    assert.equal(row.verdict, 'approved_closest_supported_static_pair');
    assert.equal(row.directionsIndependentlyAuthored, true); assert.equal(row.mirroringUsed, false);
    for (const field of ['geometryValidated', 'nativePixelBytesUnchanged', 'rightPhysicallyViewed', 'leftPhysicallyViewed']) assert.equal(row[field], true);
    assert.equal(row.signedPairProjectionSHA256, sha(JSON.stringify(row.signedPairProjection)));
    assert.deepEqual(row.signedPairProjection.geometry, row.geometry);
    assert.equal(option.id, 'cyborg'); assert.equal(option.family, 'cyborg'); assert.equal(option.label, 'Châssis cybernétique');
    assert.equal(option.provenance.kind, 'original-character-costume'); assert.equal(option.provenance.sourceUID, item.uid);
    assert.equal(option.provenance.authoredKind, 'original-design');
    assert.equal(option.sprite.costumeConcept.authoredKind, 'original-design');
    assert.equal(option.provenance.originalDesign, true); assert.equal(option.provenance.canonicalAppearanceAttested, false);
    assert.equal(option.sprite.displayHeight, item.displayHeight); assert.equal(option.sprite.coverage, 'static-pose');
    assert.equal(option.sprite.review.independentReportSHA256, sha(reviewBytes));
    assert.equal(option.sprite.review.independentPolicyReportSHA256, sha(policyBytes));
    const policy = policyReview.rows.find(item => item.uid === row.uid);
    assert.deepEqual(option.sprite.costumeConcept.identityCodes, policy.identityCodes);
    for (const field of ['MGRDesignReviewed', 'fullCyberneticBodyReviewed', 'personalizedDesignReviewed']) assert.equal(option.assetReview[field], true);
    assert.equal(option.sprite.review.signedPairProjectionSHA256, row.signedPairProjectionSHA256);
    assert.equal(option.sprite.review.absolute1to1Certified, false);
  }
});

test('real registration keeps all 542/549 alternatives and leaves every loaded Original unchanged during admission', async () => {
  const {root, previous, native} = await combatRuntime({install: false});
  assert.equal(pairs(root, snapshots.default).size, 542); assert.equal(pairs(root, snapshots.optin).size, 549);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_CYBORG20_COSTUMES_20261210;
  assert.equal(api.accepted, approved.length); assert.equal(api.approved, approved.length); assert.equal(api.blocked, held.length);
  assert.equal(pairs(root, snapshots.default).size, 542 + approved.length); assert.equal(pairs(root, snapshots.optin).size, 549 + approved.length);
  for (const [uid, record] of Object.entries(previous.entries)) for (const option of record.options) assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(row => row.id === option.id)), option);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG), native);
  for (const row of held) {assert.equal(root.CQC_PASS19_COSTUMES.selectable(row.uid, row.runtimeCostumeId), false); assert.equal(root.CQC_COMBAT_SPRITES.preload(row.uid, {costume: row.runtimeCostumeId}), false);}
  const installed = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(root.CQC_CYBORG20_COSTUMES_20261210, api); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), installed);
});

test('new directions retain exact native bytes, separate geometry, support anchors and each UID’s stature', async () => {
  const {root} = await combatRuntime();
  const files = new Set(), digests = new Set(), box = {x: 31, y: 17, width: 420, height: 610, padding: 18};
  for (const row of bindings.costumes) {
    const entry = root.CQC_COMBAT_SPRITES.getEntry(row.uid, {costume: row.id}), signed = approved.find(item => item.uid === row.uid);
    const originalGeometry = root.CQC_COMBAT_SPRITES.previewGeometry({uid: row.uid}, box, 1);
    assert.equal(entry.displayHeight, selection.rows.find(item => item.uid === row.uid).displayHeight);
    assert.equal(entry.mirror, false); assert.equal(entry.fallbackMissingActions, false);
    for (const [direction, actions, face] of [['right', entry.actions, 1], ['left', entry.oppositeActions, -1]]) {
      assert.deepEqual(Object.keys(actions), ['idle']); assert.equal(actions.idle.frames.length, 1);
      const frame = actions.idle.frames[0], expected = row.directions[direction], bytes = await readFile(new URL(frame.file, runtime));
      assert.equal(sha(bytes), signed[direction + 'SHA256']); assert.equal(sha(bytes), frame.sha256);
      assert.equal(sha(await readFile(new URL(expected.candidateFile, repository))), frame.sha256);
      assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], expected.nativeDimensions);
      for (const field of ['rect', 'pivot', 'previewDatumX']) assert.deepEqual(plain(frame[field]), signed.geometry[direction][field]);
      const signedGeometry = signed.geometry[direction], [bodyX, , bodyWidth] = signedGeometry.bodyBounds;
      assert.deepEqual(plain(frame.previewStatureBounds), {left: bodyX, top: signedGeometry.previewStatureBounds.top,
        right: bodyX + bodyWidth, bottom: signedGeometry.previewStatureBounds.bottom});
      assert.deepEqual(expected.signedPreviewStatureBounds, signedGeometry.previewStatureBounds);
      assert.equal(entry.sourceFrameHeights[frame.file], expected.bodyHeight);
      assert.ok(Math.abs(expected.previewStatureBounds.bottom - expected.previewStatureBounds.top - expected.bodyHeight) < 1e-8);
      const edgeOffset = frame.previewStatureBounds.bottom - frame.pivot[1] * frame.rect[3];
      assert.ok(Math.abs(edgeOffset) <= 1 + 1e-8);
      assert.ok(Math.abs(expected.supportPivotToExclusiveStatureEdgePixels - edgeOffset) < 1e-8);
      assert.ok(Math.abs(frame.pivot[0] * frame.rect[2] - frame.previewDatumX) < 1e-8);
      const geometry = root.CQC_COMBAT_SPRITES.previewGeometry({uid: row.uid, costume: row.id}, box, face);
      assert.equal(geometry.staturePixels, row.displayHeight); assert.equal(geometry.face, face);
      assert.ok(Math.abs(geometry.standingHeight - originalGeometry.standingHeight) < 1e-8);
      assert.ok(Math.abs(geometry.floor - originalGeometry.floor) < 1e-8);
      assert.ok(Math.abs(geometry.bodyX - (box.x + box.width / 2)) < 1e-8);
      assert.ok(Math.abs(geometry.x - geometry.bodyX) < 1e-8);
      const renderedSupportEdge = geometry.y + edgeOffset * entry.displayHeight / expected.bodyHeight * geometry.scale;
      assert.ok(Math.abs(renderedSupportEdge - geometry.floor) < 1e-8);
      files.add(frame.file); digests.add(frame.sha256);
    }
  }
  assert.equal(files.size, approved.length * 2); assert.equal(digests.size, approved.length * 2);
});

test('each saved per-slot choice survives page reload without becoming a different incarnation', async () => {
  const storage = new Map(), {root} = await combatRuntime({storage});
  for (const row of approved) assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, row.runtimeCostumeId), true);
  const reloaded = (await combatRuntime({storage})).root;
  for (const row of approved) {
    const original = {uid: row.uid, name: row.uid}, copy = reloaded.CQC_PASS19_COSTUMES.fighterFor(original, 0);
    assert.equal(copy.uid, row.uid); assert.equal(copy.costume, 'cyborg'); assert.equal(Object.hasOwn(original, 'costume'), false);
    assert.equal(reloaded.CQC_COSTUMES_PASS17.chosen(1, row.uid), 'original');
  }
});

test('Original never aliases this explicit style and a conflicting ID remains pending', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime({install: false}), item = options[0];
  const conflict = plain(item); conflict.option.label = 'A different reviewed presentation'; conflict.option.provenance.scope = 'Deliberate collision';
  root.CQC_PASS19_COSTUMES.registerBatch([conflict]);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_CYBORG20_COSTUMES_20261210;
  assert.equal(api.accepted, approved.length - 1); assert.ok(Array.from(api.pending).includes(key({uid: item.uid, id: item.option.id})));
  assert.deepEqual(plain(root.CQC_PASS19_COSTUMES.optionFor(item.uid, item.option.id)), conflict.option);
  assert.ok(Array.from(api.pendingReasons).some(row => row.key === item.uid + ':' + item.option.id && row.reason === 'COSTUME_ID_COLLISION'));
});

test('changing an Original stature after the signed review prevents implicit rescaling', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime({install: false}), uid = approved[0].uid;
  root.CQC_COMBAT_SPRITE_CATALOG.entries[uid].displayHeight += 1;
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
  root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_CYBORG20_COSTUMES_20261210;
  assert.equal(api.accepted, approved.length - 1);
  assert.ok(Array.from(api.pendingReasons).some(row => row.key === uid + ':cyborg' && row.reason === 'ORIGINAL_STATURE_CHANGED_SINCE_REVIEW'));
});

test('a real catalogue validation failure never marks a pair admitted and remains recoverable', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime({install: false});
  const existing = root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.find(option => option.id === 'pw-jungle-fatigues-white');
  existing.sprite.mirror = true;
  const previous = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_CYBORG20_COSTUMES_20261210;
  assert.equal(api.accepted, 0); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), previous);
  for (const row of approved) assert.ok(Array.from(api.pendingReasons).some(item => item.key === key(row) && item.reason.startsWith('NATIVE_REGISTRATION_FAILED:')));
  existing.sprite.mirror = false;
  assert.deepEqual(plain(root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG)).rejected, []);
  api.install(); assert.equal(api.accepted, approved.length);
});

test('an early inert module can install approved pairs when its real registration dependencies arrive', async () => {
  const {api} = await combatRuntime({early: true});
  assert.equal(api.accepted, approved.length); assert.equal(api.blocked, held.length);
});

test('both native directions must decode before launch; a failed direction blocks the complete preparation', {skip: !approved.length}, async () => {
  const transport = transportImage(), {root} = await combatRuntime({Image: transport.Image});
  for (const row of approved) assert.equal(await root.CQC_PASS19_COSTUMES.whenReady({uid: row.uid, costume: row.runtimeCostumeId}), true);
  assert.equal(new Set(transport.requested).size, approved.length * 2);
  const first = bindings.costumes[0];
  for (const direction of ['right', 'left']) {
    const transport = transportImage(first.directions[direction].file), broken = (await combatRuntime({Image: transport.Image})).root;
    const actor = {uid: first.uid, costume: first.id};
    assert.equal(await broken.CQC_PASS19_COSTUMES.whenReady(actor), false);
    assert.equal((await broken.CQC_PASS19_COSTUMES.prepareSlots([actor, actor], {owner: 'cyborg20-failed-' + direction})).ready, false);
  }
});

test('without the real registration dependencies there are no downloads or manufactured choices', () => {
  let network = 0;
  const root = vm.createContext({URL, fetch() {network++; throw Error('unexpected metadata download');}});
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_CYBORG20_COSTUMES_20261210;
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(api.requested, 20); assert.equal(api.accepted, 0); assert.equal(api.blocked, held.length);
  assert.equal(api.pending.length, 20 - held.length); assert.equal(network, 0);
  assert.equal(Object.hasOwn(root, 'CQC_COMBAT_COSTUME_CATALOG'), false);
});

test('the registrar loads once after BB only in the two engines which own costume registration', async () => {
  for (const file of ['modules/core-v032.html', 'modules/unified-versus-v055.html']) {
    const html = await readRuntime(file), name = '../' + scriptName;
    assert.equal(html.split(name).length - 1, 1);
    assert.ok(html.indexOf(name) > html.indexOf('../src/cqc-bb-nextgen-costumes-20261210.js'));
  }
  assert.equal(sha(await readRuntime('src/cqc-pass19-native-wardrobe-ui.js')), '1e981f809fc4d67fedf1f804e4148555dd7470e906b3cc664789edb6c55e59b4');
  assert.equal(sha(await readRuntime('src/cqc-pass19-native-wardrobe-binding.js')), 'c388805e612ab20f1c6c09734c32939715d498724afc522d994326273e15d9b4');
});

const versusHTML = await readRuntime('modules/unified-versus-v055.html');
function inlineFunction(name, next) {
  const start = versusHTML.indexOf('function ' + name + '('), end = versusHTML.indexOf(next, start);
  assert.ok(start >= 0 && end > start);
  return versusHTML.slice(start, end);
}
function installVersusAdapters(root, fighters) {
  root.FIGHTERS = fighters; root.STAGES = [{id: 'test-stage'}];
  root.findFighter47 = uid => fighters.findIndex(fighter => fighter.uid === uid);
  root.findStage47 = () => 0;
  root.requestPreparedMatchPass10 = (start, options) => ({start, ...options});
  root.parent = {postMessage() {}};
  vm.runInContext(inlineFunction('prepareExternalPass10', 'function prepareReplayPass10(') + '\n' +
    inlineFunction('prepareReplayPass10', "\n$('#matchCancelPass10')"), root);
}
function fighter(uid) {
  return {uid, name: uid, combat: {resource: {kind: 'ammo', max: 6}, moves: {light: {name: 'light', kind: 'melee', level: 'mid', tag: 'strike', startup: 3, active: 3, recovery: 5, damage: 300, reach: 115, cost: 0, meter: 0}}}};
}

test('the actual Versus entry transports explicit and remembered choices for training, Academy, Arcade and Operations', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime();
  const fighters = selection.rows.map(row => fighter(row.uid)); installVersusAdapters(root, fighters);
  for (let i = 0; i < approved.length; i++) {
    const row = approved[i], opponent = fighters.find(item => item.uid !== row.uid);
    for (const mode of ['training', 'academy', 'cpu', 'local']) {
      const request = root.prepareExternalPass10({p1: row.uid, p2: opponent.uid, mode, costumes: ['cyborg', 'original']});
      assert.equal(request.fighters[0].uid, row.uid); assert.equal(request.fighters[0].costume, 'cyborg');
      assert.equal(Object.hasOwn(fighters.find(item => item.uid === row.uid), 'costume'), false);
    }
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, 'cyborg'), true);
    // Academy/Arcade/Operations send no explicit costume. The same saved slot
    // preference is consumed by their actual embedded Versus entry point.
    const request = root.prepareExternalPass10({p1: row.uid, p2: opponent.uid, mode: 'academy'});
    assert.equal(request.fighters[0].costume, 'cyborg');
  }
});

test('Chronicles’ actual selection path uses the remembered UID costume without adding a costume field to its rules', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime(), row = approved[0];
  root.FIGHTERS = [fighter(row.uid), fighter(selection.rows.find(item => item.uid !== row.uid).uid)];
  root.p1 = 0; root.p2 = 1; root.pendingReplay48 = null; root.externalConfig48 = {source: 'chronicles055'};
  root.CQC_COSTUMES_PASS17.select(0, row.uid, 'cyborg');
  vm.runInContext(inlineFunction('getSelectionFighterPass17', 'function preloadCombatSpritesReprise('), root);
  assert.equal(root.getSelectionFighterPass17(0).costume, 'cyborg');
  assert.equal(root.getSelectionFighterPass17(0).uid, row.uid);
  assert.equal(root.getSelectionFighterPass17(1).costume, undefined);
  const chronicles = await readRuntime('src/chronicles-v056.js');
  assert.ok(chronicles.includes("type:'cqc55.start'")); assert.ok(chronicles.includes('p1:a.uid,p2:m.opponent'));
  const content = vm.createContext({}); content.window = content;
  vm.runInContext(await readRuntime('src/chronicles-data-v056.js'), content);
  for (const item of selection.rows) {
    assert.ok(content.CQC55_DATA.fighters.some(fighter => fighter.uid === item.uid));
    assert.equal(content.CQC55_DATA.stories[item.uid].uid, item.uid);
    assert.ok(content.CQC55_DATA.stories[item.uid].route.length > 0);
  }
});

test('Core applies admitted core cybernetic choices only to private actors of the same existing UID', {skip: !approved.some(row => row.uid.startsWith('core__'))}, async () => {
  const {root} = await combatRuntime();
  for (const row of approved.filter(item => item.uid.startsWith('core__'))) {
    const original = {id: row.uid.slice('core__'.length)}, state = {fighters: [{...original}, {...original}], options: {costumes: ['cyborg', 'original']}};
    root.CQC_PASS17_CORE_COSTUMES.applyActors(state);
    assert.equal(state.fighters[0].costume, 'cyborg'); assert.equal(state.fighters[1].costume, undefined);
    assert.equal(Object.hasOwn(original, 'costume'), false);
    assert.equal(root.CQC_PASS19_COSTUMES.displayHeight({uid: row.uid, costume: state.fighters[0].costume}), selection.rows.find(item => item.uid === row.uid).displayHeight);
  }
});

test('2v2 reserves inherit valid choices for their own side; explicit Original and invalid IDs never borrow another costume', async () => {
  const {root} = await combatRuntime(), lead = fighter('core__solid'), reserve = fighter('core__snake_pw'), roster = [lead, reserve];
  root.CQC_COSTUMES_PASS17.select(0, reserve.uid, 'pw-jungle-fatigues-white');
  root.CQC_COSTUMES_PASS17.select(1, reserve.uid, 'pw-naked');
  const ids = [[lead.uid, reserve.uid], [lead.uid, reserve.uid]];
  const teams = root.CQC_P74_TEAM_UI.resolve(roster, [lead, lead], ids);
  assert.deepEqual(Array.from(teams, team => team[1].costume), ['pw-jungle-fatigues-white', 'pw-naked']);
  assert.equal(Object.hasOwn(reserve, 'costume'), false);
  const plainTeams = root.CQC_P74_TEAM_UI.resolve(roster, [lead, lead], ids, {reserveCostumes: ['original', 'unknown-style']});
  assert.ok(plainTeams.every(team => team[1].costume === undefined));
  const explicit = root.CQC_P74_TEAM_UI.resolve(roster, [lead, lead], ids, {reserveCostumes: ['pw-naked', 'pw-jungle-fatigues-white']});
  assert.deepEqual(Array.from(explicit, team => team[1].costume), ['pw-naked', 'pw-jungle-fatigues-white']);
});

test('every admitted cybernetic costume can follow its own UID into either 2v2 reserve slot', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime(), lead = fighter('core__solid');
  for (const row of approved) {
    const reserve = fighter(row.uid), roster = [lead, reserve], teams = [[lead.uid, reserve.uid], [lead.uid, reserve.uid]];
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, 'cyborg'), true);
    assert.equal(root.CQC_COSTUMES_PASS17.select(1, row.uid, 'cyborg'), true);
    const resolved = root.CQC_P74_TEAM_UI.resolve(roster, [lead, lead], teams);
    for (const team of resolved) {assert.equal(team[1].uid, row.uid); assert.equal(team[1].costume, 'cyborg'); assert.equal(team[0].costume, undefined);}
    assert.equal(Object.hasOwn(reserve, 'costume'), false);
  }
});

test('actual external/replay entry points freeze reserve costumes; old replays use Original despite saved preferences', async () => {
  const {root} = await combatRuntime(), lead = fighter('core__solid'), reserve = fighter('core__snake_pw');
  installVersusAdapters(root, [lead, reserve]);
  root.CQC_COSTUMES_PASS17.select(0, reserve.uid, 'pw-jungle-fatigues-white');
  root.CQC_COSTUMES_PASS17.select(1, reserve.uid, 'pw-naked');
  const config = {p1: lead.uid, p2: lead.uid, teams: [[lead.uid, reserve.uid], [lead.uid, reserve.uid]]};
  const live = root.prepareExternalPass10(config);
  assert.deepEqual(Array.from(live.fighters, actor => actor.costume || 'original'), ['original', 'pw-jungle-fatigues-white', 'original', 'pw-naked']);
  const old = root.prepareReplayPass10({meta: config, frames: []}, null);
  assert.ok(old.fighters.every(actor => actor.costume === undefined));
  for (const value of [[], {}, null, {0: 'pw-naked'}, [null, 'unregistered-style']]) {
    const malformed = root.prepareReplayPass10({meta: {...config, reserveCostumes: value}, frames: []}, null);
    assert.ok(malformed.fighters.every(actor => actor.costume === undefined));
  }
  const partial = root.prepareReplayPass10({meta: {...config, reserveCostumes: ['pw-naked']}, frames: []}, null);
  assert.deepEqual(Array.from(partial.fighters, actor => actor.costume || 'original'), ['original', 'pw-naked', 'original', 'original']);
  const recording = {meta: {...config, reserveCostumes: ['pw-naked', 'pw-jungle-fatigues-white']}, frames: []};
  const replay = root.prepareReplayPass10(recording, null);
  assert.deepEqual(Array.from(replay.fighters, actor => actor.costume || 'original'), ['original', 'pw-naked', 'original', 'pw-jungle-fatigues-white']);
  // Execute the actual recorder branch, then replay the produced metadata.
  const teams = root.CQC_P74_TEAM_UI.resolve([lead, reserve], [lead, lead], config.teams, {reserveCostumes: recording.meta.reserveCostumes});
  root.state = {a: {f: lead}, b: {f: lead}, teams: teams.map(members => ({members: members.map(f => ({f}))})),
    options: {machineDamage: true, machineDamageVersion: 2},
    teamRules: 'p74-tag-assist-v1', stage: {name: 'test-stage'}, rounds: 2, timerStart: 99 * 60};
  root.pendingReplay48 = null; root.p1 = 0; root.p2 = 0; root.seed = 123; root.cfg = {mode: 'local'}; root.$ = () => ({value: 'local'});
  vm.runInContext(versusHTML.split('\n').find(line => line.trimStart().startsWith('if(pendingReplay48){const x=')), root);
  assert.deepEqual(Array.from(root.replay48.meta.reserveCostumes), ['pw-naked', 'pw-jungle-fatigues-white']);
  assert.equal(root.replay48.meta.machineDamage, true);
  assert.equal(root.replay48.meta.machineDamageVersion, 2);
  root.CQC_COSTUMES_PASS17.select(0, reserve.uid, 'original'); root.CQC_COSTUMES_PASS17.select(1, reserve.uid, 'original');
  const restored = root.prepareReplayPass10(root.replay48, null);
  assert.deepEqual(Array.from(restored.fighters, actor => actor.costume || 'original'), ['original', 'pw-naked', 'original', 'pw-jungle-fatigues-white']);
});

test('the actual rematch handler preserves both original reserve choices through preparation and match creation after a tag', async () => {
  const transport = transportImage(), {root} = await combatRuntime({Image: transport.Image});
  const lead = fighter('core__solid'), reserve = fighter('core__snake_pw');
  installVersusAdapters(root, [lead, reserve]);
  const ids = [[lead.uid, reserve.uid], [lead.uid, reserve.uid]], costumes = ['pw-naked', 'pw-jungle-fatigues-white'];
  const teams = root.CQC_P74_TEAM_UI.resolve([lead, reserve], [lead, lead], ids, {reserveCostumes: costumes});
  root.state = {a: {f: teams[0][1]}, b: {f: teams[1][1]}, teams: teams.map(members => ({members: members.map(f => ({f}))})), options: {aiLevel49: 'veteran'}};
  root.p1 = 0; root.p2 = 0; root.pendingReplay48 = null; root.externalConfig48 = null;
  const nodes = new Map([['#mode', {value: 'local'}], ['#rematch', {}]]); root.$ = selector => nodes.get(selector);
  vm.runInContext(inlineFunction('getSelectionFighterPass17', 'function preloadCombatSpritesReprise('), root);
  const creation = versusHTML.split('\n').filter(line => line.includes('const teamLeadsP74=') || line.trimStart().startsWith('const matchTeamsP74=')).join('\n');
  root.startMatch = () => vm.runInContext('(function(){const cfg=externalConfig48,replayCfg=null;\n' + creation + '\nglobalThis.rematchTeams=matchTeamsP74;})();', root);
  const handlerStart = versusHTML.indexOf("$('#rematch').onclick="), handlerEnd = versusHTML.indexOf(";$('#pauseBtn')", handlerStart);
  assert.ok(handlerStart > 0 && handlerEnd > handlerStart);
  vm.runInContext(versusHTML.slice(handlerStart, handlerEnd), root);
  // Change saved preferences before preparation: a rematch uses the previous
  // members' frozen costumes, including when a reserve is currently active.
  root.CQC_COSTUMES_PASS17.select(0, reserve.uid, 'original'); root.CQC_COSTUMES_PASS17.select(1, reserve.uid, 'original');
  const prepared = nodes.get('#rematch').onclick();
  assert.deepEqual(Array.from(prepared.fighters, actor => actor.costume || 'original'), ['original', costumes[0], 'original', costumes[1]]);
  prepared.start();
  assert.deepEqual(Array.from(root.externalConfig48.reserveCostumes), costumes);
  assert.deepEqual(Array.from(root.rematchTeams, team => team[1].costume), costumes);
});

async function sameFilesystemScratch() {
  // Cloud may bind-mount /tmp separately. Prefer caller TMPDIR, then a
  // workspace sibling verified by a harmless temporary link of this script.
  for (const parent of new Set([tmpdir(), path.dirname(fileURLToPath(repository))])) {
    const directory = await mkdtemp(path.join(parent, 'cqc-cyborg20-compiler-'));
    try {
      const probe = path.join(directory, '.same-filesystem-probe');
      await link(fileURLToPath(import.meta.url), probe); await unlink(probe); return directory;
    } catch (error) {await rm(directory, {recursive: true, force: true}); if (error.code !== 'EXDEV') throw error;}
  }
  throw Error('No same-filesystem private compiler fixture directory is available');
}
async function compileFixture(mutate, {expectSuccess = false, inspect, synchronizePolicyArtPin = true} = {}) {
  const root = await sameFilesystemScratch();
  const copyJSON = value => JSON.parse(JSON.stringify(value));
  const isolatedSelection = copyJSON(selection), isolatedReview = copyJSON(review), isolatedPolicy = copyJSON(policyReview);
  const required = new Set(selection.rows.map(row => row.baseOriginal.file));
  for (const row of approved) {
    required.add(row.rightFile); required.add(row.leftFile);
    for (const reference of row.references || row.sources) required.add(reference.file);
  }
  try {
    for (const file of required) {
      const target = path.join(root, file); await mkdir(path.dirname(target), {recursive: true});
      await link(fileURLToPath(new URL(file, repository)), target);
    }
    await mkdir(path.join(root, 'public/cqc/src'), {recursive: true});
    const directory = path.join(root, 'docs/cqc-reprise/2026-12-10/cyborg20');
    await mkdir(path.join(directory, 'input'), {recursive: true}); await mkdir(path.join(directory, 'qa'), {recursive: true});
    await mutate({root, selection: isolatedSelection, review: isolatedReview, policyReview: isolatedPolicy});
    await writeFile(path.join(directory, 'input/selection.json'), JSON.stringify(isolatedSelection));
    await writeFile(path.join(directory, 'qa/art-review.json'), JSON.stringify(isolatedReview));
    if (synchronizePolicyArtPin) isolatedPolicy.artReviewSHA256 = sha(JSON.stringify(isolatedReview));
    await writeFile(path.join(directory, 'qa/cyborg-policy-review.json'), JSON.stringify(isolatedPolicy));
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('scripts/compile-cyborg20-costumes-20261210.mjs', repository)), '--root', root],
      {encoding: 'utf8', maxBuffer: 2 * 1024 * 1024});
    if (expectSuccess) {
      assert.equal(result.status, 0, 'The real compiler must accept a missing optional sourceKind: ' + result.stderr);
      const compiledSource = await readFile(path.join(root, 'public/cqc/src/cqc-cyborg20-costumes-20261210.js'), 'utf8');
      await inspect(compiledSource, isolatedReview);
      return;
    }
    assert.notEqual(result.status, 0, 'Deliberately invalid signed input must fail');
    assert.ok(/AssertionError|ENOENT/.test(result.stderr), 'Failure must come from an admission check, not a missing test harness dependency');
    const exists = file => access(path.join(root, file)).then(() => true, () => false);
    assert.equal(await exists('public/cqc/assets/cyborg20-20261210'), false, 'No earlier valid pair may leak into public assets before the whole dossier validates');
    assert.equal(await exists('public/cqc/src/cqc-cyborg20-costumes-20261210.js'), false, 'No registrar can be published from invalid signed input');
  } finally {await rm(root, {recursive: true, force: true});}
}

test('compiler rejects a wrong native candidate SHA before publishing any of the reviewed pairs', {skip: !approved.length}, async () => {
  await compileFixture(({review}) => {review.costumes.find(row => row.status === 'approved').rightSHA256 = '0'.repeat(64);});
});

test('compiler rejects a missing candidate source without copying earlier valid pairs', {skip: !approved.length}, async () => {
  await compileFixture(async ({root, review}) => {
    const row = review.costumes.filter(row => row.status === 'approved').at(-1); await unlink(path.join(root, row.leftFile));
  });
});

test('compiler rejects changed canonical reference bytes and never accepts a handoff-only approval', {skip: !approved.length}, async () => {
  await compileFixture(({review}) => {
    const row = review.costumes.find(row => row.status === 'approved'); (row.references || row.sources)[0].sha256 = '0'.repeat(64);
  });
  await compileFixture(({review}) => {review.costumes = [];});
});

test('compiler checks signed measurements, identity, invented status, stature and complete dispositions atomically', {skip: !approved.length}, async () => {
  for (const change of [
    row => {row.geometry.right.bodyHeight += 1;},
    row => {row.sourceUID = 'core__solid';},
    row => {row.officialAlternateCostume = true;},
    row => {row.sourceKind = 'unsupported-native-source-kind';},
    row => {row.mirroringUsed = true;},
    row => {row.directionsIndependentlyAuthored = false;},
    row => {row.displayHeight += 1;},
    row => {row.status = 'unreviewed';}
  ]) await compileFixture(({review}) => {change(review.costumes.find(row => row.status === 'approved'));});
  for (const change of [
    row => {row.rightSHA256 = '0'.repeat(64);},
    row => {row.MGRDesignReviewed = false;},
    row => {row.identityCodes = [];},
    row => {row.identityCodes = ['duplicate', 'duplicate'];},
    row => {row.uid = 'core__solid';}
  ]) await compileFixture(({policyReview}) => {change(policyReview.rows[0]);});
  await compileFixture(({policyReview}) => {policyReview.artReviewSHA256 = '0'.repeat(64);}, {synchronizePolicyArtPin: false});
});

test('compiler pins the preserved Original and records Fear retry without removing its historical guard', {skip: !approved.length}, async () => {
  await compileFixture(({selection}) => {selection.rows[0].baseOriginal.sha256 = '0'.repeat(64);});
  const fear = selection.rows.find(row => row.uid === 'core__fear');
  assert.equal(fear.baselineState, 'historical_generation_guard_requires_explicit_disposition');
  assert.equal(fear.historicalGuardDisposition.historicalRecordPreserved, true);
  assert.equal(fear.historicalGuardDisposition.retryAuthorizedByUser, true);
  assert.equal(fear.historicalGuardDisposition.newAttemptUsesSameUIDAndFamily, true);
  assert.equal(fear.historicalGuardDisposition.aliasesOrIdentityConcealmentForbidden, true);
});


test('an omitted signed sourceKind compiles to original-character and admits through the actual native validator', {skip: !approved.length}, async () => {
  await compileFixture(({review}) => {
    for (const row of review.costumes) if (row.status === 'approved') delete row.sourceKind;
  }, {expectSuccess: true, inspect: async (compiledSource, isolatedReview) => {
    const {root, api, previous} = await combatRuntime({moduleSource: compiledSource});
    assert.equal(api.accepted, approved.length); assert.equal(api.pending.length, 0);
    assert.equal(api.independentReportSHA256, sha(JSON.stringify(isolatedReview)));
    for (const row of approved) {
      const option = root.CQC_PASS19_COSTUMES.optionFor(row.uid, row.runtimeCostumeId);
      assert.equal(option.sprite.review.sourceKind, 'original-character');
      assert.equal(option.provenance.kind, 'original-character-costume');
      assert.equal(option.provenance.originalDesign, true);
      assert.equal(option.provenance.canonicalAppearanceAttested, false);
      assert.equal(root.CQC_PASS19_COSTUMES.selectable(row.uid, row.runtimeCostumeId), true);
      assert.equal(root.CQC_COMBAT_SPRITES.validateCostumeEntry(row.uid, option.sprite), true);
    }
    for (const [uid, record] of Object.entries(previous.entries)) for (const option of record.options)
      assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(item => item.id === option.id)), option);
  }});
});


test('Jonathan Original idle/jump use the independently confirmed body datum without changing other poses, pixels or world rules', async () => {
  const fix = JSON.parse(await readFile(new URL('admission/original-jonathan-origin-fix.json', dossier)));
  const catalogueSource = await readRuntime('src/cqc-pass18-sprite-catalog.js');
  assert.equal(fix.sourceCatalogueSHA256Before, 'f02c96a7a6130f238d1b9f8cdc298c26e52fc07acce074ac6d0a5e589fe40dd4');
  assert.equal(catalogueSource.split(fix.exactAfterFragment).length - 1, 2);
  assert.equal(catalogueSource.includes(fix.exactBeforeFragment), false);
  const beforeSource = catalogueSource.replaceAll(fix.exactAfterFragment, fix.exactBeforeFragment);
  assert.equal(sha(beforeSource), fix.sourceCatalogueSHA256Before, 'Exactly two X pivot tokens may differ from the full baseline catalogue');
  assert.equal(sha(catalogueSource), fix.sourceCatalogueSHA256After);
  for (const image of fix.originalPNGs) assert.equal(sha(await readFile(new URL(image.file, repository))), image.sha256);
  assert.equal(sha(await readRuntime('src/cqc-cyborg20-costumes-20261210.js')), '8c6d3360934b41688852bf5ca86afc55fbba0faba78c32a28ca948452d77b4a6');
  async function loadedOriginal(source) {
    const transport = transportImage(), root = vm.createContext({URL, console, setTimeout, clearTimeout, Image: transport.Image}); root.window = root;
    vm.runInContext(await readRuntime('src/cqc-sprite-catalog.js'), root);
    vm.runInContext(source, root);
    vm.runInContext(await readRuntime('src/cqc-sprite-renderer.js'), root);
    root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
    assert.equal(await root.CQC_COMBAT_SPRITES.whenReady('core__jonathan_mpo'), true);
    return root;
  }
  const before = await loadedOriginal(beforeSource), after = await loadedOriginal(catalogueSource);
  const uid = 'core__jonathan_mpo';
  const earlier = before.CQC_COMBAT_SPRITES.getEntry(uid), current = after.CQC_COMBAT_SPRITES.getEntry(uid);
  const reverted = plain(current);
  for (const action of ['idle', 'jump']) reverted.actions[action].frames[0].pivot[0] = fix.beforePivot[0];
  assert.deepEqual(reverted, plain(earlier), 'All other Jonathan metadata, poses and directions are untouched');
  for (const action of ['idle', 'jump']) assert.deepEqual(Array.from(current.actions[action].frames[0].pivot), fix.afterPivot);
  const worldDraw = (root, face, pose) => {
    const calls = [], transforms = [], context = {save() {}, restore() {}, translate(...args) {transforms.push(['translate', ...args]);},
      scale(...args) {transforms.push(['scale', ...args]);}, drawImage(...args) {calls.push(args.slice(1));}};
    assert.equal(root.CQC_COMBAT_SPRITES.draw(context, {uid}, face === 1 ? 560 : 1040, 500, face, 1, {...pose, time: 3, entityKey: 'jonathan-regression'}), true);
    assert.equal(calls.length, 1); return {args: calls[0], transforms};
  };
  const factor = current.displayHeight / current.sourceFrameHeights[current.actions.idle.frames[0].file];
  const expectedDelta = -(fix.afterPivot[0] - fix.beforePivot[0]) * fix.rect[2] * factor;
  for (const pose of [{}, {jump: true}]) {
    const old = worldDraw(before, 1, pose), now = worldDraw(after, 1, pose);
    assert.deepEqual(now.transforms, old.transforms, 'Actor coordinates and world scaling stay fixed');
    assert.deepEqual(now.args.slice(0, 4), old.args.slice(0, 4), 'Same native source rect');
    assert.deepEqual(now.args.slice(5), old.args.slice(5), 'Y and draw dimensions stay fixed');
    assert.ok(Math.abs(now.args[4] - old.args[4] - expectedDelta) < 1e-10);
    const newBodyOffset = now.args[4] + fix.independentDatum.sourceXRelative * factor;
    assert.ok(Math.abs(newBodyOffset) < 0.0001, 'Measured anatomical datum lands on unchanged actor X');
    assert.deepEqual(worldDraw(after, -1, pose), worldDraw(before, -1, pose), 'Independent left direction stays byte/argument identical');
  }
  for (const index of [0, 1]) {
    const pose = {walk: true, actionTime: (index + .01) / current.actions.walk.fps};
    assert.deepEqual(worldDraw(after, 1, pose), worldDraw(before, 1, pose), 'Existing right walk frames are not translated or rewritten');
    assert.deepEqual(worldDraw(after, -1, pose), worldDraw(before, -1, pose));
  }
  assert.equal(current.displayHeight, 220); assert.deepEqual(plain(current.sourceFrameHeights), plain(earlier.sourceFrameHeights));
  // Source-alpha estimates for the two unchanged right walk poses are small
  // gait offsets, not proof that every action needs an anatomical recentering.
  for (const [index, datum] of [[0, 123.5], [1, 133.5]]) {
    const frame = current.actions.walk.frames[index];
    assert.ok(Math.abs((datum - frame.rect[2] * frame.pivot[0]) * factor) < 7);
  }
});
