// Pipe the output into public/cqc/src/cqc-codex-cadrages.js after a complete
// --cadres --base pass of variantes.mjs. Only exceptions to the normal camera
// are included. A separate --complet run verifies every tick at 840 × 780.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const renders=new Map(),fighters=new Set(),out=[];
const args=process.argv.slice(2),cycles=args.find(a=>a.startsWith('--marches='))?.slice(10);
for(const file of args.filter(a=>!a.startsWith('--'))){
  for(const line of (await readFile(file,'utf8')).split('\n')){
    if(!line)continue;
    const {uid,id,commands,issues,extent}=JSON.parse(line);
    assert.deepEqual(issues,[]);
    assert.equal(new Set(commands).size,10);
    assert.equal(extent.length,4);assert(extent.every(Number.isFinite));
    const key=uid+':'+id;
    assert(!renders.has(key),key);
    fighters.add(uid);renders.set(key,extent);
  }
}
assert.equal(fighters.size,382);
assert.equal(renders.size,3441);
if(cycles){
  const steps=new Set();
  for(const {uid,costume,extent} of JSON.parse(await readFile(cycles,'utf8'))){
    const key=uid+':'+costume,original=renders.get(key);
    assert(original&&!steps.has(key),key);
    steps.add(key);
    assert(extent.length===4&&extent.every(Number.isFinite));
    renders.set(key,original.map((v,i)=>i<2?Math.min(v,extent[i]):Math.max(v,extent[i])));
  }
  assert.equal(steps.size,640);
}
const pad=24,rx=420-pad,ry=390-pad;
for(const key of [...renders.keys()].sort()){
  const [l,t,r,b]=renders.get(key);
  if(l>=-rx&&r<=rx&&t>=-ry&&b<=ry)continue;
  // Do not change scale if a slight shift is enough. An extended weapon
  // can displace the neutral axis by at most 1/8 of the viewport.
  const k=Math.floor(1000*Math.min(1,2*rx/(r-l),2*ry/(b-t),(rx+105)/Math.max(r,-l)))/1000;
  const x=Math.min(rx-r*k,Math.max(-rx-l*k,0)),y=Math.min(ry-b*k,Math.max(-ry-t*k,0));
  assert(k>0&&k<=1);
  assert(l*k+x>=-rx-1e-6&&r*k+x<=rx+1e-6&&t*k+y>=-ry-1e-6&&b*k+y<=ry+1e-6,key);
  out.push("  '"+key+"':["+[k,Math.round(x),Math.round(y)]+"]");
}
console.error(out.length+' / '+renders.size+' cameras');
console.log('/* Generated with optique/cadrages.mjs. Scale and offset from the centre of the Codex canvas. */\n'+
  'globalThis.CQC_CODEX_CADRAGES=Object.freeze({\n'+out.join(',\n')+'\n});');
