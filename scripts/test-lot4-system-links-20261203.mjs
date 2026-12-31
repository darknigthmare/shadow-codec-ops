import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const xof = 'archive__xof_hospital_1984';
const raptor = 'pass19__raptor_mgr';
const r00 = 'pass40__raiden_r00';
const read = file => readFile(new URL(file, runtime), 'utf8');

function embeddedJSON(source, marker) {
  const found = source.indexOf(marker);
  assert.notEqual(found, -1, marker);
  const start = source.indexOf('{', found + marker.length);
  let depth = 0, quoted = false, escaped = false;
  for (let index = start; index < source.length; index++) {
    const char = source[index];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === '{') depth++;
    else if (char === '}' && --depth === 0) return JSON.parse(source.slice(start, index + 1));
  }
  throw Error('Unclosed embedded JSON: ' + marker);
}

function createModeHost() {
  const location = {href:'https://cqc.example.test/cqc/modules/chronicles-v056.html'};
  const document = {baseURI:location.href, readyState:'loading', addEventListener(){}, querySelector(){return null;}, querySelectorAll(){return [];}, getElementById(){return null;}};
  const fetch = async () => { throw Error('Image loading is outside this roster metadata test'); };
  const root = vm.createContext({console, URL, setTimeout, clearTimeout, structuredClone, document, location, fetch});
  root.window = root;
  return root;
}

async function createModeRuntime(withRaptor = true) {
  const root = createModeHost();
  const html = await read('modules/chronicles-v056.html');
  const scripts = Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g), match => match[1].replace(/^\.\.\//, ''));
  for (const file of scripts) {
    if (!withRaptor && /cqc-pass39-raptor-(sprite-catalog|native)\.js$/.test(file)) continue;
    vm.runInContext(await read(file), root, {filename:file});
    if (file === 'src/cqc-pass26-mode-roster-links.js') break;
  }
  return root;
}

async function createFinisherRuntime() {
  const root = await createModeRuntime();
  // Versus configures its renderer after all native sprite catalogs are loaded.
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG);
  vm.runInContext(await read('src/cqc-pass19-roster-native.js'), root, {filename:'src/cqc-pass19-roster-native.js'});
  root.CQC_PASS40_R00_NATIVE.installHooks();
  const catalog = embeddedJSON(await read('modules/unified-versus-v055.html'), 'CQC_FINISHERS_053 = ');
  const fighters = root.CQC55_DATA.fighters;
  root.CQC_MODE_ROSTER_LINKS.append(fighters);
  return {root, catalog, fighters};
}

const plain = value => JSON.parse(JSON.stringify(value));

test('real late roster builders recalculate all finisher tones and families, including R-00', async () => {
  const {root, catalog, fighters} = await createFinisherRuntime();
  assert.equal(root.CQC_PASS40_R00_NATIVE.admitted(), true);
  assert.equal(fighters.length, 381);
  assert.ok(fighters.some(f => f.uid === xof));
  const originals = new Map(Object.entries(catalog.profiles));
  root.CQC_PASS19_ROSTER_NATIVE.finishers(catalog, fighters);
  assert.equal(catalog.fighterCount, 380);
  assert.equal(catalog.finisherCount, 1520);
  assert.deepEqual(plain(catalog.toneCounts), {stylized:246, simulation:122, nonlethal:12});
  assert.equal(Object.values(catalog.familyCounts).reduce((sum, count) => sum + count, 0), 380);
  for (const [uid, original] of originals) assert.equal(catalog.profiles[uid], original);
  assert.ok(catalog.profiles[r00]);
  // The native builder handles 380 entries. The archive contributes its own quartet.
  root.CQC_XOF_1984.finishers(catalog, fighters);
  assert.equal(catalog.fighterCount, 381);
  assert.equal(catalog.finisherCount, 1524);
  const ids = plain(catalog.profiles[xof].finishers).map(f => f.id);
  assert.deepEqual(ids, [1,2,3,4].map(i => xof + '::finisher' + i));
});

