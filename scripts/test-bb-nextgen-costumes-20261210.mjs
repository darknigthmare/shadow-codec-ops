import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import test from 'node:test';

const repository = new URL('../', import.meta.url), runtime = new URL('public/cqc/', repository);
const dossier = new URL('docs/cqc-reprise/2026-12-10/bb-nextgen/', repository);
const scriptName = 'src/cqc-bb-nextgen-costumes-20261210.js';
const source = await readFile(new URL(scriptName, runtime), 'utf8');
const options = JSON.parse(await readFile(new URL('admission/approved-options.json', dossier)));
const bindings = JSON.parse(await readFile(new URL('admission/reviewed-bindings.json', dossier)));
const selection = JSON.parse(await readFile(new URL('input/selection.json', dossier)));
const reviewBytes = bindings.reviewFile ? await readFile(new URL(bindings.reviewFile, repository)) : null;
const review = reviewBytes ? JSON.parse(reviewBytes) : {costumes: []};
const approved = review.costumes.filter(row => row.status === 'approved');
const held = review.costumes.filter(row => row.status === 'hold');
const baseline = JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-costume-catalog.json.gz', repository))));
const snapshots = Object.fromEntries(await Promise.all(['default', 'optin'].map(async name => [name, JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-10/recovery/snapshots/final-' + name + '-runtime.json.gz', repository))))])));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const key = row => row.uid + ':' + (row.runtimeCostumeId || row.id);
const readRuntime = file => readFile(new URL(file, runtime), 'utf8');

async function combatRuntime({install = true, early = false, Image, storage = new Map()} = {}) {
  const root = vm.createContext({URL, console, setTimeout, clearTimeout, AbortController,
    localStorage: {getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value)}, ...(Image ? {Image} : {})});
  root.window = root;
  if (early) vm.runInContext(source, root, {filename: scriptName});
  for (const file of ['src/cqc-sprite-catalog.js', 'src/cqc-sprite-renderer.js', 'src/cqc-pass17-costumes.js', 'src/cqc-pass19-costume-request-data.js', 'src/cqc-pass19-costumes.js', 'src/cqc-pass21-wardrobe-policy.js']) vm.runInContext(await readRuntime(file), root, {filename: file});
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
  root.CQC_COMBAT_COSTUME_CATALOG = plain(baseline);
  assert.deepEqual(plain(root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG)), {accepted: 208, rejected: []});
  for (const file of ['src/cqc-reconciled-static-costumes-20261210.js', 'src/cqc-pw-completion-costumes-20261210.js', 'src/cqc-pass17-core-costumes.js', 'src/cqc-p74-team-controls.js', 'src/cqc-pass19-native-wardrobe-launch.js']) vm.runInContext(await readRuntime(file), root, {filename: file});
  const previous = plain(root.CQC_COMBAT_COSTUME_CATALOG), native = JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG);
  if (install) {if (early) root.CQC_BB_NEXTGEN_COSTUMES_20261210.install(); else vm.runInContext(source, root, {filename: scriptName});}
  return {root, previous, native, api: root.CQC_BB_NEXTGEN_COSTUMES_20261210};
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

test('all eight separate identities are accounted for and only independently signed pairs can be admitted', () => {
  assert.equal(selection.requested, 8); assert.equal(new Set(selection.rows.map(row => row.uid)).size, 8);
  assert.equal(bindings.requested, 8); assert.equal(bindings.approved, approved.length);
  assert.equal(bindings.blocked, held.length); assert.equal(bindings.views, approved.length * 2);
  assert.deepEqual(options.map(row => row.uid + ':' + row.option.id).sort(), approved.map(key).sort());
  assert.deepEqual(bindings.costumes.map(key).sort(), approved.map(key).sort());
  if (reviewBytes) {assert.equal(bindings.reviewSHA256, sha(reviewBytes)); assert.equal(review.costumes.length, 8);}
  for (const row of approved) {
    const item = selection.rows.find(item => item.uid === row.uid), option = options.find(item => item.uid === row.uid).option;
    assert.equal(row.verdict, 'approved_closest_supported_static_pair');
    for (const field of ['geometryValidated', 'nativePixelBytesUnchanged', 'rightPhysicallyViewed', 'leftPhysicallyViewed']) assert.equal(row[field], true);
    assert.equal(row.signedPairProjectionSHA256, sha(JSON.stringify(row.signedPairProjection)));
    assert.deepEqual(row.signedPairProjection.geometry, row.geometry);
    assert.equal(option.id, 'mgs4-nextgen'); assert.equal(option.family, 'nextgen'); assert.equal(option.label, 'Nouvelle génération');
    assert.equal(option.provenance.kind, 'style-reinterpretation'); assert.equal(option.provenance.sourceUID, item.uid);
    assert.equal(option.provenance.originalDesign, true); assert.equal(option.provenance.canonicalAppearanceAttested, false);
    assert.equal(option.sprite.displayHeight, item.displayHeight); assert.equal(option.sprite.coverage, 'static-pose');
    assert.equal(option.sprite.review.independentReportSHA256, sha(reviewBytes));
    assert.equal(option.sprite.review.signedPairProjectionSHA256, row.signedPairProjectionSHA256);
    assert.equal(option.sprite.review.absolute1to1Certified, false);
  }
});

test('real registration keeps all 534/541 earlier alternatives and leaves every Original byte-for-byte unchanged', async () => {
  const {root, previous, native} = await combatRuntime({install: false});
  assert.equal(pairs(root, snapshots.default).size, 534); assert.equal(pairs(root, snapshots.optin).size, 541);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_BB_NEXTGEN_COSTUMES_20261210;
  assert.equal(api.accepted, approved.length); assert.equal(api.approved, approved.length); assert.equal(api.blocked, held.length);
  assert.equal(pairs(root, snapshots.default).size, 534 + approved.length); assert.equal(pairs(root, snapshots.optin).size, 541 + approved.length);
  for (const [uid, record] of Object.entries(previous.entries)) for (const option of record.options) assert.deepEqual(plain(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(row => row.id === option.id)), option);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG), native);
  for (const row of held) {assert.equal(root.CQC_PASS19_COSTUMES.selectable(row.uid, row.runtimeCostumeId), false); assert.equal(root.CQC_COMBAT_SPRITES.preload(row.uid, {costume: row.runtimeCostumeId}), false);}
  const installed = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(root.CQC_BB_NEXTGEN_COSTUMES_20261210, api); assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG), installed);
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
    assert.equal(copy.uid, row.uid); assert.equal(copy.costume, 'mgs4-nextgen'); assert.equal(Object.hasOwn(original, 'costume'), false);
    assert.equal(reloaded.CQC_COSTUMES_PASS17.chosen(1, row.uid), 'original');
  }
});

