import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const json=file=>JSON.parse(read(file).toString().replace(/^\uFEFF/,''));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const docs='docs/cqc-reprise/2026-12-12/';
const here=docs+'kinetics/archive/';
const summary=json(here+'summary.json');
const proof=json(here+'covered.json');
const live=json(here+'fenrir-runtime.json');
const key=(uid,family)=>uid+':'+family;
const subject=key(proof.uid,proof.family);

// Only the two leading identifier columns are used. Free text and quoted
// cells are handled by the CSV reader in verify.py.
function inventory(path) {
  const [, ...records]=read(path).toString('utf8').trimEnd().split(/\r?\n/);
  const keys=records.map(line=>{
    const ids=line.match(/^([a-z0-9_]+),([a-z0-9-]+),/);
    assert.ok(ids);
    return key(ids[1],ids[2]);
  });
  assert.equal(new Set(keys).size,keys.length);
  return new Set(keys);
}

test('Historical coverage resolves exactly one existing-style claim, preserving all other UID/family keys',()=>{
  const before=inventory(docs+'scale/archive/queue.csv');
  const current=inventory(here+'queue.csv');
  assert.equal(before.size,2155);
  assert.equal(summary.before,before.size);
  assert.equal(subject,'pass19__fenrir_mgr:cyborg');
  assert.equal(proof.coveredBy,'original');
  assert.equal(proof.newOption,false);
  assert.equal(summary.newPlayableOptions,0);
  assert.ok(before.delete(subject));
  assert.deepEqual(current,before);
  assert.equal(current.size,summary.remaining);
  assert.equal(summary.rightRecordedAfter,2150);
  assert.equal(summary.remainingByFamily.cyborg,279);
  assert.equal(Object.values(summary.actions).reduce((a,b)=>a+b,0),current.size);
  for(const [file,pin] of Object.entries(summary.inputSHA256)) assert.equal(sha(read(file)),pin,file);
});

test('Fenrir has two independently defined native views on the same historical source graph',()=>{
  const scope={};
  for(const [file,pin] of Object.entries(proof.nativeFiles)) {
    const adapter=file.endsWith('/cqc-pass40-fenrir-native-v1.js');
    const bytes=read(adapter?here+'fenrir-p50-bridge.txt':file);
    if(adapter){
      // Check the archived source and the actual game separately. The zombie
      // option must leave both original poses and the gameplay probe identical.
      const current=json(docs+'undead/browser/fenrir-original.json');
      const combat=json(docs+'undead/browser/combat.json');
      assert.equal(sha(read(file)),combat.hashes[file.slice('public/cqc/'.length)]);
      assert.deepEqual(current,{...live,options:[...live.options,'zombie-archive']});
      assert.deepEqual(combat.missing,[]);
    }
    assert.equal(sha(bytes),pin.sha256,file);
    assert.equal(gitBlob(bytes),pin.gitBlob,file);
    if(/fenrir-(data|admission)-v1\.js$/.test(file))runInNewContext(bytes.toString(),scope,{filename:file});
  }
  const approval=scope.CQC_PASS40_FENRIR_ADMISSION;
  assert.ok(approval.approved&&approval.uid===proof.uid);
  const machines=scope.CQC_PASS40_FENRIR_DATA.catalog.machines;
  const left=machines.find(m=>m.id===proof.uid+':left');
  const right=machines.find(m=>m.id===proof.uid+':right');
  assert.equal(machines.length,2);
  assert.equal(left.parts.length,18);
  assert.equal(right.parts.length,18);
  for(const piece of right.parts) {
    const opposite=left.parts.find(p=>p.id===piece.id);
    assert.ok(opposite);
    // Compare both the physical PNG and the source rectangle. The twelve
    // limb sections have distinct cuts in a shared file for both directions.
    assert.notDeepEqual([piece.source,...piece.rect],[opposite.source,...opposite.rect]);
  }
  for(const camera of live.views){
    assert.equal(camera.rootReview,approval.rootReviewSHA256);
    for(const src of camera.sources)assert.equal(sha(read('public/cqc/'+src.file)),src.sha256);
  }
});

test('P50 reference and Chromium comparison use the same unaltered MGR incarnation and exact RGBA output',()=>{
  const data=json('public/cqc/data/costume-archives-p50-20261210.json');
  const original=data.entries.find(r=>r.uid===proof.uid&&r.costumeId==='original');
  assert.ok(original.coversFamilies.includes('cyborg'));
  assert.equal(original.incarnation,live.era);
  assert.equal(original.source.kind,'native-composite');
  const png=read(here+'fenrir-p50-original.png');
  assert.equal(sha(png),original.source.sha256);
  assert.equal(gitBlob(png),proof.originalBlob);
  assert.equal(png.readUInt32BE(16)*png.readUInt32BE(20),live.comparedPixels);
  assert.equal(live.comparedPixels,1024*1024);
  const [right,left]=live.views;
  assert.equal(right.face,1);
  assert.equal(right.rgbaSHA256,live.p50RightRGBA);
  assert.equal(right.changedAgainstP50Right,0);
  assert.equal(left.face,-1);
  assert.notEqual(left.rgbaSHA256,right.rgbaSHA256);
  assert.ok(live.approved&&live.ready);
  assert.deepEqual(live.errors,[]);
  assert.equal(live.match.phase,'fight');
  assert.ok(live.match.draws>=24);
  assert.equal(live.match.loadingDraws,0);
  assert.deepEqual(live.match.players,[1,-1].map(face=>({uid:proof.uid,costume:'original',face})));
  assert.ok(![...live.options,...live.available].includes('cyborg'));
});

test('The 24 priorities, historical refusals and six unadmitted revisions remain separate from selectable costumes',()=>{
  const priority=json(here+'priority.json');
  const held=json(here+'held-sources.json');
  const current=inventory(here+'queue.csv');
  assert.equal(priority.length,24);
  assert.equal(new Set(priority.map(r=>r.rightSHA256)).size,10);
  assert.ok(priority.every(r=>!r.reviewedPairFound));
  assert.deepEqual(priority.filter(r=>r.historicalHold).map(r=>key(r.uid,r.family)).sort(),
    ['roster50__campbell_mgs1:retro','roster50__rose_mgs2:retro','roster50__stillman_mgs2:tuxedo']);
  assert.equal(held.length,6);
  assert.equal(held.flatMap(r=>r.sources).length,16);
  for(const row of held)for(const mode of ['core','vs','support'])assert.match(row[mode],/^Non admis/);
  for(const r of [...priority,...held])assert.ok(current.has(key(r.uid,r.family)));
});
