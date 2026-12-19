import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const read=path=>readFileSync(new URL(path,import.meta.url));
const json=path=>JSON.parse(read(path));
const hash=path=>createHash('sha256').update(read(path)).digest('hex');
const cqc='../../../../public/cqc/';
const menu=json('browser/report.json'),combat=json('browser/combat.json');
const {versus,core}=menu.sessions;
const gallery=json('gallery/checks.json');
const old=json('../kinetics/archive/fenrir-runtime.json');
assert.deepEqual(json('browser/fenrir-original.json'),{...old,options:[...old.options,'zombie-archive']});
for(const evidence of [menu,combat]){
  for(const [rel,checksum] of Object.entries(evidence.hashes))assert.equal(hash(cqc+rel),checksum,rel);
}
const rows=name=>{
  const ctx={window:{}};
  runInNewContext(read(cqc+'src/cqc-zombie-'+name+'.js').toString(),ctx);
  const props=Object.values(ctx.window);assert.equal(props.length,1);
  return structuredClone(props[0]);
};
const common=rows('pages'),extra=rows('core-pages'),native=rows('core-idles');
const ids=items=>items.map(o=>o.uid);
assert.deepEqual([common.length,extra.length,native.length],[333,6,5]);
const equalSet=(actual,expected)=>{
  assert.equal(new Set(actual).size,actual.length);
  assert.deepEqual([...actual].sort(),[...expected].sort());
};
for(const [list,receipt] of [[common,'art/proof.json'],[extra,'art/core-proof.json']]){
  const art=json(receipt),pages=new Map(art.pages.map(p=>[p.file,p]));
  equalSet(ids(art.poses),ids(list));
  assert.equal(new Set(art.poses.map(o=>o.rgba)).size,art.unique);
  for(const p of pages.values()){
    const data=read(cqc+p.file);
    assert.equal(hash(cqc+p.file),p.sha256);
    assert.deepEqual([data.length,data.readUInt32BE(16),data.readUInt32BE(20)],[p.bytes,p.width,p.height]);
  }
  for(const r of list){
    const p=pages.get(r.file);
    assert.ok(p&&p.sha256===r.sha256&&r.x>=0&&r.y>=0&&r.x+r.w<=p.width&&r.y+r.h<=p.height,r.uid);
    assert.ok(r.previewStatureBounds.bottom>r.previewStatureBounds.top);
  }
}
for(const nativePair of native)for(const r of [nativePair,nativePair.left])assert.equal(hash(cqc+r.file),r.sha256);
assert.deepEqual([versus.roster,core.roster,versus.older.length,core.older.length],[382,95,40,26]);
assert.deepEqual([versus.priorChoices,core.priorChoices],[573,381]);
assert.deepEqual(versus.additions,[{uid:'archive__xof_hospital_1984',id:'oc-zombie-atelier'}]);
assert.deepEqual(core.additions,[]);
const legacy=[...ids(common),...versus.older,...menu.originals];
assert.equal(legacy.length,381);
equalSet(versus.ids,[...legacy,...ids(versus.additions)]);
equalSet(core.coreOnly,[...ids(extra),...ids(native)]);
equalSet(core.ids,[...ids(common).filter(s=>s.startsWith('core__')),...core.older,...core.coreOnly]);
for(const mode of [versus,core]){
  assert.deepEqual(mode.errors,[]);assert.deepEqual(mode.failed,[]);assert.deepEqual(mode.edgeContact,[]);
  assert.ok(mode.slotsRestored);
  const expectedViews=mode===versus?ids(common):[...ids(common).filter(uid=>uid.startsWith('core__')),...core.coreOnly];
  equalSet(mode.views.map(r=>r[0]),expectedViews);
}
assert.deepEqual(core.second.players.map(p=>p[0]),['core__meryl_mgs1','core__meryl_mgs4']);
for(const label of ['missing','failed','errors','clipped'])assert.deepEqual(combat[label],[]);
for(const slot of [0,1])equalSet(combat.matches.map(m=>m[slot]),ids(common));
assert.ok(combat.matches.every(m=>m[2]===0));
assert.equal(combat.portraits.length,4);
assert.equal(gallery.views,2*(common.length+extra.length+native.length));
assert.deepEqual(gallery.errors,[]);
const csv=read('tracking/queue.csv').toString().trimEnd().split(/\r?\n/).slice(1);
assert.equal(csv.length,1821);
assert.ok(csv.every(line=>line.split(',')[1]!=='zombie'));
console.log('CQC · Zombie ·',versus.ids.length,'Versus ·',core.ids.length,'Core ·',combat.matches.length,'duels Versus ·',gallery.views,'vues hors ligne');
