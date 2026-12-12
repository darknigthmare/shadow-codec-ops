/* Read all pinned public metadata with at most three workers.
   No sprite downloads, fallback substitutions, token, or history rewrites. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync } from 'node:fs';
import { chromium,server } from '../../scale/archive/local-browser.mjs';

const root='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const file=path=>new URL(path,import.meta.url);
const {pinTable}=JSON.parse(readFileSync(file('paths.json')));
const sources=JSON.parse(readFileSync(file('../../field/archive/sources.json')));
const key=(mode,u,c)=>[mode,u,c].join(':');
const entries=new Map();
const modes=[['versus','unified-versus-v055.html?original=parallaxe'],['core','core-v032.html']];
const summary={commits:new Set(pinTable.map(p=>p.path.slice(0,40))).size,pinned:pinTable.length,results:[]};

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const [mode,path] of modes){
    const page=await browser.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const list=await page.evaluate(()=>{
      const index=CQC_NATIVE_WARDROBE_INDEX;
      return index.entries.filter(e=>e.metadata?.url?.startsWith('https://')).map(e=>{
        const src=e.assetBaseURL||index.assetBaseURL||location.origin;
        return {uid:e.uid,id:e.id,family:e.family,meta:e.metadata,
          assets:e.assets.map(a=>({...a,url:new URL(a.url||a.file,src).href}))};
      });
    });
    for(const entry of list)entries.set(key(mode,entry.uid,entry.id),entry);
    await page.close();
  }
}finally{await browser?.close();server.close();}

// First compare every address, size and digest to both live clients.
// This step fails closed before the first network request.
for(const p of pinTable){
  assert.match(p.path,/^[a-f0-9]{40}\/rootassets\/assets\/combat-costumes-pass4[0-6]\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/metadata-[a-zA-Z0-9_-]+\.json$/);
  for(const [m,u,c] of p.modes){
    const entry=entries.get(key(m,u,c));assert.ok(entry,key(m,u,c));
    assert.deepEqual(p.path.split('/').slice(-3,-1),[u,c]);
    assert.equal(entry.meta.url,root+p.path);assert.equal(entry.meta.sha256,p.sha256);assert.equal(entry.meta.bytes,p.size);
    const expected=sources.filter(([mode,uid,id,path])=>mode===m&&uid===u&&id===c&&path.endsWith('.png'));
    for(const [,,,path,sha,size] of expected){
      assert.ok(entry.assets.some(a=>a.url===root+path&&a.sha256===sha&&a.bytes===size),path);
    }
  }
}
console.log(pinTable.length+' immutable metadata routes confirmed.');
if(!process.argv.includes('--read'))process.exit(0);

function inspect(json,e,r){
  const o=json.option,s=o.sprite;
  if(json.schema!=='cqc.native-wardrobe-option/1'||json.uid!==e.uid||json.id!==e.id||
     o.id!==e.id||s.uid!==e.uid||o.family!==e.family||o.provenance.sourceUID!==e.uid)r.identity=false;
  if(o.assetReview?.status!=='verified')r.review=false;
  const assets=new Map(e.assets.map(a=>[a.file,a])),used=new Set();
  const views=[s.actions,s.oppositeActions];
  const idle=views.map(v=>v?.idle?.frames?.[0]);
  if(s.mirror===true||idle.some(v=>!v)||JSON.stringify(idle[0])===JSON.stringify(idle[1]))r.both=false;
  const frames=views.flatMap(v=>Object.values(v||{}).flatMap(a=>a.frames||[]));
  for(const f of frames){
    const a=assets.get(f.file);
    if(!a||a.sha256!==f.sha256){r.paths=false;continue;}
    used.add(f.file);
    const [x,y,w,h]=f.rect||[];
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=a.width&&y+h<=a.height))r.bounds=false;
  }
  r.pages=assets.size;r.used=used.size;r.frames=frames.length;
  if(!frames.length)r.paths=false;
}

let stop=false;
async function read(p){
  const r={pin:p.sha256,status:null,bytes:0};
  try{
    const child=spawn('curl',['--silent','--max-time','35','--max-filesize',String(p.size),
      '--compressed','--write-out','%{stderr}%{http_code}',root+p.path],{stdio:['ignore','pipe','pipe']});
    const result=new Promise((res,rej)=>{child.on('close',res);child.on('error',rej);});
    const h=createHash('sha256'),git=createHash('sha1').update('blob '+p.size+'\0'),chunks=[];
    let status='';
    child.stderr.on('data',data=>status+=data);
    for await(const buf of child.stdout){
      r.bytes+=buf.length;
      if(r.bytes>p.size){child.kill();break;}
      h.update(buf);git.update(buf);chunks.push(buf);
    }
    const code=await result;
    r.status=Number(status);
    if([403,429].includes(r.status))stop=true;
    if(code!==0||r.status!==200)throw Error('curl '+code+' HTTP '+r.status);
    r.sha256=h.digest('hex');r.blob=git.digest('hex');
    r.integrity=r.bytes===p.size&&r.sha256===p.sha256&&(!p.gitBlob||p.gitBlob===r.blob);
    if(!r.integrity)throw Error('pin mismatch');
    const data=JSON.parse(Buffer.concat(chunks));
    Object.assign(r,{identity:true,paths:true,bounds:true,both:true,review:true});
    for(const t of p.modes)inspect(data,entries.get(key(...t)),r);
    r.ok=r.identity&&r.paths&&r.bounds&&r.both&&r.review;
  }catch(err){
    r.ok=false;r.error=err.message.slice(0,80);
  }
  return r;
}
let next=0;
function save(){
  summary.results.sort((a,b)=>a.pin.localeCompare(b.pin,'en'));
  summary.verified=summary.results.filter(r=>r.ok).length;
  summary.verifiedBytes=summary.results.reduce((n,r)=>n+(r.ok?r.bytes:0),0);
  summary.providerStop=stop;
  writeFileSync(file('metadata.json'),JSON.stringify(summary,null,2)+'\n');
}
async function worker(){
  while(!stop&&next<pinTable.length){
    const p=pinTable[next++],r=await read(p);
    summary.results.push(r);
    if(summary.results.length%10===0){
      save();console.log(summary.results.length+' read, '+summary.verified+' passed');
    }
    if(!r.ok)console.log(p.modes[0],r.error||['identity','paths','bounds','both','review'].filter(k=>!r[k]));
  }
}
await Promise.all([worker(),worker(),worker()]);
save();console.log('Verified',summary.verified,'of',summary.pinned,'Stop',stop);
