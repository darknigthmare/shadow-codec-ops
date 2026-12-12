/* Offline verification of public-byte receipts and the two local fights. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p+'.json'));
const csv=p=>read(p+'.csv').trim().split(/\r?\n/).slice(1).map(l=>l.split(','));
const checks=json('checks'),fight=json('fight');
const sources=json('../../../field/archive/sources');
const pngs=sources.filter(r=>r[3].endsWith('.png'));
const local=new Set(csv('../../../field/archive/matches').map(([sha])=>sha));
const remote=pngs.filter(row=>!local.has(row[4]));
const missingOne=csv('../next').filter(row=>+row[6]===1);
const clients=missingOne.flatMap(([,uid,id,modes])=>modes.split('+').map(m=>[m,uid,id]));
const wanted=new Set(clients.map(a=>a.join(':')));
const byPin=new Map(checks.results.map(r=>[r.pin,r]));

test('Every PNG not previously identified in Git has one exact immutable receipt',()=>{
  assert.equal(local.size,280);
  assert.equal(checks.providerStop,false);
  assert.equal(checks.expected,274);
  assert.equal(checks.results.length,checks.expected);
  assert.equal(checks.passed,checks.expected);
  assert.equal(byPin.size,checks.expected);
  assert.equal(new Set(pngs.map(r=>r[4])).size,byPin.size+local.size);
  assert.deepEqual(new Set(remote.map(r=>r[4])),new Set(byPin.keys()));
  for(const [pin,r] of byPin){
    assert.match(r.path,/^[a-f0-9]{40}\/raw\/[a-f0-9]{64}\.png$/);
    assert.ok(r.path.endsWith('/'+pin+'.png'));
    assert.equal(r.status,200);assert.equal(r.sha256,pin);
    assert.ok(r.ok&&r.cors&&r.decoded);
    assert.equal(r.bytes,r.expected);assert.ok(r.height>0&&r.width>0);
    assert.equal(r.mime,'image/png');assert.equal(r.mode,'RGBA');
    const references=remote.filter(row=>row[4]===pin);
    assert.ok(references.every(row=>row[3]===r.path&&row[5]===r.bytes));
    assert.deepEqual(new Set(r.owners.map(row=>row.join(':'))),new Set(references.map(r=>r.slice(0,3).join(':'))));
    assert.equal(r.first,r.owners.some(row=>wanted.has(row.join(':'))));
  }
  assert.equal(checks.verifiedBytes,checks.results.reduce((n,r)=>n+r.bytes,0));
  assert.equal(checks.verifiedBytes,509508687);
  assert.equal(fight.dimensionsChecked,byPin.size);
});

test('Priority entries and two distinct client populations remain accounted for',()=>{
  assert.equal(missingOne.length,55);assert.equal(clients.length,68);
  assert.equal(checks.first,51);assert.equal(checks.results.filter(r=>r.first).length,checks.first);
  for(const row of clients){
    const files=remote.filter(t=>t.slice(0,3).join(':')===row.join(':'));
    assert.equal(new Set(files.map(r=>r[4])).size,1);
    assert.ok(byPin.get(files[0][4]).first);
  }
  const earlier=json('../previews').results;
  for(const [mode,count] of [['versus',132],['core',41]]){
    const choices=new Set(remote.filter(r=>r[0]===mode).map(r=>r.slice(1,3).join(':')));
    assert.equal(choices.size,count);
    assert.ok(earlier.filter(r=>r.mode===mode).every(r=>!choices.has(r.uid+':'+r.id)));
  }
});

test('Only two specific costumes are recorded as seen in a live fight per engine',()=>{
  const pair=[['core__venom','cyborg',1],['core__snake','mgs3-camo-swamp',-1]];
  for(const mode of ['core','versus']){
    const s=fight.sessions[mode];
    assert.deepEqual(s.errors,[]);assert.equal(s.match.phase,'fight');
    assert.deepEqual(s.match.published,[true,true]);
    assert.deepEqual(s.match.players,pair);
    assert.deepEqual(s.chosen,pair.map(([uid,id],slot)=>({committed:true,slot,uid,id})));
    const expected=sources.filter(([m,u,c])=>m===mode&&pair.some(([uid,id])=>uid===u&&id===c));
    assert.deepEqual(new Set(s.requests),new Set(expected.map(r=>r[3])));
    const absent=new Set(expected.filter(r=>r[3].endsWith('.png')&&!local.has(r[4])).map(r=>r[4]));
    assert.equal(absent.size,2);
    assert.ok([...absent].every(h=>byPin.get(h)?.ok));
  }
});
