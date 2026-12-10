import assert from 'node:assert/strict';
import {createHash, webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import test from 'node:test';

const repository = new URL('../', import.meta.url), runtime = new URL('public/cqc/', repository);
const plain = value => JSON.parse(JSON.stringify(value));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const baseline = JSON.parse(gunzipSync(await readFile(new URL('docs/cqc-reprise/2026-12-03/lot4/recovery/snapshots/inventory/final-costume-catalog.json.gz', repository))));
const approved = JSON.parse(await readFile(new URL('docs/cqc-reprise/2026-12-10/pw-completion/admission/approved-options.json', repository)));
const review = JSON.parse(await readFile(new URL('docs/cqc-reprise/2026-12-10/pw-completion/qa/art-review.json', repository)));
const oldPW = ['pw-tuxedo', 'pw-sneaking-suit', 'pw-jungle-fatigues-navy-blue', 'pw-jungle-fatigues-red', 'pw-jungle-fatigues-green', 'pw-jungle-fatigues-water'];
const seventeen = [...oldPW, ...approved.map(row => row.option.id)];
const sourceFiles = ['cqc-sprite-catalog.js', 'cqc-sprite-renderer.js', 'cqc-pass17-costumes.js', 'cqc-pass19-costume-request-data.js', 'cqc-pass19-costumes.js', 'cqc-pass21-wardrobe-policy.js', 'cqc-reconciled-static-costumes-20261210.js', 'cqc-pw-completion-costumes-20261210.js', 'cqc-pass19-native-wardrobe-library.js', 'cqc-pass19-native-wardrobe-ui.js', 'cqc-pass19-native-wardrobe-binding.js'];
const scripts = Object.fromEntries(await Promise.all(sourceFiles.map(async name => [name, await readFile(new URL('src/' + name, runtime), 'utf8')])));

// Compose the same produced descriptors used by the page. No remote metadata or
// art is fetched to enumerate them; the PW subset contains four lazy options.
const indexRoot = vm.createContext({URL, document: {baseURI: new URL('src/fixture-loader.js', runtime).href}});
for (const name of ['cqc-pass19-native-wardrobe-index.js', 'cqc-pass21-native-retro-costumes.js', 'cqc-pass21-native-retro-costumes-b.js', 'cqc-pass21-native-retro-costumes-c.js', 'cqc-pass21-native-wardrobe-index.js', 'cqc-pass43-native-batch-index-v1.js']) {
  vm.runInContext(await readFile(new URL('src/' + name, runtime), 'utf8'), indexRoot, {filename: name});
}
const pwIndex = plain(indexRoot.CQC_NATIVE_WARDROBE_INDEX);
pwIndex.entries = pwIndex.entries.filter(row => row.uid === 'core__snake_pw');
assert.equal(pwIndex.entries.length, 4);

function nativeTransport({delayed = false, failSide = null} = {}) {
  let held = delayed;
  const pending = [], requests = [];
  class NativePNGTransport {
    set src(value) {
      this.url = String(value); if (!value) return;
      requests.push(this.url);
      const load = async () => {
        try {
          const bytes = this.url.startsWith('blob:') ? Buffer.from(await (await fetch(this.url)).arrayBuffer()) : await readFile(new URL(this.url));
          this.naturalWidth = bytes.readUInt32BE(16); this.naturalHeight = bytes.readUInt32BE(20); this.onload?.();
        } catch { this.onerror?.(); }
      };
      if (held) pending.push(load); else void load();
    }
    get src() { return this.url; }
    decode() { return failSide && this.url.includes('/' + failSide + '/') ? Promise.reject(Error('deliberate native decode failure')) : Promise.resolve(); }
  }
  return {Image: NativePNGTransport, requests, pending, hold() { held = true; }, release() { held = false; for (const load of pending.splice(0)) void load(); }};
}

function canvasContext() {
  const draws = [];
  return {draws, clearRect() {}, save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, drawImage(image, ...args) { draws.push({url: image.url, args}); }};
}

async function eventually(predicate, message = 'asynchronous fixture did not settle') {
  for (let attempt = 0; attempt < 400; attempt++) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 5)); }
  assert.fail(message);
}

