import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a reference independent of the runtime catalogue, even for one-tick strikes.
function register(name,hash){
  const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
  return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-retro','513d59b64399fabeeb9dd2606f27ecf97cd903183a1d4f41ac56b496e3c57a22');
const rests=register('repos-d51b1202','413e01190646749ce5cf0f92dc8928bf0aa740cc68e5696d60517dc9e0d924af');
assert.equal(commands.length,1870);
assert.equal(rests.length,188);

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
assert.equal(Object.keys(rhythm).length,187);
assert.equal(crouchOnUtility.length,34);

// Use the order of the pinned outfits for opponents, retaining both sides
// of the paired rest for the Mist unit and exactly one entry per incarnation.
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
assert.equal(plan.length,187);
assert.deepEqual(plan.map(row=>row.uid),Object.keys(rhythm));
export const paired=plan.flatMap((row,i)=>row.opposite?[2152+i]:[]);
assert.deepEqual(paired,[2304]);

// The two Ghost Babel fighters share a supplied still, but their moves differ.
const [first,second]=[2185,2321].map(n=>plan[n-2152]);
assert.deepEqual(first.main,second.main);
assert.notDeepEqual(rhythm[first.uid],rhythm[second.uid]);
assert.equal(plan[2304-2152].id,'retro');
assert.equal(plan[2336-2152].id,'oc-retro-atelier');
assert.equal(plan.filter(row=>row.id==='oc-retro-archive').length,185);

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++)for(const {uid} of [plan[i],plan[(i+93)%plan.length]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
export const expected=totals(0,plan.length);
assert.deepEqual(expected,{matches:187,commands:3740,checks:24830,active:6130});
