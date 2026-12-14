import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const read = file => readFile(new URL(file, runtime), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const uid = 'pass19__hammerhead_mgr';

async function academy(withNativeRig) {
  const document = {baseURI:'https://cqc.example.test/cqc/modules/combat-academy-v053.html',readyState:'loading',addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},getElementById(){return null;}};
  let fetchCount = 0;
  const root = vm.createContext({console,URL,document,setTimeout,clearTimeout,queueMicrotask,fetch:async()=>{fetchCount++;throw Error('Roster admission must not load images');}});
  root.window = root;
  const html = await read('modules/combat-academy-v053.html');
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const source = /\bsrc="([^\"]+)"/.exec(match[1]);
    if (!withNativeRig && (match[1].includes('academy-native-hammerhead') || source && /cqc-pass28-missing-machine|cqc-pass18-machine-bridge/.test(source[1]))) continue;
    if (source) {
      const file = source[1].replace(/^\.\.\//, '');
      vm.runInContext(await read(file), root, {filename:file});
    } else {
      vm.runInContext(match[2], root, {filename:'combat-academy-v053.html'});
      if (match[2].includes('const ACADEMY=')) return {root,data:vm.runInContext('ACADEMY',root),fetchCount};
    }
  }
  throw Error('Actual Academy roster initialization not found');
}

test('real Academy script order admits existing native Hammerhead and preserves the other 380 mastery profiles', async () => {
  const missing = await academy(false), complete = await academy(true);
  assert.equal(missing.data.fighters.length, 380, 'reproduces the missing parent admission');
  assert.equal(missing.data.fighters.some(fighter => fighter.uid === uid), false);
  assert.equal(complete.data.fighters.length, 381);
  assert.equal(complete.data.fighterCount, 381);
  assert.equal(complete.data.masteryProfileCount, 381);
  assert.equal(complete.data.masteryTrialCount, 3048);
  assert.equal(complete.root.CQC_PASS18_MACHINES.has(uid), true);
  const provider = complete.root.CQC_PASS28_MISSING_MACHINE;
  const normalized = complete.root.CQC_MACHINE_PARTS.normalizeCatalog(provider.catalog);
  const pair = provider.playableMappings[uid];
  assert.equal(pair.length, 2);
  for (const id of pair) assert.ok(normalized.has(id), 'native facing admitted by real rig schema: ' + id);
  assert.equal(complete.root.CQC_COMBAT_SPRITE_CATALOG.entries[uid], undefined, 'no fabricated original sprite');
  assert.equal(complete.fetchCount, 0, 'metadata admission does not decode parent previews');
  for (const fighter of missing.data.fighters) {
    assert.deepEqual(plain(complete.data.fighters.find(current => current.uid === fighter.uid)), plain(fighter), fighter.uid);
    assert.deepEqual(plain(complete.data.mastery[fighter.uid]), plain(missing.data.mastery[fighter.uid]), fighter.uid + ': prior authored trials');
  }
  const profile = complete.data.mastery[uid], fighter = complete.data.fighters.find(fighter => fighter.uid === uid);
  assert.equal(profile.evidence, 'adaptation');
  assert.equal(profile.trials.length, 8);
  for (const trial of profile.trials) {
    assert.equal(trial.name, fighter.combat.moves[trial.slot].name);
    assert.equal(trial.startup, fighter.combat.moves[trial.slot].startup);
  }
  assert.ok(complete.data.episodeSchools.find(school => school.id === 'mgr').fighters.includes(uid));
  const xof = 'archive__xof_hospital_1984';
  const unit = complete.data.fighters.find(f => f.uid === xof);
  assert.ok(complete.data.episodeSchools.find(school => school.id === 'tpp').fighters.includes(xof));
  assert.equal(complete.data.mastery[xof].trials.length, 8);
  for (const trial of complete.data.mastery[xof].trials) {
    assert.equal(trial.name, unit.combat.moves[trial.slot].name);
    assert.equal(unit.combat.moves[trial.slot].id, xof + '::' + trial.slot);
  }
  const before = JSON.stringify(complete.data);
  complete.root.CQC_MODE_ROSTER_LINKS.academy(complete.data);
  assert.equal(JSON.stringify(complete.data), before, 'repeated linking cannot duplicate profiles or trials');
});