async function nativeRuntime({transport = nativeTransport(), overlap = false, corruptMetadata = false, predecode = false, observeRetention = false} = {}) {
  const root = vm.createContext({URL, Blob, TextDecoder, TextEncoder, AbortController, queueMicrotask, console, setTimeout, clearTimeout, crypto: webcrypto, Image: transport.Image});
  for (const name of sourceFiles.slice(0, 6)) vm.runInContext(scripts[name], root, {filename: name});
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG, {baseURL: runtime.href});
  root.CQC_COMBAT_COSTUME_CATALOG = plain(baseline);
  const configured = root.CQC_COMBAT_SPRITES.configureCostumes(root.CQC_COMBAT_COSTUME_CATALOG);
  assert.equal(configured.accepted, 208); assert.deepEqual(plain(configured.rejected), []);
  for (const name of sourceFiles.slice(6, 8)) vm.runInContext(scripts[name], root, {filename: name});
  assert.equal(root.CQC_RECONCILED_COMBAT_COSTUMES_20261210.accepted, 6);
  assert.equal(root.CQC_PW_COMPLETION_COSTUMES_20261210.accepted, 11);
  const retained = [];
  if (observeRetention) {
    const retain = root.CQC_COMBAT_SPRITES.retainFighters.bind(root.CQC_COMBAT_SPRITES);
    root.CQC_COMBAT_SPRITES.retainFighters = value => { retained.push(plain(value)); return retain(value); };
  }
  if (predecode) assert.equal(await root.CQC_COMBAT_SPRITES.whenReady('core__snake_pw', {costume: 'pw-jungle-fatigues-white'}), true);
  const fetches = [], metadata = new Map();
  let index = plain(pwIndex);
  if (overlap) {
    const option = plain(root.CQC_PASS19_COSTUMES.optionFor('core__snake_pw', 'pw-jungle-fatigues-white'));
    const audit = option.sprite.review.independentReportSHA256;
    const bytes = Buffer.from(JSON.stringify({schema: 'cqc.native-wardrobe-option/1', uid: 'core__snake_pw', id: option.id, artAuditSHA256: audit, option}));
    const metadataURL = new URL('data/direct-option-fixture.json', runtime).href;
    metadata.set(metadataURL, bytes);
    const frames = [option.sprite.actions.idle.frames[0], option.sprite.oppositeActions.idle.frames[0]];
    const assets = await Promise.all(frames.map(async frame => { const data = await readFile(new URL(frame.file, runtime)); return {file: frame.file, url: new URL(frame.file, runtime).href, sha256: sha(data), bytes: data.length, width: data.readUInt32BE(16), height: data.readUInt32BE(20)}; }));
    index = {schema: 'cqc.native-wardrobe-index/1', entries: [{uid: 'core__snake_pw', id: option.id, label: option.label, family: option.family, provenance: {...option.provenance, fixtureOrigin: 'pinned-lazy-priority'}, review: {status: 'approved', reviewer: 'transport fixture wrapping the exact independently reviewed option', reviewedAt: '2026-12-10', artAuditSHA256: audit}, metadata: {path: 'data/direct-option-fixture.json', url: metadataURL, bytes: bytes.length, sha256: sha(bytes)}, assets, preview: plain(frames[0])}]};
  }
  // Avoid the library's optional automatic singleton; this instance uses real
  // hashing and in-memory/file transports with no network dependency.
  root.CQC_NATIVE_WARDROBE = {};
  vm.runInContext(scripts['cqc-pass19-native-wardrobe-library.js'], root, {filename: 'cqc-pass19-native-wardrobe-library.js'});
  delete root.CQC_NATIVE_WARDROBE;
  const fetcher = async url => {
    fetches.push(url);
    let bytes = metadata.get(url);
    if (bytes && corruptMetadata) { bytes = Buffer.from(bytes); bytes[10] ^= 1; }
    if (!bytes) { if (!String(url).startsWith('file:')) throw Error('External source deliberately absent from transport fixture'); bytes = await readFile(new URL(url)); }
    return {ok: true, redirected: false, url, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)};
  };
  const library = root.CQC_NATIVE_WARDROBE_LIBRARY.create({root, index, baseURL: runtime.href, crypto: webcrypto, fetch: fetcher});
  root.CQC_NATIVE_WARDROBE = library;
  vm.runInContext(scripts['cqc-pass19-native-wardrobe-ui.js'], root, {filename: 'cqc-pass19-native-wardrobe-ui.js'});
  const fighters = [{uid: 'core__snake_pw'}, {uid: 'core__snake_pw'}], commits = [];
  library.bindSlots({getFighters: () => fighters});
  const source = root.CQC_NATIVE_WARDROBE_UI.createSource({root, library, getFighters: () => fighters, onDirectCommit: event => commits.push(event)});
  return {root, source, library, fighters, commits, fetches, transport, index, retained};
}

