// Consolidate the complete two-facing browser checks. Each record describes
// one appearance. A frame count never stands in for a count of drawings.
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
const target=args.find(a=>a.startsWith('--sortie='))?.slice(9);
const paths=args.filter(a=>!a.startsWith('--')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
if(!paths.length)paths.push(new URL('Maree-commandes.jsonl.gz',import.meta.url));
const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
const rows=new Map(),lengths=new Map(),roster=new Set();
const empty=()=>({outfits:0,commands:0,orientations:0,ticks:0,leastViews:Infinity,leastMass:Infinity});
const original=empty(),alternate=empty();
for(const path of paths){
  const src=await readFile(path);
  const text=String(path).endsWith('.gz')?gunzipSync(src).toString():src.toString();
  for(const line of text.trim().split('\n')){
    const r=JSON.parse(line),key=r.uid+':'+r.id;
    assert.ok(r.uid&&r.id&&!rows.has(key),key);
    assert.deepEqual(r.issues,[],key);
    assert.deepEqual(r.commands,slots,key);
    assert.deepEqual(Object.keys(r.sweep),slots,key);
    const total=r.id==='original'?original:alternate;
    if(total===original)roster.add(r.uid);
    rows.set(key,line);
    total.outfits++;
    for(const slot of slots){
      const command=r.uid+':'+slot,sides=r.sweep[slot],label=key+'/'+slot;
      assert.equal(sides.length,2,label);
      if(!lengths.has(command))lengths.set(command,sides[0].ticks);
      total.commands++;
      for(const {ticks,views,edge,min,max} of sides){
        assert.ok([ticks,views,edge,min,max].every(Number.isInteger),label);
        assert.equal(ticks,lengths.get(command),label);
        assert.ok(views>=3&&views<=ticks&&edge===0&&min>10&&max>=min&&max<=84*78,label);
        total.orientations++;total.ticks+=ticks;
        total.leastViews=Math.min(total.leastViews,views);
        total.leastMass=Math.min(total.leastMass,min);
      }
    }
  }
}
assert.equal(roster.size,382);assert.equal(lengths.size,3820);
assert.equal(original.commands,3820);assert.equal(alternate.commands,30590);
assert.equal(rows.size,3441);
for(const key of rows.keys())assert.ok(roster.has(key.split(':')[0]),key);
if(target)await writeFile(target,gzipSync([...rows.values()].join('\n')+'\n',{level:9}));
console.log({original,alternate,totalTicks:original.ticks+alternate.ticks});
