import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a reference independent of the runtime catalogue, even for one-tick strikes.
function register(name,hash){
  const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
  return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-soiree','e42d619491c93f13cf6dd37fb670058d0548ac125326192970b3e2b768e07331');
const rests=register('repos-78cfc137','31b19950150436aa7187b6101a843cfef3b36dd33fb1444929d3d5b07767754b');
assert.equal(commands.length,1880);
assert.equal(rests.length,193);

export const rhythm={},timings={},crouchOnUtility=[];
const counts={};
for(const [uid,slot,pose,prep,active,recovery,start,finish] of commands){
  const moves=rhythm[uid]??={};
  assert.ok(!moves[slot]);
  moves[slot]=start[0]+pose[0]+finish[0];
  if(slot==='utility'){
    assert.ok(['guard','crouch'].includes(pose));
    if(pose==='crouch')crouchOnUtility.push(uid);
  }
  const startup=Number(prep)+1,end=startup+Number(active),done=end+Number(recovery);
  (timings[uid]??={})[slot]=[startup,Number(active),Number(recovery)];
  const stats=counts[uid]??={commands:0,checks:0,active:0};
  stats.commands++;
  for(const t of new Set([1,startup-1,startup,end-1,end,done-1,done])){
    if(t<1||t>done)continue;
    stats.checks++;
    if(t>=startup&&t<end)stats.active++;
  }
}
assert.equal(Object.keys(rhythm).length,188);
assert.equal(crouchOnUtility.length,35);

// A score belongs to the incarnation. Each of its outfits keeps its own
// source drawings and action sheet, even across a change of evening wear.
const outfits=new Map();
for(const [uid,id,side,file,sha,...rect] of rests){
  const key=uid+'/'+id;
  const rest={file,sha,rect:rect.map(Number)};
  if(side==='G'){
    const pair=outfits.get(key);
    assert.ok(pair&&!pair.opposite,key);
    pair.opposite=rest;
  }else{
    assert.equal(side,'D');
    assert.ok(!outfits.has(key),key);
    assert.equal(counts[uid]?.commands,10,uid);
    const utility=crouchOnUtility.includes(uid)?'crouch':'guard';
    outfits.set(key,{uid,id,utility,facing:1,main:rest});
  }
}
export const plan=[...outfits.values()];
assert.equal(plan.length,191);
assert.deepEqual([...new Set(plan.map(row=>row.uid))],Object.keys(rhythm));
export const paired=plan.flatMap((row,i)=>row.opposite?[1772+i]:[]);
assert.deepEqual(paired,[1928,1929]);
for(const [n,uid] of [[1778,'archive__virgil_at9'],[1799,'roster50__kaz_mgsv'],[1914,'archive__reeve']]){
  const both=plan.filter(row=>row.uid===uid);
  assert.deepEqual(both,plan.slice(n-1772,n-1772+2));
  assert.deepEqual(both.map(row=>row.id),['oc-tuxedo-collection','oc-tuxedo-archive']);
  assert.notDeepEqual(both[0].main,both[1].main);
}
// The shared source cell in Ghost Babel must not collapse its two scores.
const [first,second]=[1807,1945].map(n=>plan[n-1772]);
assert.deepEqual(first.main,second.main);
assert.notDeepEqual(rhythm[first.uid],rhythm[second.uid]);

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++)for(const {uid} of [plan[i],plan[(i+95)%plan.length]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
export const expected=totals(0,plan.length);
assert.deepEqual(expected,{matches:191,commands:3820,checks:25360,active:6260});