test('the real source exposes all 17 PW additions alongside four lazy descriptors and four earlier native designs', async () => {
  const {root, source, library, fetches} = await nativeRuntime();
  const rows = source.availableFor('core__snake_pw');
  assert.equal(rows.length, 25); assert.equal(new Set(rows.map(row => row.id)).size, 25);
  assert.equal(library.availableFor('core__snake_pw').length, 4);
  for (const id of seventeen) assert.equal(rows.filter(row => row.uid === 'core__snake_pw' && row.id === id).length, 1, id);
  assert.deepEqual(plain(rows.slice(0, 4).map(row => row.id)), plain(library.availableFor('core__snake_pw')).map(row => row.id));
  for (const row of review.costumes.filter(row => row.status === 'hold')) assert.equal(rows.some(option => option.id === row.runtimeCostumeId), false);
  assert.equal(rows.some(row => row.id === 'original'), false); assert.deepEqual(fetches, []);
  assert.equal(source.availableFor('core__snake').some(row => seventeen.includes(row.id)), false);
  const otherUID = 'core__meryl_mgs1';
  const expected = root.CQC_COMBAT_COSTUME_CATALOG.entries[otherUID].options.filter(option => option.id !== 'original' && option.sprite).map(option => option.id).sort();
  assert.ok(expected.length > 0);
  assert.deepEqual(plain(source.availableFor(otherUID).map(row => row.id).sort()), plain(expected));
  for (const row of source.availableFor(otherUID)) assert.equal(row.uid, otherUID);
  const original = root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options;
  original.push({id: 'machine-only-sentinel', label: 'Machine only', family: 'metalgear', provenance: {sourceUID: 'core__snake_pw'}, assetReview: {status: 'verified', independentArt: true}, machineParts: {}});
  original.push({id: 'unreviewed-sentinel', label: 'Unreviewed', family: 'canonical', provenance: {sourceUID: 'core__snake_pw'}});
  assert.equal(source.availableFor('core__snake_pw').length, 25);
  original.splice(-2);
  const events = [], off = source.on(event => events.push(event));
  library.configureIndex(pwIndex); off(); library.configureIndex(pwIndex);
  assert.deepEqual(events.map(event => event.type), ['index-ready']);
  library.dispose();
});

test('direct P1/P2 selection and rendered previews use the two native source directions without loading lazy metadata', async () => {
  const {root, source, commits, fetches, library} = await nativeRuntime();
  const id = 'pw-jungle-fatigues-white', actor = {uid: 'core__snake_pw', costume: id}, context = canvasContext(), box = {x: 0, y: 0, width: 384, height: 480, padding: 20};
  assert.equal(source.drawPreview(context, actor, box, 1), false);
  const record = await source.ensure(actor.uid, id);
  assert.equal(record.direct, true); assert.equal(record.state, 'ready'); assert.equal(record.published, true);
  for (const slot of [0, 1]) {
    const selected = await source.select(slot, actor.uid, id);
    assert.equal(selected.committed, true); assert.equal(selected.slot, slot);
    assert.equal(root.CQC_COSTUMES_PASS17.chosen(slot, actor.uid), id);
    assert.equal(source.drawPreview(context, actor, box, slot === 0 ? 1 : -1), true);
  }
  const entry = root.CQC_PASS19_COSTUMES.optionFor(actor.uid, id).sprite;
  assert.equal(context.draws.length, 2);
  for (const [index, frame] of [entry.actions.idle.frames[0], entry.oppositeActions.idle.frames[0]].entries()) {
    assert.equal(context.draws[index].url, new URL(frame.file, runtime).href);
    assert.deepEqual(context.draws[index].args.slice(0, 4), plain(frame.rect));
  }
  assert.deepEqual(commits.map(event => event.slot), [0, 1]); assert.deepEqual(fetches, []);
  library.dispose();
});

