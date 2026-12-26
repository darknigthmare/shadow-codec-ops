import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Keep a timing reference independent of runtime, including one-tick strikes.
const src=readFileSync(new URL('../registre/commandes-insigne.csv',import.meta.url));
assert.equal(createHash('sha256').update(src).digest('hex'),'0284749ab52d9ee874f53eb2de5dbf9fec448d7674f7fecb15309af387a8f1c7');
export const rhythm={},crouchOnUtility=[];
const counts={};
const views=readFileSync(new URL('../registre/repos-7264f42a.csv',import.meta.url));
assert.equal(createHash('sha256').update(views).digest('hex'),'dccdd39b6c258be0735b6a8478f551a3b71d67327efedd0ec6e16073d17f327b');
const seen=new Set(),uids=[];
export const leftFacing=[];
for(const line of views.toString().trimEnd().split('\n').slice(1)){
  const [uid,id,side]=line.split(',');
  const key=uid+'/'+id;
  if(seen.has(key))continue;
  seen.add(key);
  uids.push(uid);
  if(side==='G')leftFacing.push(id);
}
assert.equal(uids.length,202);
assert.equal(leftFacing.length,3);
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
  for(const t of new Set([1,startup-1,startup,end-1,end,done-1,done])){
    if(t<1||t>done)continue;
    stats.checks++;
    if(t>=startup&&t<end)stats.active++;
  }
}
assert.equal(Object.keys(rhythm).length,29);
assert.equal(crouchOnUtility.length,8);


export function totals(start,stop){
  const stats={matches:stop-start,commands:0,checks:0,active:0};
  for(let i=start;i<stop;i++)for(const uid of [uids[i],uids[(i+101)%202]]){
    for(const field of ['commands','checks','active'])stats[field]+=counts[uid][field];
  }
  return stats;
}
export const expected=totals(0,202);
assert.equal(expected.commands,4040);
