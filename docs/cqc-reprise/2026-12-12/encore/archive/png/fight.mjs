/* Test two supplied options, one on each slot, in a real local match.
   The browser uses only local files and byte-checked responses. */
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium,server } from '../../../scale/archive/local-browser.mjs';

const file=p=>new URL(p,import.meta.url);
const json=p=>JSON.parse(readFileSync(file(p+'.json')));
const root='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const checked=json('checks');
const views=[['core__venom','cyborg'],['core__snake','mgs3-camo-swamp']];
const sources=json('../../../field/archive/sources').filter(([m,u,c])=>m==='versus'&&views.some(([uid,id])=>uid===u&&id===c));
const matches=new Map(readFileSync(file('../../../field/archive/matches.csv'),'utf8').trim().split('\n').slice(1).map(l=>{
  const [sha,,blob]=l.split(',');return [sha,blob];
}));
const raw=new Map(),assets=new Map();
if(!process.argv.includes('--sample')){
  const data=readFileSync(0);
  let p=0;
  while(p<data.length){
    const end=data.indexOf(10,p);
    assert.ok(end>=p);
    const [sha,n]=data.toString('ascii',p,end).split(' ');
    p=end+1;raw.set(sha,data.subarray(p,p+Number(n)));p+=Number(n);
  }
}
for(const [,,,link,sha,n] of sources){
  assert.match(link,/^[0-9a-f]{40}\/(?:raw|rootassets\/assets)\/[a-zA-Z0-9_./-]+\.(?:json|png)$/);
  if(assets.has(root+link))continue;
  const meta=link.endsWith('.json');
  const body=meta||(!matches.has(sha)&&process.argv.includes('--sample'))?
    execFileSync('curl',['-fsS','--max-time','30','--max-filesize',String(n),root+link],{maxBuffer:n+1}):
    matches.has(sha)?execFileSync('git',['cat-file','blob',matches.get(sha)],{
      cwd:file('../../../../../../'),env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:n+1}):raw.get(sha);
  assert.equal(body.length,n);assert.equal(createHash('sha256').update(body).digest('hex'),sha);
  assets.set(root+link,body);
}

const sessions={},dimensions=new Map();
const results={sessions};
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const [mode,path] of [['versus','unified-versus-v055.html?original=parallaxe'],['core','core-v032.html']]){
    const page=await browser.newPage();
    const requested=new Set(),errors=[];
    const row=sessions[mode]={errors};
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>{
      const url=r.request().url();
      if(!assets.has(url))return url.startsWith(base)?r.continue():r.abort();
      requested.add(url);
      return r.fulfill({contentType:url.endsWith('.json')?'text/plain':'image/png',
        headers:{'access-control-allow-origin':'*'},body:assets.get(url)});
    });
    await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const index=await page.evaluate(()=>CQC_NATIVE_WARDROBE_INDEX.entries.flatMap(e=>e.assets.map(a=>[a.url,a.sha256,a.width,a.height])));
    for(const [url,h,w,t] of index){
      if(!url?.startsWith(root))continue;
      const r=checked.results.find(r=>r.path===url.slice(root.length));
      if(!r?.ok)continue;
      assert.deepEqual([h,w,t],[r.pin,r.width,r.height]);
      dimensions.set(h,[w,t]);
    }
    row.chosen=await page.evaluate(async views=>{
      const [a,b]=views.map(t=>t[0]);
      if(window.__CQC055Versus)window.__CQC055Versus.select(a,b);
      else{
        document.querySelector('[data-player="'+a.slice(6)+'"]').click();
        const p2=document.getElementById('opponent');
        p2.value=b.slice(6);p2.dispatchEvent(new Event('change'));
      }
      const ui=CQC_NATIVE_WARDROBE_UI.createSource();
      return Promise.all(views.map(([u,c],slot)=>ui.select(slot,u,c)));
    },views);
    row.requests=Array.from(requested).map(x=>x.slice(root.length));
    await page.evaluate(views=>{
      const ui=window.__CQC055Versus;
      if(ui)void ui.startExternal({p1:views[0][0],p2:views[1][0],costumes:views.map(t=>t[1]),stage:ui.stages[0].id,mode:'local'});
      else CQC.start();
    },views);
    try{
      await page.waitForFunction(()=>window.__CQC055Versus?__CQC055Versus.getState()?.phase==='fight':
        !!window.CQC?.playing&&window.CQC?.match?.phase==='fight',{},{timeout:13000});
    }catch{row.timeout=true;}
    row.match=await page.evaluate(async views=>{
      const ui=window.__CQC055Versus;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const published=views.map(([uid,id])=>{
        const state=CQC_NATIVE_WARDROBE.state(uid,id);
        const sprite=CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite;
        return state.ready&&state.published&&sprite?.uid===uid&&CQC_COMBAT_SPRITES.getEntry(uid,{costume:id})===sprite;
      });
      if(ui){
        const s=ui.getState();
        return {published,phase:s?.phase,stage:s?.stage?.id,players:s?[s.a,s.b].map(p=>[p.f.uid,p.f.costume,p.face]):[]};
      }
      const s=CQC.match;
      return {published,phase:s?.phase,playing:CQC.playing,stage:s?.options?.stage,
        players:s?.fighters?.map(p=>['core__'+p.id,p.costume,p.facing]),costumes:s?.options?.costumes};
    },views);
    console.log(mode,row.match);
    await page.close();
  }
}finally{
  results.dimensionsChecked=dimensions.size;
  writeFileSync(file('fight.json'),JSON.stringify(results,null,2)+'\n');
  await browser?.close();server.close();
}

assert.equal(checked.passed,dimensions.size);
for(const s of Object.values(sessions)){
  assert.equal(s.match.phase,'fight');
  assert.deepEqual(s.errors,[]);
  assert.deepEqual(s.match.published,[true,true]);
  assert.deepEqual(s.match.players,views.map(([uid,id],slot)=>[uid,id,slot?-1:1]));
  assert.equal(s.requests.length,assets.size);
}