test('recount remains idempotent and follows actual profile tones after a later correction', async () => {
  const {root, catalog, fighters} = await createFinisherRuntime();
  root.CQC_PASS19_ROSTER_NATIVE.finishers(catalog, fighters);
  const before = JSON.stringify(catalog);
  root.CQC_PASS19_ROSTER_NATIVE.finishers(catalog, fighters);
  assert.equal(JSON.stringify(catalog), before);
  catalog.profiles[r00].tone = 'simulation';
  root.CQC_PASS19_ROSTER_NATIVE.recountFinishers(catalog);
  assert.deepEqual(plain(catalog.toneCounts), {stylized:245, simulation:123, nonlethal:12});
  assert.equal(catalog.finisherCount, 1520);
});

test('R-00 admission after a previously counted catalog refreshes the same derived metadata', async () => {
  const {root, catalog, fighters} = await createFinisherRuntime();
  root.CQC_PASS19_ROSTER_NATIVE.finishers(catalog, fighters);
  delete catalog.profiles[r00];
  root.CQC_PASS19_ROSTER_NATIVE.recountFinishers(catalog);
  assert.equal(catalog.fighterCount, 379);
  assert.equal(catalog.toneCounts.stylized, 245);
  assert.equal(root.CQC_PASS40_R00_NATIVE.finishers(catalog, fighters), true);
  assert.equal(catalog.fighterCount, 380);
  assert.equal(catalog.toneCounts.stylized, 246);
  assert.equal(root.CQC_PASS40_R00_NATIVE.finishers(catalog, fighters), false);
});

test('Chronicles admits the real reviewed Raptor only with its native source, as an explicit simulation', async () => {
  const missing = await createModeRuntime(false);
  missing.CQC_MODE_ROSTER_LINKS.chronicles(missing.CQC55_DATA);
  assert.equal(missing.CQC55_DATA.fighters.some(fighter => fighter.uid === raptor), false);
  assert.equal(missing.CQC55_DATA.stories[raptor], undefined);
  const root = await createModeRuntime();
  assert.equal(root.CQC_PASS39_RAPTOR_NATIVE.admitted(), true);
  const originalStory = JSON.stringify(root.CQC55_DATA.stories.core__solid);
  root.CQC_MODE_ROSTER_LINKS.chronicles(root.CQC55_DATA);
  const story = root.CQC55_DATA.stories[raptor];
  assert.equal(root.CQC55_DATA.fighters.length, 381);
  assert.equal(Object.keys(root.CQC55_DATA.stories).length, 381);
  assert.equal(story.evidence, 'adaptation');
  assert.equal(story.edition, 'simulation');
  assert.equal(story.intro.length, 1);
  assert.equal(story.outro.length, 1);
  assert.equal(story.route.length, 8);
  assert.equal(JSON.stringify(root.CQC55_DATA.stories.core__solid), originalStory);
  const before = JSON.stringify(root.CQC55_DATA);
  root.CQC_MODE_ROSTER_LINKS.chronicles(root.CQC55_DATA);
  assert.equal(JSON.stringify(root.CQC55_DATA), before);
});

test('all four shared mode pages load the Raptor source and native adapter before roster linking', async () => {
  for (const page of ['chronicles-v056.html', 'arcade-chronicles-v055.html', 'combat-academy-v053.html', 'finisher-archive-v053.html']) {
    let source = await read('modules/' + page);
    const archive=page==='finisher-archive-v053.html';
    if(archive){
      assert.ok(source.includes('src/cqc-relecture.js'));
      assert.ok((await read('src/cqc-relecture.js')).includes('unified-versus-v055.html?embed=conclusions'));
      source=await read('modules/unified-versus-v055.html');
      assert.ok(source.includes('window.CQC_RELECTURE=Object.freeze('));
    }
    const catalog = source.indexOf('src/cqc-pass39-raptor-sprite-catalog.js');
    const native = source.indexOf('src/cqc-pass39-raptor-native.js');
    const combat = source.indexOf('src/cqc-pass19-combat-additions.js');
    const links = source.indexOf(archive?'CQC_PASS19_ROSTER_NATIVE.install(FIGHTERS)':'src/cqc-pass26-mode-roster-links.js');
    assert.ok(catalog >= 0 && native > catalog && native > combat && links > native, page);
  }
});