test('cancellation, abort signals and a changed fighter cannot commit a delayed direct costume', async () => {
  const transport = nativeTransport({delayed: true});
  const {root, source, fighters, commits, library} = await nativeRuntime({transport});
  const first = source.select(0, 'core__snake_pw', 'pw-jungle-fatigues-white');
  await eventually(() => transport.pending.length > 0); assert.equal(source.cancel(0), true);
  assert.equal((await first).reason, 'cancelled'); transport.release();
  assert.equal(root.CQC_COSTUMES_PASS17.chosen(0, 'core__snake_pw'), 'original');
  transport.hold();
  const second = source.select(1, 'core__snake_pw', 'pw-jungle-fatigues-auscam');
  await eventually(() => transport.pending.length > 0); fighters[1] = {uid: 'core__solid'}; transport.release();
  assert.equal((await second).reason, 'fighter-changed');
  assert.equal(root.CQC_COSTUMES_PASS17.chosen(1, 'core__snake_pw'), 'original');
  assert.equal((await source.select(0, 'core__snake_pw', 'pw-jungle-fatigues-white', {getFighter: () => ({uid: 'core__solid'})})).reason, 'fighter-changed');
  fighters[1] = {uid: 'core__snake_pw'}; transport.hold();
  const controller = new AbortController(), third = source.select(1, 'core__snake_pw', 'pw-naked', {signal: controller.signal});
  await eventually(() => transport.pending.length > 0); controller.abort();
  assert.equal((await third).reason, 'cancelled'); transport.release();
  assert.equal(commits.length, 0); library.dispose();
});

test('either native direction failing decode prevents direct equip and preview', async () => {
  for (const side of ['left', 'right']) {
    const {root, source, library} = await nativeRuntime({transport: nativeTransport({failSide: side})});
    const actor = {uid: 'core__snake_pw', costume: 'pw-jungle-fatigues-white'};
    await assert.rejects(source.ensure(actor.uid, actor.costume), /Images natives indisponibles/);
    assert.equal((await source.select(0, actor.uid, actor.costume)).committed, false);
    assert.equal(root.CQC_COSTUMES_PASS17.chosen(0, actor.uid), 'original');
    assert.equal(source.drawPreview(canvasContext(), actor, {x: 0, y: 0, width: 384, height: 480}, 1), false);
    library.dispose();
  }
});

test('a matching lazy descriptor has one entry and keeps byte verification even for a decoded direct option', async () => {
  const {root, source, library, fetches} = await nativeRuntime({overlap: true, corruptMetadata: true, predecode: true});
  const id = 'pw-jungle-fatigues-white', rows = source.availableFor('core__snake_pw');
  assert.equal(rows.length, 21); assert.equal(rows.filter(row => row.id === id).length, 1);
  assert.equal(rows.find(row => row.id === id).provenance.fixtureOrigin, 'pinned-lazy-priority');
  await assert.rejects(source.ensure('core__snake_pw', id), /Empreinte native incorrecte/);
  assert.equal((await source.select(0, 'core__snake_pw', id)).committed, false);
  assert.equal(library.state('core__snake_pw', id).state, 'failed');
  assert.equal(root.CQC_COSTUMES_PASS17.chosen(0, 'core__snake_pw'), 'original');
  assert.equal(source.drawPreview(canvasContext(), {uid: 'core__snake_pw', costume: id}, {x: 0, y: 0, width: 384, height: 480}, 1), false);
  assert.ok(fetches.some(url => url.endsWith('/direct-option-fixture.json')));
  library.dispose();
});

