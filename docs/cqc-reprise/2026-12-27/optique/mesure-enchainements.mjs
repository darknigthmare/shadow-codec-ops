// Compare the source drawings read in the browser. The legacy inventory
// remains a fixed reference for the protected intervals of each move.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
const path=name=>new URL(name,import.meta.url);
const read=async file=>gunzipSync(await readFile(file)).toString().trim().split('\n').map(s=>JSON.parse(s));
const source=await read(process.argv[3]||path('Maree-dessins.jsonl.gz'));
const target=await read(process.argv[2]||path('Enchainements.jsonl.gz'));
const key=r=>r.uid+':'+r.id;
const old=new Map(source.map(r=>[key(r),r])),seen=new Set();
assert.equal(old.size,3441);assert.equal(source.length,old.size);
const timing=new Map();
let order;
runInNewContext(await readFile(process.argv[4]||path('../../../../public/cqc/src/cqc-enchainement-poses.js'),'utf8'),{
  CQC_ENCHAINEMENT:{register(slots,clocks,_,actors){
    order=slots;
    for(const [uid,ids] of actors)timing.set(uid,ids.map(n=>clocks[n]));
  }}
},{timeout:20000});
assert.equal(order.length,10);
function expand(seq,keys,total){
  const frames=[];
  for(let i=0;i<seq.length;i+=2){
    assert.equal(seq[i],frames.length);
    const frame=keys[seq[i+1]];
    assert.ok(frame);
    const next=seq[i+2]??total;
    assert.ok(next>seq[i]&&next<=total);
    while(frames.length<next)frames.push(frame);
  }
  assert.equal(frames.length,total);
  return frames;
}
const stats=Object.fromEntries(order.map(name=>[name,{views:0,before:0,after:0,extra:0,same:0,five:0,eight:0}]));
const histogram={};
let tests=0,steps=0,active=0,locked=0,salvo=0,newTicks=0,revised=0,better=0;
for(const r of target){
  const id=key(r),p=old.get(id);
  assert.ok(p&&!seen.has(id),id);seen.add(id);
  assert.equal(r.kind,p.kind,id);
  assert.deepEqual(r.times,p.times,id);
  if(r.kind==='pieces'){
    assert.deepEqual(r,p,id);continue;
  }
  const clock=timing.get(r.uid);
  assert.equal(clock?.length,order.length,id);
  const x=p.cells.map(a=>a.join(',')),y=r.cells.map(a=>a.join(','));
  for(const [i,slot]of order.entries()){
    const [kind,,a,b,c,count,gap,telegraph]=clock[i];
    assert.deepEqual([a,b,c],p.times[i],id+'/'+slot);
    const d=a+b+c;
    for(let j=0;j<2;j++){
      const label=id+'/'+slot+'/'+j,table=stats[slot];
      const prev=expand(p.seq[j][i],x,d),now=expand(r.seq[j][i],y,d);
      const n=new Set(prev).size,m=new Set(now).size;
      const composite=id.startsWith('oc__parallaxe:')&&n>=6;
      if(composite)assert.deepEqual(now,prev,label);
      const cuts=[0,a,a+b,d];let modified=false;
      for(let h=0;h<3;h++){
        const start=cuts[h],end=cuts[h+1],available=new Set(now.slice(start,end));
        for(const ref of prev.slice(start,end))assert.ok(available.has(ref),label);
        for(let t=start;t<end;t++){
          const hit=t>=a-2&&t<a+b+3;
          const muzzle=kind==='projectile'&&t>=a&&t<=a+(count-1)*gap+9;
          const warning=telegraph&&t>=a*.3&&t<a;
          if(hit)locked++;
          if(muzzle)salvo++;
          if(h===1)active++;
          if(prev[t]===now[t])continue;
          assert.ok(!hit&&!muzzle&&!warning,label+'@'+t);
          assert.ok((t>start&&now[t]===now[t-1])||(t+1<end&&now[t]===now[t+1]),label+'@'+t);
          modified=true;newTicks++;
        }
      }
      tests++;steps+=d;
      revised+=+modified;
      better+=+(m>n);
      table.views++;table.before+=n;table.after+=m;table.extra+=+(m>n);table.same+=+(m===n);
      table.five+=+(m>=5);table.eight+=+(m>=8);
      histogram[m]=(histogram[m]||0)+1;
    }
  }
}
assert.equal(seen.size,old.size);assert.equal(tests,68280);
console.table(stats);
console.log({tests,steps,active,locked,salvo,newTicks,revised,better,histogram});
