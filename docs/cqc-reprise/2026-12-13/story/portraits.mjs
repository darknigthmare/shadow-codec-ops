// Run with Node from the repository. Serve only local game files.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
if(!process.env.CQC_PLAYWRIGHT_MODULE){
  process.env.CQC_PLAYWRIGHT_MODULE=createRequire(import.meta.url).resolve('playwright').replace(/index\.js$/,'index.mjs');
}
const {chromium,server}=await import('../../2026-12-12/scale/archive/local-browser.mjs');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  const page=await browser.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url())});
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  // An opaque background alone is not evidence that a portrait was drawn.
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype;
    const draw=proto.drawImage;
    proto.drawImage=function(...args){
      const value=draw.apply(this,args);
      if(this.canvas.closest?.('#roster'))this.canvas.dataset.painted='1';
      return value;
    };
  });
  await page.goto(base+'modules/roster-command-v053.html',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__CQC053Roster&&window.CQC_PASS41_HIDEO_CODEX);
  const state=await page.evaluate(()=>{
    const {audit,fighters}=window.__CQC053Roster;
    const linked=fighters.filter(f=>f.pass19Reference);
    const covered=new Set(audit.titles.flatMap(t=>t.roster));
    return {
      count:fighters.length,unique:new Set(fighters.map(f=>f.uid)).size,
      hidden:fighters.filter(f=>!covered.has(f.uid)).map(f=>f.uid),
      legacy:fighters.filter(f=>!f.pass19Reference&&!CQC_PASS17_CODEX_ART.status(f.uid).mapped).map(f=>f.uid),
      missing:linked.filter(f=>!CQC_COMBAT_SPRITES.has(f.uid)&&!CQC_PASS18_MACHINES.has(f.uid)).map(f=>f.uid),
      additions:linked.map(f=>f.uid),
      groups:[...new Set(linked.map(f=>CQC_MODE_ROSTER_LINKS.titleFor(f)))]
    };
  });
  assert.equal(state.unique,state.count);
  assert.ok(state.count>=381);
  assert.deepEqual(state.hidden,[]);
  assert.deepEqual(state.legacy,[]);
  assert.deepEqual(state.missing,[]);
  assert.ok(state.additions.length>=26);
  for(const uid of ['pass19__raptor_mgr','pass19__fenrir_mgr','pass40__raiden_r00'])assert.ok(state.additions.includes(uid),uid);
  const rendered=new Set();
  for(const id of state.groups){
    const cards=await page.evaluate(id=>{
      const roster=window.__CQC053Roster;
      roster.showTitle(id);
      const members=roster.audit.titles.find(t=>t.id===id).roster.filter(uid=>roster.fighters.some(f=>f.uid===uid));
      return members.map((uid,index)=>({uid,index})).filter(x=>roster.fighters.find(f=>f.uid===x.uid).pass19Reference);
    },id);
    await page.waitForFunction(cards=>cards.every(({index})=>document.querySelectorAll('#roster canvas')[index]?.dataset.painted==='1'),
      cards,{timeout:30000}).catch(async error=>{
        const missing=await page.evaluate(cards=>cards.filter(({index})=>!document.querySelectorAll('#roster canvas')[index]?.dataset.painted),cards);
        throw new Error('Portrait absent '+JSON.stringify(missing),{cause:error});
      });
    for(const {uid} of cards)rendered.add(uid);
  }
  assert.deepEqual(rendered,new Set(state.additions));
  await page.evaluate(()=>window.__CQC053Roster.showTitle('mgr'));
  const pair=['pass19__fenrir_mgr','pass40__raiden_r00'];
  for(const uid of pair){
    const index=await page.evaluate(uid=>window.__CQC053Roster.audit.titles.find(t=>t.id==='mgr').roster.indexOf(uid),uid);
    assert.ok(index>=0);
    await page.locator('#roster .fighter').nth(index).click();
  }
  assert.deepEqual(await page.evaluate(()=>window.__CQC053Roster.getPicks()),pair);
  await page.evaluate(()=>window.__CQC053Roster.showTitle('mg_msx'));
  assert.deepEqual(await page.evaluate(()=>window.__CQC053Roster.getPicks()),[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({fighters:state.count,painted:rendered.size,groups:state.groups,errors}));
} finally {
  await browser?.close();
  server.close();
}