test('Original never aliases this explicit style and a conflicting ID remains pending', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime({install: false}), item = options[0];
  const conflict = plain(item); conflict.option.label = 'A different reviewed presentation'; conflict.option.provenance.scope = 'Deliberate collision';
  root.CQC_PASS19_COSTUMES.registerBatch([conflict]);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_BB_NEXTGEN_COSTUMES_20261210;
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
  const api = root.CQC_BB_NEXTGEN_COSTUMES_20261210;
  assert.equal(api.accepted, approved.length - 1);
  assert.ok(Array.from(api.pendingReasons).some(row => row.key === uid + ':mgs4-nextgen' && row.reason === 'ORIGINAL_STATURE_CHANGED_SINCE_REVIEW'));
});

test('a real catalogue validation failure never marks a pair admitted and remains recoverable', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime({install: false});
  const existing = root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.find(option => option.id === 'pw-jungle-fatigues-white');
  existing.sprite.mirror = true;
  const previous = JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_BB_NEXTGEN_COSTUMES_20261210;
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
    assert.equal((await broken.CQC_PASS19_COSTUMES.prepareSlots([actor, actor], {owner: 'bb-failed-' + direction})).ready, false);
  }
});

test('without the real registration dependencies there are no downloads or manufactured choices', () => {
  let network = 0;
  const root = vm.createContext({URL, fetch() {network++; throw Error('unexpected metadata download');}});
  vm.runInContext(source, root, {filename: scriptName});
  const api = root.CQC_BB_NEXTGEN_COSTUMES_20261210;
  api.install(); vm.runInContext(source, root, {filename: scriptName});
  assert.equal(api.requested, 8); assert.equal(api.accepted, 0); assert.equal(api.blocked, held.length);
  assert.equal(api.pending.length, 8 - held.length); assert.equal(network, 0);
  assert.equal(Object.hasOwn(root, 'CQC_COMBAT_COSTUME_CATALOG'), false);
});

