// Standalone reader for the full, normal-speed Codex pass. No browser
// dependency. The reduced-motion ledger and raw cell ledger are independent.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';

const args=process.argv.slice(2);
const path=name=>new URL(name,import.meta.url);
const target=args.find(a=>a.startsWith('--sortie='))?.slice(9);
const inputs=args.filter(a=>!a.startsWith('--')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
const comparing=inputs.length>0;
const file='Impulsion-commandes.jsonl.gz';
const order='light heavy low throw special specialDown specialForward specialBack super utility'.split(' ');
const key=r=>r.uid+':'+r.id;
const read=async f=>{
  const buf=await readFile(f);
  return (String(f).endsWith('.gz')?gunzipSync(buf):buf).toString().trimEnd().split('\n').map(l=>JSON.parse(l));
};
const prior=new Map((await read(path('Maree-commandes.jsonl.gz'))).map(r=>[key(r),r]));
const list=new Map();
const empty=()=>({ticks:0,commands:0,views:0,exposures:0,seeks:0,longest:0,min:Infinity,short:0,edge:0});
const totals=empty(),byMove=Object.fromEntries(order.map(name=>[name,empty()]));
const reference=comparing&&!target?new Map((await read(path(file))).map(r=>[key(r),r])):null;
const delta={increases:0,equal:0,decreases:0,morePoses:0,longerHolds:0};
for(const src of comparing?inputs:[path(file)]){
  for(const row of await read(src)){
    const id=key(row),old=prior.get(id);
    assert.ok(old&&!list.has(id),id);
    assert.deepEqual(row.issues,[],id);
    assert.deepEqual(row.commands,order,id);
    assert.deepEqual(Object.keys(row.sweep),order,id);
    for(const move of order){
      const slot=row.sweep[move];
      assert.equal(slot.length,2);
      for(const [side,r] of slot.entries()){
        const label=id+'/'+move+'/'+side;
        const {ticks,views,exposures,edge,min,max,longest,phases,repeated}=r;
        assert.equal(ticks,old.sweep[move][side].ticks,label);
        assert.equal(phases.length,3,label);
        assert.ok([ticks,views,exposures,edge,min,max,longest,...phases,repeated].every(Number.isInteger),label);
        assert.ok(min>10&&max>=min&&max<=84*78&&edge===0,label);
        assert.ok(views>=8&&views<=exposures&&exposures<=ticks,label);
        assert.ok(longest>=1&&longest<=6&&longest*exposures>=ticks,label);
        assert.ok(phases.every(n=>n>=0&&n<=views)&&phases.reduce((a,b)=>a+b)>=views,label);
        assert.ok(repeated>0&&repeated<=ticks,label);
        for(const sum of [totals,byMove[move]]){
          sum.views+=views;sum.ticks+=ticks;sum.edge+=edge;
          sum.commands++;sum.exposures+=exposures;sum.seeks+=repeated;
          sum.longest=Math.max(sum.longest,longest);
          sum.min=Math.min(sum.min,views);
          if(views<12)sum.short++;
        }
        if(reference){
          const ref=reference.get(id).sweep[move][side];
          delta[views===ref.views?'equal':views>ref.views?'increases':'decreases']++;
          delta.morePoses+=views-ref.views;
          delta.longerHolds+=Number(longest>ref.longest);
        }
      }
    }
    list.set(id,row);
  }
}
assert.equal(prior.size,3441);
assert.equal(list.size,prior.size);
assert.equal(new Set([...list.values()].map(r=>r.uid)).size,382);
assert.equal(totals.commands,68820);
assert.equal(totals.ticks,3470742);
assert.equal(totals.seeks,336532);
if(!comparing)assert.equal(totals.views,976926);
if(target){
  assert.ok(comparing);
  const items=[...list.values()].map(r=>JSON.stringify(r));
  await writeFile(target,gzipSync(items.join('\n')+'\n',{level:9}),{flag:'wx'});
}
console.log(JSON.stringify({totals,byMove,delta:reference?delta:undefined},null,2));
