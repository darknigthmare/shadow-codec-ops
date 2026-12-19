import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import measure from '../docs/cqc-reprise/2026-12-12/scale/extraction/check-pivots.cjs';

const root = new URL('../', import.meta.url);
const bytes = path => readFileSync(new URL(path, root));
const read = path => JSON.parse(bytes(path));
const sha = data => createHash('sha256').update(data).digest('hex');
const game = read('public/cqc/data/veilbreak-content.json');
const proof = dir => read('docs/cqc-reprise/2026-12-12/field/'+dir+'/admission.json').assets;
const families = ['gala', 'chassis', 'retro', 'derive', 'revenant'];

test('every one of the ten agents owns eight distinct poses, including the five new collections', () => {
  const identities = new Set(), images = new Set();
  for (const actor of game.fighters) {
    assert.equal(actor.costumes.length, 8);
    assert.deepEqual(actor.costumes.slice(3).map(c => c.id), families.map(f => actor.id+'_'+f));
    for (const c of actor.costumes) {
      identities.add(c.id);
      images.add(sha(bytes('public/cqc/'+c.sprite)));
    }
  }
  assert.equal(identities.size, 80);
  assert.equal(images.size, 80);
  assert.equal(game.production.authoredCounts.costumeDesigns, 80);
  const {generatedArtCounts:art, reconciliationField:field} = game.production;
  assert.equal(art.alternativeCostumes, 70);
  assert.deepEqual(field.collections, families);
  assert.equal(field.addedCostumes, 50);
  assert.equal(field.addedPortraits, 40);
  assert.equal(field.currentNativeImages, field.previousNativeImages + 90);
  assert.equal(art.total, field.currentNativeImages + art.victoryScenes + art.servicePoseSheets + art.outfitPoseSheets + art.walkSheets + art.defenseSheets + art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
});

for (const [index, family] of families.entries()) {
  test(family+' preserves both foot anchors, native alpha and proportions in battle', () => {
    const rows = proof(family);
    assert.equal(rows.length, 10);
    for (const actor of game.fighters) {
      const row = rows.find(r => r.actorId === actor.id);
      const outfit = actor.costumes[index+3];
      assert.equal(outfit.id, row.id);
      assert.equal(row.index, index+3);
      assert.equal(row.reference, actor.sprite);
      assert.equal(sha(bytes('public/cqc/'+actor.sprite)), row.referenceSha256);
      assert.equal(outfit.name, row.name);
      assert.equal(outfit.sprite, row.path);
      assert.equal(outfit.visualBrief, row.visualBrief);
      assert.equal(outfit.artStatus, 'generated_static_costume');
      assert.equal(outfit.mechanicalChange, false);
      assert.equal(outfit.canonical, false);
      assert.equal(row.orientation, 'right');
      const actual = measure(new URL('public/cqc/'+outfit.sprite, root));
      for (const key of ['sha256','bytes','width','height','metrics']) assert.deepEqual(actual[key], row[key], row.id+' '+key);
      assert.equal(actual.sha256, row.nativeSHA256);
      assert.ok(actual.metrics.edgeAlphaPeak <= 24, row.id);
      assert.deepEqual(outfit.bounds, actual.metrics.alphaBounds24);
      assert.equal(outfit.pivot, actual.metrics.pivotXInBounds);
      const [,,width,height] = outfit.bounds;
      assert.ok(Math.max(outfit.pivot,1-outfit.pivot)*230*width/height < 112, row.id);
    }
  });
}

test('the 40 opponents retain distinct portraits at the native source dimensions', () => {
  const rows = proof('portraits');
  assert.equal(rows.length, 40);
  assert.equal(new Set(rows.map(r => r.sha256)).size, 40);
  assert.equal(new Set(rows.map(r => r.nativeSHA256)).size, 40);
  for (const actor of [...game.enemies, ...game.bosses]) {
    const row = rows.find(r => r.actorId === actor.id);
    assert.equal(row.reference, actor.sprite);
    assert.equal(row.path, actor.portrait);
    assert.equal(sha(bytes('public/cqc/'+actor.sprite)), row.referenceSha256);
    const png = bytes(row.sourcePath), web = bytes('public/cqc/'+actor.portrait);
    assert.equal(sha(png), row.nativeSHA256);
    assert.equal(sha(web), row.sha256);
    assert.equal(web.toString('ascii', 8, 16), 'WEBPVP8 ');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [row.width, row.height]);
    assert.deepEqual([web.readUInt16LE(26)&16383, web.readUInt16LE(28)&16383], [row.width, row.height]);
  }
});

test('the guide orients each command to the active fighter and renders all 500 move costs', () => {
  const host = {};
  runInNewContext(bytes('public/cqc/originals/veilbreak/battle-guide.js').toString(), host);
  const {input, description} = host.VeilbreakGuide;
  const keys = {light:'J', special:'I'};
  for (const face of [1,-1]) {
    assert.equal(input('low',{face},keys), '↓ + J');
    assert.equal(input('specialForward',{face},keys), (face===1?'→':'←')+' + I');
    assert.equal(input('specialBack',{face},keys), (face===1?'←':'→')+' + I');
  }
  let count = 0;
  for (const actor of [...game.fighters, ...game.enemies, ...game.bosses]) {
    const {moves, resource} = actor.combat;
    for (const move of Object.values(moves)) {
      const label = description(move, resource);
      assert.doesNotMatch(label,/NaN|undefined/);
      if (move.cost) assert.ok(label.includes((resource.kind==='heat'?'+':'−')+move.cost+' '+resource.label.toLocaleLowerCase('fr')));
      count++;
    }
  }
  assert.equal(count, 500);
});

test('the 80 preview cells bind to the right costume with a fraction of the full sprite transfer', async () => {
  const {lookSheets} = await import('../public/cqc/originals/veilbreak/look-sheets.js');
  let miniatureBytes=0, fullBytes=0;
  for(const actor of game.fighters){
    const sheet=lookSheets[actor.id];
    assert.deepEqual(sheet.ids,actor.costumes.map(c=>c.id));
    const data=bytes('public/cqc/'+sheet.file);
    assert.ok(sheet.file.endsWith('-'+sha(data).slice(0,12)+'.webp'));
    miniatureBytes+=data.length;
    for(const c of actor.costumes)fullBytes+=bytes('public/cqc/'+c.sprite).length;
  }
  assert.ok(miniatureBytes<fullBytes*.02);
});
