// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/chroniques.mjs [--baseline]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const baseline=process.argv.includes('--baseline'),delay=13500,uid='archive__xof_hospital_1984';
const archive='7cb8debff7ba0b1db0579f4241ca83f01f1b2cd3';
const engine='**/modules/unified-versus-v055.html?embed=story55';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const url=base+'/modules/chronicles-v056.html?uid='+uid;
const errors=[];
let browser;
async function tab(){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(110000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  // Observe actual child commands. No transport replies or duel state are synthesized.
  await page.addInitScript(()=>{
    if(parent===window)return;
    window.startTokens=[];
    addEventListener('message',e=>{
      if(e.source===parent&&e.data?.type==='cqc55.start')startTokens.push(e.data.token);
    });
  });
  return page;
}
async function openChapter(page){
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC56);
  await page.click('#beginBtn');
  await page.click('#nextBtn');
  const active=await checkpoint(page);
  assert.equal(active.phase,'pre');assert.equal(active.uid,uid);
  return active;
}
const checkpoint=page=>page.evaluate(()=>CQC56.snapshot().profile.active);
const metrics=page=>page.evaluate(()=>{
  const {diagnostics:d,screen,pending}=CQC56.snapshot();
  const w=document.querySelector('#engine').contentWindow,v=w?.__CQC055Versus;
  const actor=v?.getState()?.a?.f;
  return {screen,started:!!pending?.started,starts:d.starts,timeouts:d.timeouts,
    commands:w?.startTokens?.length||0,duels:v?.diagnostics().starts||0,
    running:!!v?.diagnostics().running,actor:actor?.uid,source:actor&&w.CQC_COMBAT_SPRITES.getEntry(actor.uid,actor)?.actions.idle.frames[0].file};
});
async function start(page){
  // Repeating the menu command cannot launch another instance.
  await page.evaluate(()=>{CQC56.advance();CQC56.advance();});
}
async function oneDuel(page){
  await page.waitForFunction(()=>CQC56.snapshot().pending?.started||document.querySelector('#modal').open);
  assert.ok(await page.evaluate(()=>CQC56.snapshot().pending?.started),await page.locator('#modalContent').textContent());
  const m=await metrics(page);
  assert.equal(await page.evaluate(()=>document.querySelector('#engine').inert),false);
  assert.equal(m.screen,'fight');assert.equal(m.actor,uid);assert.equal(m.running,true);
  assert.equal(m.source,'assets/combat-sprites-xof-1984/right.png');
  assert.equal(m.duels,1);
  assert.equal((await checkpoint(page)).phase,'fight');
  return m;
}
async function slowStart(){
  const page=await tab();
  if(baseline){
    // Optional local A/B comparison, using only the supplied previous revision.
    for(const ext of ['js','css']){
      const file='chronicles-v056.'+ext;
      const body=execFileSync('git',['--no-lazy-fetch','show',archive+':public/cqc/src/'+file]);
      await page.route('**/src/'+file,route=>route.fulfill({body,contentType:ext==='js'?'text/javascript':'text/css'}));
    }
  }
  await page.route(engine,async route=>{await wait(delay);await route.continue().catch(()=>{});});
  const before=await openChapter(page);
  const time=Date.now();
  await start(page);
  if(baseline){
    await page.waitForSelector('#modal[open]');
    const result=await metrics(page);
    assert.equal(result.timeouts,1);assert.equal(result.starts,0);
    assert.deepEqual(await checkpoint(page),before);
    console.log({baseline:archive,delay,elapsed:Date.now()-time,...result});
  }else{
    await page.waitForFunction(()=>document.querySelector('#wait small').textContent.includes('continue'));
    assert.deepEqual(await checkpoint(page),before);
    const result=await oneDuel(page);
    assert.equal(result.timeouts,0);assert.equal(result.starts,1);assert.equal(result.commands,1);
    console.log({delay,elapsed:Date.now()-time,...result});
    await page.click('#pauseBtn');
    await page.waitForFunction(()=>document.querySelector('#engine').contentWindow.__CQC055Versus.diagnostics().paused);
    await page.click('#modalActions button:first-child');
    await page.waitForFunction(()=>!document.querySelector('#engine').contentWindow.__CQC055Versus.diagnostics().paused&&!document.querySelector('#modal').open);
    await page.click('#quitBtn');
    await page.click('#modalActions button:last-child');
    assert.deepEqual(await checkpoint(page),before);
  }
  await page.close();
}
function gate(){
  let open;
  const released=new Promise(resolve=>{open=resolve;});
  return {open,released};
}
async function cancellations(){
  const page=await tab(),html=gate(),image=gate(),requested=gate();
  let downloads=0;
  await page.route(engine,async route=>{
    downloads++;await html.released;await route.continue();
  });
  await page.route('**/assets/combat-sprites-xof-1984/right.png',async route=>{
    if(route.request().frame()!==page.mainFrame()){
      requested.open();await image.released;
    }
    await route.continue();
  });
  const before=await openChapter(page);
  await start(page);
  for(const [width,height] of [[320,568],[844,390],[1280,800]]){
    await page.setViewportSize({width,height});
    const fits=await page.evaluate(()=>['#wait b','#wait small','#quitBtn'].every(selector=>{
      const element=document.querySelector(selector),r=element.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
        element.scrollWidth<=element.clientWidth+1;
    }));
    assert.ok(fits,'Waiting controls clipped at '+width);
  }
  await page.keyboard.press('Escape');
  assert.equal((await metrics(page)).screen,'scene');
  assert.deepEqual(await checkpoint(page),before);
  html.open();
  await page.waitForFunction(()=>CQC56.snapshot().ready);
  let result=await metrics(page);
  assert.equal(result.commands,0);assert.equal(result.running,false);
  await start(page);
  await page.waitForFunction(()=>CQC56.snapshot().pending?.loading);
  await Promise.race([requested.released,wait(15000,undefined,{ref:false}).then(()=>{throw Error('No pending sprite request');})]);
  assert.equal(await page.evaluate(()=>document.querySelector('#engine').inert),true);
  await page.click('#quitBtn');
  assert.equal((await metrics(page)).screen,'scene');
  image.open();
  await page.waitForFunction(()=>{
    const w=document.querySelector('#engine').contentWindow;
    return !w.__CQC055Versus.diagnostics().token&&w.CQC_COMBAT_SPRITES.status(w.CQC_XOF_1984.uid).ready;
  });
  result=await metrics(page);
  assert.equal(result.duels,0);assert.equal(result.commands,1);
  assert.deepEqual(await checkpoint(page),before);
  await start(page);
  await page.evaluate(()=>{
    for(let i=0;i<3;i++)document.querySelector('#engine').contentWindow.postMessage({type:'cqc55.ping'},location.origin);
  });
  result=await oneDuel(page);
  assert.equal(downloads,1);
  assert.equal(result.commands,2);
  assert.equal(result.starts,2);
  assert.equal(result.timeouts,0);
  assert.equal(await page.evaluate(()=>new Set(document.querySelector('#engine').contentWindow.startTokens).size),2);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#resumeBtn');
  assert.deepEqual(await checkpoint(page),before);
  console.log({cancellations:2,downloads,resumed:before.index+1,...result});
  await page.close();
}
async function unavailable(){
  const page=await tab(),hold=gate();
  await page.route(engine,async route=>{await hold.released;await route.abort().catch(()=>{});},{times:1});
  const before=await openChapter(page);
  const time=Date.now();
  await start(page);
  await page.waitForSelector('#modal[open]');
  const failed=await metrics(page);
  assert.equal(failed.timeouts,1);assert.equal(failed.starts,0);
  assert.ok(Date.now()-time>=59900);
  assert.deepEqual(await checkpoint(page),before);
  hold.open();
  await page.click('#modalActions button');
  await page.click('#nextBtn');
  const result=await oneDuel(page);
  assert.equal(result.commands,1);assert.equal(result.timeouts,1);
  console.log({afterTimeout:true,...result});
  await page.close();
}
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']});
  if(baseline)await slowStart();
  else await Promise.all([unavailable(),(async()=>{await slowStart();await cancellations();})()]);
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close();}
