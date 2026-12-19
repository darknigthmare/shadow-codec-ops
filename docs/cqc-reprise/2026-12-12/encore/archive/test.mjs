/* CQC wardrobe. Default verification is offline. --browser replays UI on the
 * local server. --campbell additionally reads ONE public pinned JSON in RAM.
 * Four original PNGs are read from their local Git blobs without checkout. */
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import test from 'node:test';

const here=new URL('./',import.meta.url),repo=new URL('../../../../../',here);
const before='42508a6a69d9ac20fadd1c11e4bb70f45eb5caa0';
const css='public/cqc/src/cqc-pass17-costumes.css',focus='public/cqc/src/cqc-wardrobe-focus-20261212.js';
const field='../../field/archive/';
const get=name=>JSON.parse(readFileSync(new URL(name+'.json',here)));
const save=(name,data)=>writeFileSync(new URL(name+'.json',here),JSON.stringify(data,null,2)+'\n');
const digest=b=>createHash('sha256').update(b).digest('hex');
const revision=path=>digest(readFileSync(new URL(path,repo)));
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:2*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
const sizes=[[1366,720],[320,520],[390,844],[568,272],[844,342],[844,390]];
const actor='roster50__campbell_mg2',costume='retro-msx';
const urls='https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/';
const campbell=get(field+'sources').filter(([m,u,c])=>m==='versus'&&u===actor&&c===costume);
const routes=['unified-versus-v055.html','core-v032.html'];

async function menu(browser,base,path,previous){
  const page=await browser.newPage({viewport:{width:1366,height:720},hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(base))return r.abort();
    if(previous&&url.endsWith('cqc-pass17-costumes.css'))return r.fulfill({contentType:'text/css',body:git('show',before+':'+css)});
    if(previous&&url.endsWith('cqc-wardrobe-focus-20261212.js'))return r.fulfill({contentType:'text/javascript',body:''});
    return r.continue();
  });
  await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const start=await page.evaluate(()=>{
    const uid='core__snake_pw';
    if(window.__CQC055Versus)window.__CQC055Versus.select(uid,'core__johnny_mgs4');
    else{
      document.querySelector('[data-player=snake_pw]').click();
      const p2=document.getElementById('opponent');
      p2.value='johnny_mgs4';p2.dispatchEvent(new Event('change'));
    }
    const source=CQC_NATIVE_WARDROBE_UI.createSource();
    const options=source.availableFor(uid),active=options.at(-2);
    const select=document.querySelector('#mobile-costume-p1-pass17');
    select.value=active.id;select.dispatchEvent(new Event('change'));
    select.closest('.cqc-wardrobe-slot-pass19').querySelector('.cqc-wardrobe-button').click();
    return {uid,id:active.id,next:options.at(-1).id,count:options.length};
  });
  await page.waitForFunction(()=>document.querySelector('.cqc-wardrobe-status')?.textContent==='');
  const runs=[];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    runs.push(await page.evaluate(()=>{
      const dialog=document.querySelector('dialog.cqc-wardrobe-dialog');
      const selected=dialog.querySelector('[aria-selected=true]');
      function visible(e){
        const r=e.getBoundingClientRect();
        return r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5
          &&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      }
      const buttons=[...dialog.querySelectorAll('.cqc-wardrobe-action')];
      const preview=dialog.querySelector('canvas'),pixels=preview.getContext('2d').getImageData(0,0,preview.width,preview.height).data;
      return {width:innerWidth,height:innerHeight,selected:selected.dataset.costume,focused:document.activeElement.dataset.costume,
        selectedVisible:visible(selected),actionsVisible:buttons.every(visible),
        previewVisible:visible(preview)&&pixels.some((v,i)=>i%4===3&&v>32),
        minActionHeight:Math.min(...buttons.map(b=>b.getBoundingClientRect().height)),
        extraHeight:dialog.scrollHeight-dialog.clientHeight,extraWidth:dialog.scrollWidth-dialog.clientWidth};
    }));
  }
  await page.keyboard.press('ArrowDown');
  const next=await page.locator('.cqc-wardrobe-option[aria-selected=true]').getAttribute('data-costume');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.cqc-wardrobe-dialog',{state:'detached'});
  const equipped=await page.evaluate(()=>[CQC_COSTUMES_PASS17.chosen(0,'core__snake_pw'),CQC_COSTUMES_PASS17.chosen(1,'core__johnny_mgs4')]);
  await page.close();
  return {path,start,runs,next,equipped,errors};
}

