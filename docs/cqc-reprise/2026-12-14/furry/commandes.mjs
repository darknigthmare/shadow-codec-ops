import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a reference independent of the runtime catalogue, even for one-tick strikes.
function register(name,hash){
  const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
  return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-furry','e025543f302d92929f0ebf7c2c55343f1bb677087c52a4024b8b57da973f9e47');
const rests=register('repos-ca3fd0f6','583839f324b5de6b32adaf77483de707f2bd82163a13f5507bb27f5d936ffcc6');
assert.equal(commands.length,1890);
assert.equal(rests.length,192);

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
assert.equal(Object.keys(rhythm).length,189);
assert.equal(crouchOnUtility.length,35);

// Use the order of the pinned outfits for opponents, retaining both sides
// of the three paired rests and exactly one entry per incarnation.
const outfits=new Map();
for(const [uid,id,side,file,sha,...rect] of rests){
  const rest={file,sha,rect:rect.map(Number)};
  if(side==='G'){
    const pair=outfits.get(uid);
    assert.ok(pair?.id===id&&!pair.opposite,uid);
    pair.opposite=rest;
  }else{
    assert.equal(side,'D');
    assert.ok(!outfits.has(uid),uid);
    assert.equal(counts[uid]?.commands,10,uid);
    const utility=crouchOnUtility.includes(uid)?'crouch':'guard';
    outfits.set(uid,{uid,id,utility,facing:1,main:rest});
  }
}
export const plan=[...outfits.values()];
assert.equal(plan.length,189);
assert.deepEqual(plan.map(row=>row.uid),Object.keys(rhythm));
export const paired=plan.flatMap((row,i)=>row.opposite?[1963+i]:[]);
assert.deepEqual(paired,[1979,2117,2118]);

// The two Ghost Babel fighters share a supplied still, but their moves differ.
const [first,second]=[1998,2134].map(n=>plan[n-1963]);
assert.deepEqual(first.main,second.main);
assert.notDeepEqual(rhythm[first.uid],rhythm[second.uid]);
assert.equal(plan[2149-1963].id,'oc-furry-atelier');

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++)for(const {uid} of [plan[i],plan[(i+94)%plan.length]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
export const expected=totals(0,plan.length);
assert.deepEqual(expected,{matches:189,commands:3780,checks:25098,active:6198});
