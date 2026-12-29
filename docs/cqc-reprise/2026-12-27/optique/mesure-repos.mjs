// The reduced-motion command ledger is the identity list for this run.
// Reading by identifier makes capture order immaterial. A partial rerun
// can replace a measured orientation pair, never enlarge the roster.
import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync, gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const args=process.argv.slice(2);
const key=r=>r.uid+':'+r.id;
const target=args.find(a=>a.startsWith('--sortie='))?.slice(9);
const inputs=args.filter(a=>!a.startsWith('--'));
const patches=args.filter(a=>a.startsWith('--reprise=')).map(a=>a.slice(10));

async function read(path){
  const src=await readFile(path);
  const bytes=String(path).endsWith('.gz')?gunzipSync(src):src;
  return bytes.toString().trim().split('\n').map(line=>JSON.parse(line));
}
const roster=await read(new URL('Maree-commandes.jsonl.gz',import.meta.url));
const looks=new Set(roster.map(key));
assert.equal(looks.size,3441);
assert.equal(new Set(roster.map(r=>r.uid)).size,382);
if(!inputs.length)inputs.push(new URL('Maree-repos.jsonl.gz',import.meta.url));
const checked=new Map(),fixed=new Set();
function put(r,patch){
  const id=key(r);
  assert.ok(looks.has(id)&&checked.has(id)===patch&&!fixed.has(id),id);
  if(patch)fixed.add(id);
  checked.set(id,r);
}
function verify(r){
  const id=key(r);
  assert.deepEqual(r.issues,[],id);
  assert.deepEqual(r.sides.map(s=>s.face),[1,-1],id);
  for(const s of r.sides){
    const {unique,steps,codex,same,shift,changes,control,reduced,different,n}=s;
    assert.ok([unique,steps,codex,same,shift,changes,control,reduced,different,n].every(Number.isInteger),id);
    assert.ok(steps>0&&n===61&&same===3&&shift===0,id);
    assert.ok(control>0&&unique>=control&&unique>1&&unique<=21,id);
    assert.ok(codex>1&&codex<=9&&changes>=0&&changes<=21,id);
    assert.ok(reduced>0&&reduced<=3&&different>=0&&different<=3,id);
  }
}
for(const path of inputs)for(const r of await read(path))put(r,false);
assert.equal(checked.size,looks.size);
for(const path of patches)for(const r of await read(path))put(r,true);
const ordered=roster.map(r=>checked.get(key(r)));
for(const r of ordered)verify(r);
if(target)await writeFile(target,gzipSync(ordered.map(r=>JSON.stringify(r)).join('\n')+'\n',{level:9}));
const sides=ordered.flatMap(r=>r.sides);
const total=k=>sides.reduce((n,r)=>n+r[k],0);
const range=k=>{
  const a=sides.map(s=>s[k]).sort((a,b)=>a-b);
  return [a[0],(a[a.length/2-1]+a[a.length/2])*.5,a.at(-1)];
};
console.log({looks:ordered.length,sides:sides.length,photos:total('n'),replays:total('same'),
  control:total('control'),poses:total('unique'),improved:sides.filter(s=>s.unique>s.control).length,
  internal:range('unique'),codex:range('codex'),maxBottomShift:range('shift')[2]});