test('the actual Chronicles HTML registers both late native bodies before its simulation roster links', async () => {
  const root = createModeHost();
  const html = await read('modules/chronicles-v056.html');
  const calls = [];
  let linked = false;
  // Follow the real external and inline script order. The test never configures
  // the renderer: only the page's own initialization may refresh its catalog.
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const src = /\bsrc="([^"]+)"/.exec(match[1]);
    if (src) {
      const file = src[1].replace(/^\.\.\//, '');
      vm.runInContext(await read(file), root, {filename:file});
      if (file === 'src/cqc-pass26-mode-roster-links.js') {
        const previous = root.CQC_MODE_ROSTER_LINKS.chronicles;
        root.CQC_MODE_ROSTER_LINKS.chronicles = function () {
          calls.push({
            raptor:root.CQC_COMBAT_SPRITES.has(raptor),
            r00:root.CQC_COMBAT_SPRITES.has(r00)
          });
          return previous.apply(this, arguments);
        };
      }
    } else if (match[2].trim()) {
      vm.runInContext(match[2], root, {filename:'chronicles-v056.html:inline'});
      if (match[2].includes('CQC_MODE_ROSTER_LINKS.chronicles(')) {
        linked = true;
        break;
      }
    }
  }
  assert.equal(linked, true);
  assert.deepEqual(calls, [{raptor:true, r00:true}]);
  const story = root.CQC55_DATA.stories[xof];
  assert.equal(story.game, 'tpp');
  assert.equal(new Set(story.route.map(m => m.opponent)).size, 8);
  for (const m of story.route) {
    assert.equal(root.CQC55_DATA.stories[m.opponent].game, 'tpp');
    assert.ok(root.CQC55_DATA.stages.some(stage => stage.id === m.stage));
  }
  for (const uid of [raptor, r00, xof]) {
    assert.equal(root.CQC_COMBAT_SPRITES.getEntry(uid).uid, uid);
    assert.ok(root.CQC55_DATA.fighters.some(fighter => fighter.uid === uid));
    assert.equal(root.CQC55_DATA.stories[uid].edition, 'simulation');
    assert.equal(root.CQC55_DATA.stories[uid].route.length, 8);
  }
  assert.equal(root.CQC55_DATA.fighters.length, 381);
  assert.equal(Object.keys(root.CQC55_DATA.stories).length, 381);
});

test('the complete native catalog accepts its two new rigs and retains a bounded machine count', async () => {
  const root = await createModeRuntime();
  const catalog = root.CQC_MACHINE_PARTS_CATALOG;
  const rigs = root.CQC_MACHINE_PARTS.normalizeCatalog(catalog);
  assert.equal(catalog.machines.length, 66);
  assert.equal(rigs.size, 66);
  assert.ok(rigs.has('ray_mgs2_prototype_ps2_2001'));
  assert.ok(rigs.has('rex_tts_gc_2004'));
  const source = plain(catalog.machines[0]);
  const boundary = {
    schema:'cqc.machine-parts/1',
    machines:Array.from({length:128}, (_, index) => ({...source, id:'test_bound_' + index}))
  };
  assert.equal(root.CQC_MACHINE_PARTS.normalizeCatalog(boundary).size, 128);
  boundary.machines.push({...source, id:'test_bound_128'});
  assert.throws(() => root.CQC_MACHINE_PARTS.normalizeCatalog(boundary), /invalid catalogue schema/);
});