test('the same lazy/direct key succeeds only through the real pinned library and delegates its ready preview', async () => {
  const {root, source, library, fetches, commits} = await nativeRuntime({overlap: true});
  const id = 'pw-jungle-fatigues-white', actor = {uid: 'core__snake_pw', costume: id};
  const record = await source.ensure(actor.uid, id);
  assert.equal(record.direct, undefined); assert.equal(record.state, 'ready');
  assert.equal(library.statistics().verifiedAssets, 2); assert.equal(fetches.length, 3);
  assert.equal((await source.select(1, actor.uid, id)).committed, true);
  assert.equal(root.CQC_COSTUMES_PASS17.chosen(1, actor.uid), id);
  assert.equal(source.drawPreview(canvasContext(), actor, {x: 0, y: 0, width: 384, height: 480}, -1), true);
  assert.equal(commits.length, 0);
  library.dispose();
});

function fixtureDocument(context) {
  const nodes = [];
  const document = {activeElement: null, createElement(tag) {
    const node = {tagName: tag.toUpperCase(), children: [], dataset: {}, attributes: {}, handlers: {}, open: false,
      append(...children) { for (const child of children) { this.children.push(child); child.parentElement = this; } },
      setAttribute(name, value) { this.attributes[name] = String(value); },
      addEventListener(name, callback) { (this.handlers[name] ||= []).push(callback); },
      remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this); },
      showModal() { this.open = true; }, close() { this.open = false; },
      focus() { document.activeElement = this; },
      click() { return Promise.all((this.handlers.click || []).map(callback => callback({preventDefault() {}}))); },
      getContext() { return context; }};
    nodes.push(node); return node;
  }, getElementById(id) { return nodes.find(node => node.id === id) || null; }};
  document.head = document.createElement('head'); document.body = document.createElement('body');
  return {document, nodes};
}

test('the actual dialog lists 25 PW choices and equips its direct native P1/P2 previews', async () => {
  const {root, library, fighters} = await nativeRuntime();
  const context = canvasContext(), fixture = fixtureDocument(context), directCommits = [];
  root.document = fixture.document;
  const view = root.CQC_NATIVE_WARDROBE_UI.create({library, getFighters: () => fighters, onDirectCommit: event => directCommits.push(event)});
  const profileRecords = [...new Set([root.CQC_COMBAT_SPRITES.getEntry('core__snake_pw'), root.CQC_COMBAT_SPRITE_CATALOG.entries.core__snake_pw, root.CQC_PASS19_COSTUME_REQUEST_DATA.entries.core__snake_pw].filter(Boolean))];
  const profileName = profileRecords.map(profile => profile.name).find(name => typeof name === 'string' && name.trim());
  assert.ok(profileName);
  for (const [slot, id] of [[0, 'pw-jungle-fatigues-white'], [1, 'pw-naked']]) {
    const countBefore = context.draws.length;
    assert.equal(view.open(slot, {uid: 'core__snake_pw', costume: id}), true);
    const dialog = fixture.document.body.children.find(node => node.tagName === 'DIALOG');
    assert.equal(dialog.children.find(node => node.className === 'cqc-wardrobe-credit').textContent, profileName);
    assert.notEqual(dialog.children.find(node => node.className === 'cqc-wardrobe-credit').textContent, 'core__snake_pw');
    const descendants = node => [node, ...node.children.flatMap(descendants)];
    const elements = descendants(dialog), buttons = elements.filter(node => node.className === 'cqc-wardrobe-option');
    assert.equal(buttons.length, 25);
    for (const expected of seventeen) assert.ok(buttons.some(button => button.dataset.costume === expected));
    await eventually(() => context.draws.length > countBefore, 'the direct dialog preview never rendered');
    const entry = root.CQC_PASS19_COSTUMES.optionFor('core__snake_pw', id).sprite;
    const frame = (slot === 0 ? entry.actions : entry.oppositeActions).idle.frames[0];
    assert.equal(context.draws.at(-1).url, new URL(frame.file, runtime).href);
    const equip = elements.find(node => node.textContent === 'Équiper');
    await equip.click();
    assert.equal(root.CQC_COSTUMES_PASS17.chosen(slot, 'core__snake_pw'), id);
    assert.equal(fixture.document.body.children.some(node => node.tagName === 'DIALOG'), false);
  }
  assert.deepEqual(directCommits.map(event => event.slot), [0, 1]);
  assert.equal(view.open(0, {uid: 'core__snake_pw', costume: 'pw-jungle-fatigues-white', name: 'Nom personnalisé de l’opérateur'}), true);
  let dialog = fixture.document.body.children.find(node => node.tagName === 'DIALOG');
  assert.equal(dialog.children.find(node => node.className === 'cqc-wardrobe-credit').textContent, 'Nom personnalisé de l’opérateur');
  view.close();
  // Only display names are temporarily absent; the registered costumes, UID,
  // source art, admission proof and native renderer entries remain unchanged.
  const savedNames = profileRecords.map(profile => ({profile, name: profile.name}));
  try {
    for (const {profile} of savedNames) profile.name = '   ';
    assert.equal(view.open(0, {uid: 'core__snake_pw', costume: 'pw-jungle-fatigues-white', name: '   '}), true);
    dialog = fixture.document.body.children.find(node => node.tagName === 'DIALOG');
    assert.equal(dialog.children.find(node => node.className === 'cqc-wardrobe-credit').textContent, 'Opérateur');
    view.close();
  } finally { for (const {profile, name} of savedNames) profile.name = name; }
  view.dispose(); library.dispose();
});

