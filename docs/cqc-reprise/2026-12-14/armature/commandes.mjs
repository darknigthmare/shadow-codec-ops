import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a reference independent of the runtime catalogue, even for one-tick strikes.
function register(name,hash){
  const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
  return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-armature','01c47b26f038abcf6a1af6cef3187cfd580dd5eb7f31f65e3e8b50dcc465e68c');
const rests=register('repos-3a2e1aca','1f1149e2a6c37541f0c1b2aa28b902cdaea44ef4051e96770035210a1af5a134');
assert.equal(commands.length,1900);
assert.equal(rests.length,194);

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
assert.equal(Object.keys(rhythm).length,190);
assert.equal(crouchOnUtility.length,35);

// Use the order of the pinned outfits for opponents, retaining both sides
// of the four paired rests and exactly one entry per incarnation.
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
assert.equal(plan.length,190);
assert.deepEqual(plan.map(row=>row.uid),Object.keys(rhythm));
export const paired=plan.flatMap((row,i)=>row.opposite?[1582+i]:[]);
assert.deepEqual(paired,[1584,1610,1737,1738]);

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++)for(const {uid} of [plan[i],plan[(i+95)%190]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
export const expected=totals(0,190);
assert.deepEqual(expected,{matches:190,commands:3800,checks:25230,active:6230});