async function createArsenalRuntime() {
  const root = await createModeRuntime();
  vm.runInContext(await read('src/cqc-pass27-arsenal-native-scenes.js'), root, {filename:'src/cqc-pass27-arsenal-native-scenes.js'});
  const html = await read('modules/arsenal-files-v044.html');
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (match[1].includes('const DATA = ')) vm.runInContext(match[1], root, {filename:'arsenal-files-v044.html:data'});
    if (match[1].includes('Pure fixed-step combat simulation.')) {
      vm.runInContext(match[1], root, {filename:'arsenal-files-v044.html:engine'});
      return {root, data:vm.runInContext('DATA', root), engine:root.ArsenalEngine};
    }
  }
  throw Error('Actual Arsenal engine not found');
}

test('real Arsenal stomps hit the visible prototype foot and preserve existing encounter scheduling', async () => {
  const {root, data, engine} = await createArsenalRuntime();
  const provider = root.CQC_LOT4_MACHINE_PROTOTYPES_20261203;
  const scenery = root.CQC_PASS27_ARSENAL_NATIVE_SCENES.bindings();
  assert.equal(scenery.find(row => row.id === 'rex').stageID, 'mgs1_rex_hangar');
  assert.equal(scenery.find(row => row.id === 'rex_tts').stageID, 'tts_rex_hangar');
  assert.equal(scenery.find(row => row.id === 'rex_tts').titleID, 'twin');
  assert.equal(scenery.find(row => row.id === 'ray_mgs2_prototype').stageID, 'p18_mgs2_tanker_cale');
  for (const id of ['ray_mgs2_prototype', 'rex_tts']) {
    const def = data.machines.find(machine => machine.id === id);
    const spec = provider.patterns({def}).find(row => row.kind === 'stomp');
    const scheduleAt = x => {
      const state = engine.create(def, {mode:'combat'});
      state.player.x = x;
      state.boss.clock = 9999;
      const expected = provider.stompPoint(state, spec);
      engine.schedule(state, spec);
      const event = state.events.at(-1);
      assert.equal(event.x, expected.x);
      assert.equal(event.y, expected.y);
      assert.deepEqual(plain(event.nativeContact), plain(expected));
      return {state, event};
    };
    const left = scheduleAt(58), right = scheduleAt(1220);
    assert.equal(left.event.x, right.event.x);
    assert.equal(left.event.y, right.event.y);
    const contact = left.event.x;
    assert.ok(contact >= 58 && contact <= 1220, id + ' landing foot must be inside the playable lane');
    const hit = scheduleAt(contact);
    hit.event.age = hit.event.warn - 1;
    const hp = hit.state.player.hp;
    engine.step(hit.state, {});
    assert.ok(hit.state.player.hp < hp, id + ' player under the visible foot must be hit');
    const away = scheduleAt(Math.abs(contact - 58) > 200 ? 58 : 1220);
    away.event.age = away.event.warn - 1;
    const safeHP = away.state.player.hp;
    engine.step(away.state, {});
    assert.equal(away.state.player.hp, safeHP, id + ' a player away from the visible foot must remain safe');
  }
  for (const id of ['rex', 'peacewalker_biped']) {
    const def = data.machines.find(machine => machine.id === id);
    const a = engine.create(def, {mode:'combat'});
    const spec = engine.patterns(a).find(row => row.kind === 'stomp');
    engine.schedule(a, spec);
    root.CQC_LOT4_MACHINE_PROTOTYPES_20261203 = undefined;
    try {
      const b = engine.create(def, {mode:'combat'});
      engine.schedule(b, spec);
      assert.deepEqual(plain(a.events), plain(b.events), id + ' original scheduling must be unchanged');
    } finally {
      root.CQC_LOT4_MACHINE_PROTOTYPES_20261203 = provider;
    }
    assert.equal(a.events[0].nativeContact, undefined);
  }
});
