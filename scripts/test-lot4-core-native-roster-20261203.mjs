import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const read = file => readFile(new URL(file, runtime), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const pilotPublisher = 'src/cqc-pass27-arsenal-player-catalog.js';
const pilotInstaller = 'src/cqc-pass27-arsenal-native-player.js';

function host() {
  const root = vm.createContext({console, URL});
  root.window = root;
  return root;
}

async function load(root, file) {
  vm.runInContext(await read(file), root, {filename:file});
}

async function coreRuntime() {
  const root = host(), html = await read('modules/core-v032.html');
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="\.\.\/([^"]+)"[^>]*>/g)].map(match => match[1]);
  const first = scripts.indexOf('src/cqc-sprite-catalog.js');
  const last = scripts.indexOf('src/cqc-pass18-machine-catalog.js');
  assert.ok(first >= 0 && last > first, 'actual Core catalog initialization');
  for (const file of scripts.slice(first, last)) await load(root, file);
  await load(root, 'src/cqc-sprite-renderer.js');
  // Read the real 95 gameplay profiles, without executing UI or manufacturing a roster.
  const marker = 'const ROSTER = ';
  const start = html.indexOf(marker) + marker.length, end = html.indexOf('\n};', start) + 2;
  assert.ok(start >= marker.length && end > start);
  vm.runInContext('const ROSTER = ' + html.slice(start, end) + '; globalThis.CQC_TEST_ROSTER = ROSTER;', root);
  for (const name of ['EXPANSION022_DATA', 'COMPLEMENTS023_DATA', 'COMPLEMENTS024_DATA']) {
    const declaration = html.match(new RegExp('^const ' + name + '\\s*=.*$', 'm'))?.[0];
    const assignment = html.match(new RegExp('^Object\\.assign\\(ROSTER,' + name + '\\.roster\\);$', 'm'))?.[0];
    assert.ok(declaration && assignment, name + ': actual Core roster extension');
    vm.runInContext(declaration + '\n' + assignment, root);
  }
  const late = scripts.slice(scripts.indexOf(pilotPublisher), scripts.indexOf(pilotInstaller) + 1);
  assert.deepEqual(late, [pilotPublisher, 'src/cqc-pass31-raiden-r00.js', 'src/cqc-arsenal-gestes.js', pilotInstaller]);
  return {root, late};
}

test('real late Core Arsenal installation preserves Quiet, all 95 profiles, full native roster and admitted costumes', async () => {
  const {root, late} = await coreRuntime();
  const renderer = root.CQC_COMBAT_SPRITES;
  const original = root.CQC_COMBAT_SPRITE_CATALOG;
  const originalEntries = {...original.entries};
  const rosterBefore = plain(root.CQC_TEST_ROSTER);
  const profileAdmission = Object.fromEntries(Object.keys(rosterBefore).map(id => [id, renderer.has('core__' + id)]));
  assert.equal(Object.keys(rosterBefore).length, 95);
  assert.equal(renderer.has('core__quiet'), true);
  const quiet = renderer.getEntry('core__quiet');
  assert.equal(quiet.actions.idle.frames[0].file, 'assets/combat-sprites/core__quiet/a-right-v1.png');

  // Use real reviewed static costumes and their registration API, not a fake loader flag.
  for (const file of ['cqc-pass17-costumes.js', 'cqc-pass19-costume-request-data.js', 'cqc-pass19-costumes.js', 'cqc-parallaxe-static-costumes.js']) await load(root, 'src/' + file);
  const costumesBefore = new Map(root.CQC_PARALLAXE_STATIC_COSTUMES.ids.map(costume => [costume, renderer.getEntry('oc__parallaxe', {costume})]));
  assert.equal(costumesBefore.size, 7);
  for (const entry of costumesBefore.values()) assert.ok(entry);

  for (const file of late) await load(root, file);
  for (const action of ['pilot', 'machine', 'finishFace']) {
    assert.equal(typeof root.CQC_ARSENAL_GESTES[action], 'function', action + ': gestures loaded before the pilot');
  }
  const player = root.CQC_PASS27_ARSENAL_NATIVE_PLAYER;
  assert.equal(player.status().installed, true);
  assert.deepEqual(plain(player.status().rejected), []);
  assert.equal(player.status().catalogUIDs.length, 16);
  assert.deepEqual(Object.keys(root.CQC_COMBAT_SPRITE_CATALOG.entries).sort(), Object.keys(originalEntries).sort());
  for (const [uid, entry] of Object.entries(originalEntries)) {
    assert.equal(root.CQC_COMBAT_SPRITE_CATALOG.entries[uid], entry, uid + ': shared source preserved');
    assert.equal(renderer.has(uid), true, uid + ': remains admitted');
    if (!(uid in root.CQC_PASS27_ARSENAL_PLAYER_CATALOG.entries)) assert.equal(renderer.getEntry(uid), entry);
  }
  assert.equal(renderer.getEntry('core__quiet'), quiet);
  assert.deepEqual(plain(root.CQC_TEST_ROSTER), rosterBefore);
  assert.deepEqual(Object.fromEntries(Object.keys(rosterBefore).map(id => [id, renderer.has('core__' + id)])), profileAdmission);
  for (const [costume, entry] of costumesBefore) assert.equal(renderer.getEntry('oc__parallaxe', {costume}), entry, costume);

  for (const [uid, pilot] of Object.entries(root.CQC_PASS27_ARSENAL_PLAYER_CATALOG.entries)) {
    const admitted = renderer.getEntry(uid), previous = originalEntries[uid];
    assert.ok(admitted);
    const {actionMap:previousMap, ...previousBody} = plain(previous);
    const {actionMap:admittedMap, ...admittedBody} = plain(admitted);
    assert.deepEqual(admittedBody, previousBody, uid + ': original sources, sizes, poses and review');
    for (const [key, value] of Object.entries(previousMap || {})) assert.equal(admittedMap[key], value);
    for (const action of ['idle','walk','guard','hit','ko','shoot','reload','jump','blade','parry']) {
      if (previous.actions[action]) assert.equal(admittedMap['arsenal_' + action], action);
    }
    assert.deepEqual(plain(pilot), plain(previous), uid + ': private source remains identical');
  }
  const after = renderer.getEntry('core__quiet');
  player.install();
  assert.equal(renderer.getEntry('core__quiet'), after, 'installation remains idempotent');
});

