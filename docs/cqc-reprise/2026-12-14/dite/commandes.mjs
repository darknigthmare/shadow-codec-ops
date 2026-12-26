import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a reference independent of the runtime catalogue, even for one-tick strikes.
function register(name,hash){
  const data=readFileSync(new URL('../registre/'+name+'.csv',import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
  return data.toString().trimEnd().split('\n').slice(1).map(line=>line.split(','));
}
const commands=register('commandes-dite','c41ef0cfdeebbf0ce018a88f556288210154fff16d3a1f45c8c0c41ea571a87e');
const rests=register('repos-5d1cca12','fe6fd2b6ddae9a19336823aac96aea507641170d86b8a3adf74bc23532ab6b3b');
assert.equal(commands.length,1880);
assert.equal(rests.length,381);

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
assert.equal(crouchOnUtility.length,34);

// A score belongs to the incarnation. Each of its outfits keeps its own
// source drawings and sheet, even when both looks belong to the same family.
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
assert.equal(plan.length,370);
const profiles=Object.keys(rhythm);
assert.deepEqual([...new Set(plan.map(row=>row.uid))],profiles);
export const paired=plan.flatMap((row,i)=>row.opposite?[2339+i]:[]);
assert.deepEqual(paired,[2340,2353,2492,2493,2528,2532,2557,2596,2620,2674,2675]);
const chassis=row=>row.id.includes('cyborg');
assert.ok(plan.slice(0,188).every(row=>!chassis(row)));
assert.ok(plan.slice(188).every(chassis));

// Blade Wolf has two looks in Dité. Reeve only has a chassis in this batch.
const singles=[];
for(const uid of profiles){
  const looks=plan.filter(row=>row.uid===uid);
  if(looks.length===1){singles.push(uid);continue;}
  assert.equal(looks.length,2,uid);
  assert.notDeepEqual(looks[0].main,looks[1].main,uid);
  if(uid==='core__blade_wolf'){
    assert.deepEqual(looks.map(row=>row.id),['oc-survive-archive','oc-survive-collection']);
  }else assert.deepEqual(looks.map(chassis),[false,true],uid);
}
assert.deepEqual(singles,['archive__dwalker','roster51__grayfox_tts','archive__walker_gear',
  'core__bigboss_sr','completion__gekko_mgs4','archive__reeve']);

// The two Ghost Babel records share a supplied still in each family.
// The commands and all six new drawings stay specific to each record.
for(const pair of [[2373,2509],[2555,2691]]){
  const [first,second]=pair.map(n=>plan[n-2339]);
  assert.deepEqual(first.main,second.main);
  assert.notDeepEqual(rhythm[first.uid],rhythm[second.uid]);
}

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++){
    const pair=[plan[i],plan[(i+185)%plan.length]];
    assert.notEqual(pair[0].uid,pair[1].uid);
    for(const {uid} of pair){
      for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
    }
  }
  return stats;
}
export const expected=totals(0,plan.length);
assert.deepEqual(expected,{matches:370,commands:7400,checks:49132,active:12132});
