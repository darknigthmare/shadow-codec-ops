import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a timing reference independent of runtime, including one-tick strikes.
const src=readFileSync(new URL('../registre/commandes-horde.csv',import.meta.url));
assert.equal(createHash('sha256').update(src).digest('hex'),'4a047178a9f8f151c26842b076acbdf384893d2367994c67744bfdca0c64aa2d');
export const rhythm={},crouchOnUtility=[];
const counts={};
export const expected={matches:190,commands:0,checks:0,active:0};
for(const line of src.toString().trimEnd().split('\n').slice(1)){
  const [uid,slot,pose,prep,active,recovery,start,finish]=line.split(',');
  const moves=rhythm[uid]??={};
  assert.ok(!moves[slot]);
  moves[slot]=start[0]+pose[0]+finish[0];
  if(slot==='utility'){
    assert.ok(['guard','crouch'].includes(pose));
    if(pose==='crouch')crouchOnUtility.push(uid);
  }
  const startup=Number(prep)+1,end=startup+Number(active),done=end+Number(recovery);
  const stats=counts[uid]??={commands:0,checks:0,active:0};
  stats.commands++;
  expected.commands+=2;
  for(const t of new Set([1,startup-1,startup,end-1,end,done-1,done])){
    if(t<1||t>done)continue;
    stats.checks++;
    expected.checks+=2;
    if(t>=startup&&t<end){stats.active++;expected.active+=2;}
  }
}
assert.equal(Object.keys(rhythm).length,190);
assert.equal(crouchOnUtility.length,35);
assert.equal(expected.commands,3800);

export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  const uids=Object.keys(rhythm);
  for(let i=start;i<stop;i++)for(const uid of [uids[i],uids[(i+95)%190]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
assert.deepEqual(totals(0,190),expected);