async function remote(browser,base){
  const matches=new Map(readFileSync(new URL(field+'matches.csv',here),'utf8').trim().split('\n').slice(1).map(l=>{
    const [sha,,blob]=l.split(',');return [sha,blob];
  }));
  const blobs=new Map(),assets=[];
  let fetched=0;
  for(const [,,,link,sha256,size] of campbell){
    assert.match(link,/^[0-9a-f]{40}\/(?:raw|rootassets\/assets)\/[a-zA-Z0-9_./-]+\.(?:json|png)$/);
    const url=urls+link,metadata=link.endsWith('.json');
    if(metadata)assert.equal(++fetched,1);
    const bytes=metadata?execFileSync('curl',['-fsS','--max-time','20','--max-filesize',String(size),url],{maxBuffer:size+1}):git('cat-file','blob',matches.get(sha256));
    assert.equal(bytes.length,size);assert.equal(digest(bytes),sha256);
    const blob=createHash('sha1').update('blob '+size+'\0').update(bytes).digest('hex');
    if(metadata){
      assert.equal(blob,'c90e0234a7990a009d11b6a1e5faf3ff7c1fef33');
      const desc=JSON.parse(bytes);
      assert.equal(desc.uid,actor);assert.equal(desc.id,costume);
      assert.equal(desc.option.sprite.uid,actor);
      assert.equal(desc.option.assetReview.status,'verified');
    }else assert.equal(blob,matches.get(sha256));
    blobs.set(url,bytes);
    assets.push({source:metadata?'public GitHub':'local Git blob',url,sha256,size,blob});
  }
  const page=await browser.newPage();
  const requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url=r.request().url();
    if(!blobs.has(url))return url.startsWith(base)?r.continue():r.abort();
    requests.push(url);
    return r.fulfill({contentType:url.endsWith('.json')?'text/plain':'image/png',headers:{'access-control-allow-origin':'*'},body:blobs.get(url)});
  });
  await page.goto(base+'modules/'+routes[0],{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const proof=await page.evaluate(async({uid,id})=>{
    window.__CQC055Versus.select(uid,uid);
    const source=CQC_NATIVE_WARDROBE_UI.createSource();
    const commits=await Promise.all([0,1].map(slot=>source.select(slot,uid,id)));
    const sprite=CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite;
    const views=[1,-1].map((face,slot)=>{
      const canvas=document.createElement('canvas');
      canvas.width=384;canvas.height=480;
      const c=canvas.getContext('2d');
      const drawn=source.drawPreview(c,{uid,costume:id},{x:0,y:0,width:384,height:480,padding:20},face,{time:0,actionTime:0});
      const data=c.getImageData(0,0,384,480).data;
      let pixels=0;for(let i=3;i<data.length;i+=4)if(data[i]>24)pixels++;
      const actions=face===sprite?.facing?sprite.actions:sprite?.oppositeActions;
      return {face,slot,drawn,pixels,chosen:CQC_COSTUMES_PASS17.chosen(slot,uid),sourceSHA256:actions?.idle.frames[0].sha256};
    });
    return {commits,views,state:CQC_NATIVE_WARDROBE.state(uid,id)};
  },{uid:actor,id:costume});
  await page.close();
  assert.equal(new Set(requests).size,blobs.size);
  return {actor,costume,assets,errors,...proof};
}

if(process.argv.includes('--browser')||process.argv.includes('--campbell')){
  const {chromium,server}=await import('../../scale/archive/local-browser.mjs');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
      args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
    if(process.argv.includes('--campbell'))save('campbell',await remote(browser,base));
    if(process.argv.includes('--browser')){
      const ui={baseline:before,css:revision(css),focus:revision(focus),before:[],after:[]};
      for(const path of routes){
        ui.before.push(await menu(browser,base,path,true));
        ui.after.push(await menu(browser,base,path,false));
      }
      save('wardrobe',ui);
    }
  }finally{await browser?.close();server.close();}
}

test('Both clients retain the equipped item under the cursor and present all actions at six sizes',()=>{
  const report=get('wardrobe');
  assert.equal(report.css,revision(css));assert.equal(report.focus,revision(focus));
  assert.deepEqual(report.after.map(v=>v.path),routes);
  for(const [i,result] of report.after.entries()){
    const prior=report.before[i];
    assert.equal(result.start.count,25);assert.deepEqual(result.start,prior.start);
    assert.notEqual(prior.next,prior.start.next);
    assert.ok(prior.runs.filter(r=>!r.actionsVisible).length>=4);
    assert.equal(result.next,result.start.next);
    assert.deepEqual(result.equipped,[result.start.id,'original']);
    assert.deepEqual(result.errors,[]);
    assert.deepEqual(result.runs.map(r=>[r.width,r.height]),sizes);
    for(const r of result.runs){
      assert.equal(r.focused,r.selected);assert.equal(r.selected,result.start.id);
      assert.ok(r.selectedVisible&&r.actionsVisible&&r.previewVisible);
      assert.ok(r.minActionHeight>=44);
      assert.equal(r.extraHeight+r.extraWidth,0);
    }
  }
});
test('Campbell MG2 binds both directions using exactly the historical pin and four existing source pages',()=>{
  const s=get('campbell');
  assert.equal(s.actor,actor);assert.equal(s.costume,costume);
  assert.deepEqual(s.errors,[]);assert.ok(s.state.ready&&s.state.published);
  assert.equal(s.assets.length,5);assert.equal(s.assets.filter(x=>x.source==='public GitHub').length,1);
  assert.deepEqual(s.assets.map(a=>[a.url,a.sha256,a.size]),campbell.map(([,,,path,h,n])=>[urls+path,h,n]));
  assert.deepEqual(s.commits.map(d=>d.committed),[true,true]);
  assert.deepEqual(s.views.map(v=>v.face),[1,-1]);
  assert.equal(new Set(s.views.map(v=>v.sourceSHA256)).size,2);
  assert.ok(s.views.every(v=>v.drawn&&v.pixels>1000&&v.chosen===costume));
});
test('Headers, historical tree references, and a verified body remain distinct evidence',()=>{
  const index=get('paths'),headers=get('headers');
  assert.equal(index.metadata,166);
  assert.equal(index.recoveredPNGs,280);
  assert.equal(new Set(index.pinTable.map(r=>r.sha256)).size,index.metadata);
  assert.equal(new Set(headers.map(h=>h.path.split('/')[0])).size,headers.length);
  assert.ok(headers.every(h=>index.pinTable.some(r=>r.path===h.path&&r.size===h.expected)));
});

