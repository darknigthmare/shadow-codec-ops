// Count the source cells per command. Replaying a cell after the recovery
// does not add a drawing. A mirrored sheet is counted once across both sides.
// A machine composed of pieces has a clock, but no single body sprite.
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const read=async p=>gunzipSync(await readFile(p)).toString().trim().split('\n').map(s=>JSON.parse(s));
const rows=await read(process.argv[2]||new URL('Maree-dessins.jsonl.gz',import.meta.url));
const codes=await read(new URL('Maree-commandes.jsonl.gz',import.meta.url));
const key=r=>r.uid+':'+r.id;
const registry=new Map(codes.map(r=>[key(r),r]));
const seen=new Set(),looks=new Set(),sheets=new Set(),frames=new Set(),types={};
const commands=Object.fromEntries(slots.map(name=>[name,[]]));
let total=0,steps=0,actions=0,blocks=0,dupes=0;
for(const r of rows){
  const k=key(r),target=registry.get(k);
  assert.ok(target&&!seen.has(k),k);
  seen.add(k);looks.add(r.uid);
  assert.deepEqual(target.commands,slots,k);
  assert.ok(['pieces','rig','drawn','native'].includes(r.kind),k);
  assert.equal(r.times.length,slots.length,k);
  const local=new Set();
  const group=types[r.kind]??={appearances:0,ticks:0,views:0,oneDrawing:0};
  group.appearances++;
  if(r.kind==='pieces'){
    assert.equal(r.seq,undefined,k);assert.equal(r.cells,undefined,k);
  }else{
    assert.equal(r.seq.length,2,k);
    assert.ok(r.cells.length>0,k);
    for(const cell of r.cells){
      const [sha,x,y,w,h]=cell;
      assert.match(sha,/^[0-9a-f]{64}$/,k);
      assert.ok(cell.length===5&&[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0,k);
      sheets.add(sha);frames.add(cell.join(','));
    }
    dupes+=r.cells.length-new Set(r.cells.map(a=>a.join(','))).size;
    for(const list of r.seq)assert.equal(list.length,slots.length,k);
  }
  for(const [j,slot]of slots.entries()){
    const section=r.times[j];
    assert.ok(section.length===3&&section.every(t=>Number.isInteger(t)&&t>=0),k);
    const ticks=section.reduce((n,t)=>n+t);
    assert.ok(ticks>0,k);total++;
    for(let d=0;d<2;d++){
      const label=k+'/'+slot+'/'+d;
      assert.equal(target.sweep[slot][d].ticks,ticks,label);
      steps+=ticks;group.ticks+=ticks;
      if(r.kind==='pieces')continue;
      actions++;
      const route=r.seq[d][j],ids=new Set();
      assert.ok(route.length>=2&&route.length%2===0&&route[0]===0,label);
      for(let i=0;i<route.length;i+=2){
        const t=route[i],id=route[i+1];
        assert.ok(Number.isInteger(id)&&id>=0&&id<r.cells.length,label);
        assert.ok(Number.isInteger(t)&&t<ticks&&(!i||t>route[i-2]&&id!==route[i-1]),label);
        ids.add(id);local.add(id);blocks++;
      }
      group.views+=ids.size;if(ids.size===1)group.oneDrawing++;
      commands[slot].push(ids.size);
    }
  }
  assert.equal(local.size,r.cells?.length||0,k);
}
assert.equal(looks.size,382);
assert.equal(seen.size,3441);
assert.equal(seen.size,registry.size);
assert.equal(types.pieces.appearances,27);
assert.equal(total,34410);
assert.equal(actions,68280);
assert.equal(steps,3470742);
const spread={};
for(const [key,counts]of Object.entries(commands)){
  counts.sort((a,b)=>a-b);
  assert.equal(counts.length,6828);
  const n=counts.length/2;
  spread[key]={min:counts[0],median:(counts[n-1]+counts[n])/2,max:counts.at(-1),
    single:counts.filter(n=>n===1).length,atLeastFive:counts.filter(n=>n>=5).length};
}
const histogram={};
for(const counts of Object.values(commands))for(const n of counts)histogram[n]=(histogram[n]||0)+1;
assert.equal(Object.values(histogram).reduce((a,b)=>a+b,0),actions);
console.log({histogram});
console.log({actors:looks.size,appearances:seen.size,commands:total,steps,actions,blocks,types,
  sheets:sheets.size,sourceRectangles:frames.size,repeatRectanglesInSameLook:dupes});
console.table(spread);