test('the registrar loads once after PW only in the two engines which own costume registration', async () => {
  for (const file of ['modules/core-v032.html', 'modules/unified-versus-v055.html']) {
    const html = await readRuntime(file), name = '../' + scriptName;
    assert.equal(html.split(name).length - 1, 1);
    assert.ok(html.indexOf(name) > html.indexOf('../src/cqc-pw-completion-costumes-20261210.js'));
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
      const request = root.prepareExternalPass10({p1: row.uid, p2: opponent.uid, mode, costumes: ['mgs4-nextgen', 'original']});
      assert.equal(request.fighters[0].uid, row.uid); assert.equal(request.fighters[0].costume, 'mgs4-nextgen');
      assert.equal(Object.hasOwn(fighters.find(item => item.uid === row.uid), 'costume'), false);
    }
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, 'mgs4-nextgen'), true);
    // Academy/Arcade/Operations send no explicit costume. The same saved slot
    // preference is consumed by their actual embedded Versus entry point.
    const request = root.prepareExternalPass10({p1: row.uid, p2: opponent.uid, mode: 'academy'});
    assert.equal(request.fighters[0].costume, 'mgs4-nextgen');
  }
});

test('Chronicles’ actual selection path uses the remembered UID costume without adding a costume field to its rules', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime(), row = approved[0];
  root.FIGHTERS = [fighter(row.uid), fighter(selection.rows.find(item => item.uid !== row.uid).uid)];
  root.p1 = 0; root.p2 = 1; root.pendingReplay48 = null; root.externalConfig48 = {source: 'chronicles055'};
  root.CQC_COSTUMES_PASS17.select(0, row.uid, 'mgs4-nextgen');
  vm.runInContext(inlineFunction('getSelectionFighterPass17', 'function preloadCombatSpritesReprise('), root);
  assert.equal(root.getSelectionFighterPass17(0).costume, 'mgs4-nextgen');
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

test('Core applies admitted armored BB choices only to private actors of the same existing UID', {skip: !approved.some(row => row.uid.startsWith('core__'))}, async () => {
  const {root} = await combatRuntime();
  for (const row of approved.filter(item => item.uid.startsWith('core__'))) {
    const original = {id: row.uid.slice('core__'.length)}, state = {fighters: [{...original}, {...original}], options: {costumes: ['mgs4-nextgen', 'original']}};
    root.CQC_PASS17_CORE_COSTUMES.applyActors(state);
    assert.equal(state.fighters[0].costume, 'mgs4-nextgen'); assert.equal(state.fighters[1].costume, undefined);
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

test('every admitted BB presentation can follow its own UID into either 2v2 reserve slot', {skip: !approved.length}, async () => {
  const {root} = await combatRuntime(), lead = fighter('core__solid');
  for (const row of approved) {
    const reserve = fighter(row.uid), roster = [lead, reserve], teams = [[lead.uid, reserve.uid], [lead.uid, reserve.uid]];
    assert.equal(root.CQC_COSTUMES_PASS17.select(0, row.uid, 'mgs4-nextgen'), true);
    assert.equal(root.CQC_COSTUMES_PASS17.select(1, row.uid, 'mgs4-nextgen'), true);
    const resolved = root.CQC_P74_TEAM_UI.resolve(roster, [lead, lead], teams);
    for (const team of resolved) {assert.equal(team[1].uid, row.uid); assert.equal(team[1].costume, 'mgs4-nextgen'); assert.equal(team[0].costume, undefined);}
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
    options: {machineDamage: false},
    teamRules: 'p74-tag-assist-v1', stage: {name: 'test-stage'}, rounds: 2, timerStart: 99 * 60};
  root.pendingReplay48 = null; root.p1 = 0; root.p2 = 0; root.seed = 123; root.cfg = {mode: 'local'}; root.$ = () => ({value: 'local'});
  vm.runInContext(versusHTML.split('\n').find(line => line.trimStart().startsWith('if(pendingReplay48){const x=')), root);
  assert.deepEqual(Array.from(root.replay48.meta.reserveCostumes), ['pw-naked', 'pw-jungle-fatigues-white']);
  assert.equal(Object.hasOwn(root.replay48.meta, 'machineDamage'), false);
  assert.equal(Object.hasOwn(root.replay48.meta, 'machineDamageVersion'), false);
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
