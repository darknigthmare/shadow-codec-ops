/* Playwright replays the historical immutable URLs with SHA-256 verified
   bytes. --read fetches only metadata, all PNG responses come from local Git.
   No browser requests to any external host. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { chromium, server } from '../../scale/archive/local-browser.mjs';

const root='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const file=path=>new URL(path,import.meta.url);
const json=path=>JSON.parse(readFileSync(file(path+'.json')));
const sources=json('../../field/archive/sources');
const matches=new Map(readFileSync(file('../../field/archive/matches.csv'),'utf8').trim().split('\n').slice(1).map(l=>{
  const [sha,size,blob]=l.split(',');return [sha,{size:Number(size),blob}];
}));
const {pinTable}=json('paths'),meta=json('metadata');
const pins=pinTable.filter(p=>{
  if(!meta.results.some(r=>r.pin===p.sha256&&r.ok))return false;
  const pngs=sources.filter(([mode,u,c,path])=>p.modes.some(([m,uid,id])=>m===mode&&u===uid&&c===id)&&path.endsWith('.png'));
  return pngs.length&&pngs.every(([,,,,sha,size])=>matches.get(sha)?.size===size);
});
assert.equal(pins.length,40);
const modes={versus:'unified-versus-v055.html?original=parallaxe',core:'core-v032.html'};
const report={pins:pins.length,results:[],errors:[]};
const known=new Set();
function save(){
  report.passed=report.results.filter(r=>r.ok).length;
  report.distinctPNGs=known.size;
  writeFileSync(file('previews.json'),JSON.stringify(report,null,2)+'\n');
}
if(!process.argv.includes('--read'))throw Error('Use --read to read the pinned public metadata.');
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const sessions={};
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const [mode,path] of Object.entries(modes)){
    const page=await browser.newPage(),requested=new Set(),assets=new Map();
    sessions[mode]={page,requested,assets};
    page.on('pageerror',err=>report.errors.push([mode,err.message]));
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!assets.has(url))return url.startsWith(base)?r.continue():r.abort();
      requested.add(url);
      return r.fulfill({contentType:url.endsWith('.json')?'text/plain':'image/png',
        headers:{'access-control-allow-origin':'*'},body:assets.get(url)});
    });
    await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  }
  for(const p of pins){
    assert.match(p.path,/^[a-f0-9]{40}\/rootassets\/assets\/combat-costumes-pass4[0-6]\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/metadata-[a-zA-Z0-9_-]+\.json$/);
    const bytes=execFileSync('curl',['-fsS','--compressed','--max-time','30','--max-filesize',String(p.size),root+p.path],{maxBuffer:p.size+1});
    assert.equal(bytes.length,p.size);assert.equal(createHash('sha256').update(bytes).digest('hex'),p.sha256);
    const blobCache=new Map();
    for(const [mode,uid,id] of p.modes){
      const {page,requested,assets}=sessions[mode];
      assets.clear();requested.clear();
      assets.set(root+p.path,bytes);
      for(const [m,u,c,path,sha,size] of sources){
        if(m!==mode||u!==uid||c!==id||!path.endsWith('.png'))continue;
        assert.match(path,/^[0-9a-f]{40}\/raw\/[0-9a-f]{64}\.png$/);
        const {blob}=matches.get(sha);
        assert.match(blob,/^[0-9a-f]{40}$/);
        if(!blobCache.has(blob)){
          const data=execFileSync('git',['cat-file','blob',blob],{cwd:file('../../../../../'),maxBuffer:size+1,
            env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
          assert.equal(data.length,size);assert.equal(createHash('sha256').update(data).digest('hex'),sha);
          blobCache.set(blob,data);known.add(sha);
        }
        assets.set(root+path,blobCache.get(blob));
      }
      const proof=await page.evaluate(async({uid,id})=>{
        if(window.__CQC055Versus)window.__CQC055Versus.select(uid,uid);
        else{
          const key=uid.slice(6),p2=document.getElementById('opponent');
          document.querySelector('[data-player="'+key+'"]').click();
          p2.value=key;p2.dispatchEvent(new Event('change'));
        }
        const ui=CQC_NATIVE_WARDROBE_UI.createSource();
        const commits=await Promise.all([0,1].map(slot=>ui.select(slot,uid,id)));
        const sprite=CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite;
        const views=[1,-1].map((face,slot)=>{
          const canvas=document.createElement('canvas');
          canvas.width=384;canvas.height=480;
          const c=canvas.getContext('2d');
          const drawn=ui.drawPreview(c,{uid,costume:id},{x:0,y:0,width:384,height:480,padding:20},face,{time:0,actionTime:0});
          const data=c.getImageData(0,0,384,480).data;
          let pixels=0;for(let i=3;i<data.length;i+=4)if(data[i]>24)pixels++;
          const actions=face===sprite?.facing?sprite.actions:sprite?.oppositeActions;
          const frame=actions?.idle.frames[0];
          return {face,slot,drawn,pixels,chosen:CQC_COSTUMES_PASS17.chosen(slot,uid),
            sourceSHA256:frame?.sha256,rect:frame?.rect};
        });
        return {commits,views,state:CQC_NATIVE_WARDROBE.state(uid,id)};
      },{uid,id});
      const ok=proof.state.ready&&proof.state.published&&requested.has(root+p.path)
        &&proof.commits.every(r=>r.committed&&r.uid===uid&&r.id===id)
        &&proof.views.every(v=>v.drawn&&v.chosen===id&&v.pixels>1000&&v.sourceSHA256)
        &&new Set(proof.views.map(v=>[v.sourceSHA256,...v.rect].join(':'))).size===2;
      report.results.push({mode,uid,id,pin:p.sha256,ok,requests:requested.size,sources:assets.size,...proof});
      if(!ok)console.log(mode,uid,id,proof.state,proof.commits,proof.views.map(v=>v.pixels));
      if(report.results.length%5===0){
        save();console.log(report.results.length+' tested, '+report.passed+' confirmed');
      }
    }
  }
}finally{save();await browser?.close();server.close();}
assert.deepEqual(report.errors,[]);
assert.equal(report.results.length,56);
assert.equal(report.passed,56);
console.log(report.pins+' metadata, '+report.distinctPNGs+' distinct PNG, '+report.passed+' confirmed.');