test('standalone Arsenal retains its fifteen reviewed pilots and adds the distinct native TTS pilot', async () => {
  const root = host();
  await load(root, pilotPublisher);
  await load(root, 'src/cqc-sprite-renderer.js');
  await load(root, pilotInstaller);
  const player = root.CQC_PASS27_ARSENAL_NATIVE_PLAYER;
  assert.equal(player.status().installed, true);
  assert.deepEqual(plain(player.status().rejected), []);
  assert.equal(Object.keys(root.CQC_COMBAT_SPRITE_CATALOG.entries).length, 16);
  assert.equal(Object.keys(player.editionUIDs).length, 16);
  assert.equal(player.editionUIDs['THE TWIN SNAKES|SOLID SNAKE'], 'archive__snake_tts');
  for (const uid of Object.values(player.editionUIDs)) assert.ok(root.CQC_COMBAT_SPRITES.getEntry(uid));
  for (const definition of [{id:'rex',ep:'MGS1',hero:'SOLID SNAKE'}, {id:'sahel',ep:'MGSV',hero:'VENOM SNAKE'}, {id:'excelsus',ep:'REVENGEANCE',hero:'RAIDEN',weapon:'blade'}]) {
    assert.ok(player.resolve(definition));
    assert.ok(player.requirements(definition).length > 0);
    assert.ok(player.sources(definition).length > 0);
    assert.equal(player.ready(definition), false, 'admission alone never certifies decoded readiness');
  }
});

test('both actual LOT4 Arsenal encounters pass their edition-specific native pilot launch gate', async () => {
  const root = host();
  await load(root, pilotPublisher);
  await load(root, 'src/cqc-sprite-renderer.js');
  await load(root, pilotInstaller);
  await load(root, 'src/cqc-lot4-machine-prototypes-20261203.js');
  const html = await read('modules/arsenal-files-v044.html');
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (match[1].includes('const DATA = ') || match[1].includes('Pure fixed-step combat simulation.')) {
      vm.runInContext(match[1], root, {filename:'arsenal-files-v044.html'});
    }
  }
  const data = vm.runInContext('DATA', root), player = root.CQC_PASS27_ARSENAL_NATIVE_PLAYER;
  const expected = {ray_mgs2_prototype:'core__raiden_mgs2', rex_tts:'archive__snake_tts'};
  const definitions = Object.keys(expected).map(id => data.machines.find(definition => definition.id === id));
  const pins = new Map(definitions.flatMap(definition => player.sources(definition).map(source => [source.file, source.sha256])));
  const loaded = new Set();
  let decodeBarrier;
  // This host adapter reads pinned PNGs and holds Image.decode(), so the real
  // renderer/gate must wait. Actual browser decoding is covered by runtime QA.
  root.Image = class NativeFileImage {
    set src(value) {
      if (!value) return;
      const file = new URL(value).pathname.replace(/^\//, '');
      readFile(new URL(file, runtime)).then(bytes => {
        assert.equal(createHash('sha256').update(bytes).digest('hex'), pins.get(file), file);
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        this.naturalWidth = bytes.readUInt32BE(16);
        this.naturalHeight = bytes.readUInt32BE(20);
        loaded.add(file);
        this.onload?.();
      }).catch(error => { this.error = error; this.onerror?.(); });
    }
    async decode() { await decodeBarrier; }
  };
  for (const definition of definitions) {
    assert.ok(definition);
    assert.equal(player.resolve(definition), expected[definition.id]);
    assert.equal(definition.lot4Simulation, true);
    assert.notEqual(player.resolve({...definition, hero:'ANOTHER INCARNATION'}), expected[definition.id]);
    if (definition.id === 'rex_tts') assert.equal(player.resolve({...definition, ep:'MGS1'}), null, 'TTS never borrows the PlayStation pilot');
    let releaseDecode, state, resume;
    decodeBarrier = new Promise(resolve => { releaseDecode = resolve; });
    const resumed = new Promise(resolve => { resume = resolve; });
    assert.equal(player.ready(definition), false);
    assert.equal(player.deferLaunch(definition, () => { state = root.ArsenalEngine.create(definition, {mode:'combat'}); resume(); }), true);
    assert.equal(state, undefined, 'engine cannot start while native PNG decoding is held');
    assert.equal(player.status().pending.error, null);
    releaseDecode();
    let timer;
    try { await Promise.race([resumed, new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Native pilot launch did not resume: ' + definition.id)), 6000); })]); }
    finally { clearTimeout(timer); }
    assert.equal(state.def.id, definition.id);
    assert.equal(player.ready(definition), true);
    assert.equal(player.status().pending, null);
    assert.equal(player.status().metrics.gateFailures, 0);
    assert.equal(player.deferLaunch(definition, () => assert.fail('already decoded launch must proceed directly')), false);
  }
  assert.deepEqual([...loaded].sort(), [...pins.keys()].sort());
});
