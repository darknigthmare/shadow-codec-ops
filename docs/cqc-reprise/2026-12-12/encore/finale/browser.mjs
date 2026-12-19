import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const root=path.resolve(process.env.CQC_TEST_DIST==='1'?'dist':'public');
const dest=process.argv.includes('--write')?import.meta.dirname:await fs.mkdtemp(path.join(os.tmpdir(),'vb-finals-'));
const data=JSON.parse(await fs.readFile(path.join(root,'cqc/data/veilbreak-content.json')));
const origin='http://localhost',base=origin+'/cqc/originals/veilbreak/';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined});
const report={browser:browser.version(),errors:[],scenes:[],layouts:[],checks:[]};
const viewport={width:1366,height:768};
async function open(){
 const page=await browser.newPage({viewport,hasTouch:true});
 page.setDefaultTimeout(14000);
 page.on('pageerror',err=>report.errors.push(err.message));
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
  try{await r.fulfill({path:file});}catch(e){report.errors.push([u.pathname,e.code]);await r.abort();}
 });
 return page;
}
const shot=(page,name)=>process.argv.includes('--write')?page.screenshot({path:path.join(dest,name+'.jpg'),quality:88}):undefined;
try {
 const p=await open();
 await p.clock.install();
 await p.goto(base);
 const reel=p.locator('dialog.final-scene[open]');
 for(const [i,f] of data.fighters.entries()){
  await p.click('[data-pick="'+f.id+'"]');
  await p.click('#heroDetails');
  assert.equal(await p.locator('[data-plate]').count(),3);
  const target=p.locator('.victory-settings button');
  for(const [k,item] of f.neutralisations.entries()){
   const machine=!!((i+k)%2);
   if(await target.getAttribute('aria-pressed')!==String(machine))await target.click();
   await p.click('[data-plate="'+k+'"]');
   await p.waitForSelector('.final-scene[open][data-beat="start"]');
   assert.equal(await reel.locator('h2').textContent(),item.name);
   assert.equal(await reel.evaluate(d=>d.classList.contains('hardware')),machine);
   const img=await reel.locator('.final-art').evaluate(async el=>{
    await el.decode();
    return {path:new URL(el.currentSrc).pathname,width:el.naturalWidth,height:el.naturalHeight};
   });
   assert.equal(img.path,'/cqc/'+item.imageAsset);
   report.scenes.push({id:item.id,machine,...img});
   if(i===0&&k===0){
    await p.waitForSelector('[data-beat=contact]');
    await shot(p,'latch');
    await p.waitForSelector('[data-beat=release]');
    await shot(p,'verdict');
    await reel.waitFor({state:'hidden',timeout:4000});
   }else if(i===0&&k===1){
    await p.waitForSelector('[data-beat=release]');
    // Keep the 1.05 s verdict leg still while the browser changes orientation.
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+150)));
    for(const [width,height] of [[1366,768],[844,390],[568,272],[390,844],[320,520]]){
     await p.setViewportSize({width,height});
     const info=await reel.evaluate(dialog=>{
      const rect=sel=>dialog.querySelector(sel).getBoundingClientRect();
      const skip=rect('.final-next'),target=rect('.final-report'),heading=rect('h2');
      return {overflow:dialog.scrollWidth-dialog.clientWidth,overlap:skip.left<target.right&&target.bottom>skip.top,
       cover:heading.bottom>target.top,inside:[skip,target,heading].every(b=>b.left>=0&&b.top>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5)};
     });
     report.layouts.push({width,height,...info});
     assert.ok(!info.overlap&&!info.cover&&info.inside&&info.overflow<=1,JSON.stringify(report.layouts.at(-1)));
     if(width===390)await shot(p,'portrait');
    }
    // Keep the remaining verdict time frozen through the last resize. On a
    // busy renderer an early resume can let the cut-in close on its own and
    // send Escape to the dossier underneath instead.
    await p.setViewportSize(viewport);
    assert.ok(await reel.isVisible());
    await p.keyboard.press('Escape');
    assert.ok(await reel.isHidden());
    await p.clock.resume();
   }else if(i===0&&k===2){
    await p.emulateMedia({reducedMotion:'reduce'});
    await reel.locator('button').tap();
    await p.click('[data-plate="2"]');
    await p.waitForSelector('.final-scene.still[open][data-beat="start"]');
    await reel.locator('button').click();
    await p.emulateMedia({reducedMotion:'no-preference'});
   }else await reel.locator('button').click();
   await reel.waitFor({state:'hidden'});
   assert.ok(await p.locator('#dossierDialog').isVisible());
  }
  await p.keyboard.press('Escape');
 }
 assert.equal(report.scenes.length,30);
 assert.equal(new Set(report.scenes.map(s=>s.path)).size,30);
 assert.match(await p.locator('#campaignCount').innerText(),/^0 \/ 40/);
 report.checks.push('Dossiers, images distinctes, fermeture, annulation et mouvement réduit sans progression');
 await p.close();
 const battle=await open();
 // Use real keyboard events against an idle J2. Only the timestamps of the game loop are accelerated.
 await battle.addInitScript(()=>{
  if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
  const raf=window.requestAnimationFrame.bind(window);
  let t=0;
  const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code}));
  window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
   const s=window.VeilbreakBattle?.snapshot();
   if(!s?.config||s.paused)return fn(now);
   const dx=s.actors[1].x-s.actors[0].x;
   key(dx>40?'keydown':'keyup','KeyD');key(dx< -40?'keydown':'keyup','KeyA');
   if(Math.abs(dx)<110){key('keydown','KeyJ');key('keyup','KeyJ');}
   t=Math.max(t,now)+134;return fn(t);
  });
 });
 await battle.goto(base);
 await battle.click('#heroDetails');
 await battle.selectOption('.victory-settings select',data.fighters[0].neutralisations[2].id);
 await battle.keyboard.press('Escape');
 await battle.click('#versusMode');await battle.selectOption('#controlSelect','local');await battle.click('#launchFree');
 const embedded=battle.frameLocator('#battleFrame');
 await embedded.locator('.final-scene[open][data-beat=start]').waitFor({timeout:110000});
 const snap=await embedded.locator('canvas#arena').evaluate(()=>window.VeilbreakBattle.snapshot());
 assert.equal(snap.winner,0);assert.ok(snap.finished);
 assert.equal(snap.finale.id,data.fighters[0].neutralisations[2].id);
 await embedded.locator('.final-next').click();
 await battle.locator('#resultDialog[open]').waitFor();
 await battle.click('#reviewFinale');
 await battle.waitForSelector('.final-scene[open][data-beat=start]');
 assert.equal(await battle.locator('dialog.final-scene h2').textContent(),data.fighters[0].neutralisations[2].name);
 await battle.keyboard.press('Escape');
 assert.ok(await battle.locator('#resultDialog').isVisible());
 await battle.click('#resultBack');
 assert.match(await battle.locator('#campaignCount').innerText(),/^0 \/ 40/);
 report.local={winner:snap.winner,frame:snap.frame,finale:snap.finale.id};
 report.checks.push('Victoire locale après le dernier round, choix de J1, rapport et relecture');
 assert.deepEqual(report.errors,[]);
 console.log('Victory scenes',report.scenes.length,report.local);
}finally{
 await fs.writeFile(path.join(dest,'browser.json'),JSON.stringify(report,null,2)+'\n');
 await browser.close();
}