test('the real page binding protects each chosen direct costume through the real library keepDecoded path', async () => {
  const {root, library, fighters, retained} = await nativeRuntime({observeRetention: true});
  const context = canvasContext(), fixture = fixtureDocument(context), configurations = [], hooks = [], changes = [], views = [];
  root.document = fixture.document;
  const create = root.CQC_NATIVE_WARDROBE_UI.create.bind(root.CQC_NATIVE_WARDROBE_UI);
  root.CQC_NATIVE_WARDROBE_UI.create = config => { configurations.push(config); const view = create(config); views.push(view); return view; };
  const bindSlots = library.bindSlots.bind(library);
  library.bindSlots = config => { hooks.push(config); return bindSlots(config); };
  vm.runInContext(scripts['cqc-pass19-native-wardrobe-binding.js'], root, {filename: 'cqc-pass19-native-wardrobe-binding.js'});
  const ui = {document: fixture.document, controls: [], mobile: [], getFighters: () => fighters, onChange: event => changes.push(event)};
  assert.equal(root.CQC_NATIVE_WARDROBE_BINDING.bind(ui), ui);
  assert.equal(configurations.length, 1); assert.equal(hooks.length, 1);
  const source = root.CQC_NATIVE_WARDROBE_UI.createSource(configurations[0]);
  for (const [slot, id] of [[0, 'pw-jungle-fatigues-white'], [1, 'pw-naked']]) {
    assert.equal((await source.select(slot, 'core__snake_pw', id)).committed, true);
    const bound = hooks[0].getFighters();
    assert.notEqual(bound[slot], fighters[slot]);
    assert.equal(bound[slot].uid, fighters[slot].uid); assert.equal(bound[slot].costume, id);
    assert.equal(configurations[0].getFighters()[slot].costume, id);
    assert.equal(Object.hasOwn(fighters[slot], 'costume'), false, 'the lexical fighter must not be mutated');
    assert.ok(retained.at(-1).some(fighter => fighter.uid === 'core__snake_pw' && fighter.costume === id));
  }
  // Four distinct native source files (both facings of both selected costumes)
  // are now protected by the renderer's real retainedFiles set.
  assert.equal(root.CQC_COMBAT_SPRITES.cacheInfo().retainedFiles, 4);
  assert.deepEqual(retained.at(-1).map(fighter => [fighter.uid, fighter.costume]), [['core__snake_pw', 'pw-jungle-fatigues-white'], ['core__snake_pw', 'pw-naked']]);
  assert.deepEqual(changes.map(event => [event.slot, event.uid, event.costume]), [[0, 'core__snake_pw', 'pw-jungle-fatigues-white'], [1, 'core__snake_pw', 'pw-naked']]);
  for (const view of views) view.dispose(); library.dispose();
});
