import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {verify} from '../docs/cqc-reprise/2026-12-12/tide/poses/verify.mjs';

const base = new URL('../public/cqc/',import.meta.url);
const evidence = new URL('../docs/cqc-reprise/2026-12-12/tide/',import.meta.url);
const read = file => readFile(new URL(file,base));
const proof = async file => JSON.parse(await readFile(new URL(file,evidence)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const game = JSON.parse(await read('data/veilbreak-content.json'));
const prefix = 'originals/veilbreak/';
const report = await proof('poses/report.json');
const {generatedArtCounts:art,reconciliationTide:batch} = game.production;

test('all 70 alternative costumes have unique native movement sheets at their exact path', async()=>{
  const roster = game.fighters.flatMap(f=>f.costumes.slice(1).map(c=>({...c,owner:f.id})));
  assert.equal(roster.length,70);
  assert.equal(report.data.length,roster.length);
  const seen=new Set();
  for (const {id,sprite,owner} of roster) {
    const row=report.data.find(entry=>entry.id===id);
    assert.equal(row.fighter,owner);
    assert.equal(row.sprite,sprite);
    assert.equal(row.originalSha,digest(await read(sprite)));
    assert.equal(row.path,prefix+'assets/outfit-poses/'+id+'.png');
    const bytes=await read(row.path);
    assert.equal(bytes.length,row.bytes);
    assert.equal(bytes.readUInt32BE(0),0x89504e47);
    assert.equal(bytes[25],6);
    assert.equal(bytes.readUInt32BE(16),row.sheet.W);
    assert.equal(bytes.readUInt32BE(20),row.sheet.H);
    assert.equal(digest(bytes),row.sha256);
    seen.add(row.sha256);
  }
  assert.equal(seen.size,70);
  assert.deepEqual(report.arena.slice().sort(),roster.map(r=>r.id).sort());
  assert.deepEqual(report.pending,[]);
  assert.deepEqual(report.errors,[]);
  assert.equal(report.fallback,'vb_latch_extraction');
});

test('drawn phases follow the real light-action timeline, keep both soles stable and stop on interruption', async()=>{
  const atlas=await read(prefix+'battle-outfit-poses.js');
  const checks=await verify(atlas.toString(),report.data,game.fighters);
  assert.deepEqual(checks,report.checks);
  assert.equal(report.poses,210);
  assert.equal(batch.lightActionOutfits,art.servicePoseSheets+art.outfitPoseSheets);
  assert.equal(batch.lightActionPoses,3*batch.lightActionOutfits);
  assert.equal(batch.previousNativeImages,game.production.reconciliationEncore.currentNativeImages);
  assert.equal(batch.addedOutfitSheets,report.data.length);
  assert.equal(art.outfitPoseSheets,report.admitted);
  assert.equal(batch.currentNativeImages,batch.previousNativeImages+art.outfitPoseSheets);
  assert.equal(art.total,batch.currentNativeImages+art.walkSheets+art.defenseSheets+art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
});

test('each of the six giant covers has separate sounds for the break and landing',async()=>{
  const audio=await proof('../cadence/audio/plates/audit.json'),rigs=await proof('../riptide/giants/report.json');
  assert.equal(audio.sourceSHA256,digest(await read(prefix+'battle-audio.js')));
  assert.deepEqual(audio.errors,[]);
  assert.equal(batch.giantPanels,6);
  assert.equal(batch.panelSounds,12);
  assert.equal(new Set(audio.rows.map(r=>r.sha256)).size,12);
  for(const rig of rigs.machines)for(let i=0;i<rig.plates;i++){
    const cues=audio.rows.filter(r=>r.id===rig.id&&r.index===i);
    assert.deepEqual(cues.map(r=>r.event).sort(),['land','release']);
    assert.ok(cues.every(r=>r.peakDBFS<0&&r.durationMs>0));
  }
});

test('the game loads outfit and machinery modules before the battle loop',async()=>{
  const page=(await read(prefix+'battle.html')).toString();
  for (const order of [['battle-outfit-poses','battle-poses','battle'],['industrial-machines','transit-machines','battle-machines','rig-panels','battle']]){
    let prev=-1;
    for(const name of order){
      const offset=page.indexOf('src="'+name+'.js"');
      assert.ok(offset>prev,name);
      prev=offset;
    }
  }
});