test('The 166 JSON bodies match both live registries and their immutable identities',()=>{
  const {pinTable}=get('paths'),meta=get('metadata'),sources=get(field+'sources');
  assert.equal(meta.verified,166);assert.equal(meta.providerStop,false);
  assert.equal(meta.verifiedBytes,pinTable.reduce((n,r)=>n+r.size,0));
  const results=new Map(meta.results.map(r=>[r.pin,r]));
  assert.equal(results.size,pinTable.length);assert.equal(meta.results.length,results.size);
  for(const p of pinTable){
    const r=results.get(p.sha256);
    assert.ok(r.ok&&r.integrity&&r.paths&&r.identity&&r.bounds&&r.both&&r.review);
    assert.equal(r.status,200);assert.equal(r.sha256,p.sha256);assert.equal(r.bytes,p.size);
    assert.equal(r.used,r.pages);assert.ok(r.frames>=2);
    if(p.gitBlob)assert.equal(p.gitBlob,r.blob);
    assert.deepEqual(p.modes,sources.filter(([,,,path,h,n])=>path===p.path&&h===p.sha256&&n===p.size)
      .map(row=>row.slice(0,3)).sort());
  }
});

test('Two playable slots and opposite native views per complete historical source group',()=>{
  const {pinTable}=get('paths'),report=get('previews'),sources=get(field+'sources');
  const csv=name=>readFileSync(new URL(name+'.csv',here),'utf8').trim().split('\n').slice(1).map(l=>l.split(','));
  const pngs=new Set(csv(field+'matches').map(row=>row[0]));
  const queue=new Map(csv('next').map(row=>[row[8],row]));
  assert.equal(queue.size,pinTable.length);
  const receipts=new Map(report.results.map(r=>[r.mode+':'+r.pin,r]));
  assert.deepEqual(report.errors,[]);assert.equal(receipts.size,report.results.length);
  const seen=new Set(),modes={core:0,versus:0};
  for(const p of pinTable){
    const [status,uid,id,clients,,,,bytes,sha,url]=queue.get(p.sha256);
    assert.equal(sha,p.sha256);assert.equal(+bytes,p.size);assert.equal(url,urls+p.path);
    assert.equal(clients,p.modes.map(t=>t[0]).join('+'));
    for(const [mode,u,c] of p.modes){
      assert.deepEqual([uid,id],[u,c]);
      const keys=sources.filter(([m,a,b,path])=>m===mode&&a===uid&&b===id&&path.endsWith('.png')).map(r=>r[4]);
      const run=receipts.get(mode+':'+p.sha256);
      if(!keys.every(key=>pngs.has(key))){
        assert.equal(status,'NEEDS_EXTERNAL_PNG');assert.equal(run,undefined);
        continue;
      }
      keys.forEach(v=>seen.add(v));modes[mode]++;
      assert.equal(status,'PREVIEW_CONFIRMED');
      assert.ok(run?.ok&&run.state.ready&&run.state.published&&run.requests>0);
      assert.deepEqual([run.uid,run.id],[uid,id]);
      assert.deepEqual(run.commits.map(d=>[d.slot,d.uid,d.id,d.committed]),[[0,uid,id,true],[1,uid,id,true]]);
      assert.deepEqual(run.views.map(v=>v.face),[1,-1]);
      assert.ok(run.views.every(v=>v.drawn&&v.chosen===id&&v.pixels>1000&&v.sourceSHA256));
      assert.equal(new Set(run.views.map(v=>[v.sourceSHA256,...v.rect].join(':'))).size,2);
    }
  }
  assert.deepEqual(modes,{core:22,versus:34});
  assert.equal(report.passed,modes.versus+modes.core);assert.equal(report.passed,receipts.size);
  assert.equal(report.distinctPNGs,seen.size);assert.equal(report.pins,new Set(report.results.map(r=>r.pin)).size);
});
