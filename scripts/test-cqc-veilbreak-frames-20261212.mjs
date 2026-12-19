/** All 40 opponents via the real CQC portal. Static files only. No injected combat state. */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
const source = process.env.CQC_TEST_DIST === '1' ? 'dist' : 'public';
const root = path.resolve(import.meta.dirname,'..',source,'cqc');
const dest = process.env.CQC_BROWSER_EVIDENCE
  ? path.resolve(process.env.CQC_BROWSER_EVIDENCE)
  : await mkdtemp(path.join(tmpdir(),'vb-frames-'));
await mkdir(dest,{recursive:true});
const data = JSON.parse(await readFile(path.join(root,'data','veilbreak-content.json')));
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined});
const matches=[], errors=[], report={source,browser:browser.version(),matches,errors};
const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
const origin='http://localhost';
page.on('pageerror',err=>errors.push(err.message));
page.setDefaultTimeout(Math.max(18000, Math.min(120000, Number(process.env.CQC_BROWSER_TIMEOUT_MS) || 0)));
await page.route('**/*',async route=>{
  const url = new URL(route.request().url());
  if(url.origin!==origin || !url.pathname.startsWith('/cqc/'))return route.abort();
  const file=path.resolve(root,decodeURIComponent(url.pathname.slice(5)),url.pathname.endsWith('/')?'index.html':'');
  if(!file.startsWith(root+path.sep))return route.abort();
  try{await route.fulfill({path:file});}
  catch(err){errors.push([url.pathname,err.code]);await route.abort();}
});
const portal=page.frameLocator('#moduleFrame'), arena=portal.frameLocator('#battleFrame');
const snap=async()=>arena.locator('#arena').evaluate(async canvas=>{
  const snapshot=()=>window.VeilbreakBattle?.snapshot();
  for(let n=0;n<150 && !(snapshot()?.frame>=9);n++)await new Promise(r=>requestAnimationFrame(r));
  const transform=canvas.getContext('2d').getTransform();
  if(!transform.isIdentity)throw Error('Camera transform was not restored');
  return snapshot();
});
const shot=name=>page.screenshot({path:path.join(dest,name+'.jpg'),quality:92});
try{
  await page.goto(origin+'/cqc/?module=veilbreak',{waitUntil:'domcontentloaded'});
  for(const kind of ['boss','enemy']){
    const mobile=kind==='enemy';
    await page.setViewportSize(mobile?{width:844,height:390}:{width:1366,height:768});
    for(const [i,stage] of data.stages.entries()){
      const id=String(i+1).padStart(2,'0')+'-'+kind;
      const lead=data.fighters[(i+(mobile?2:0))%10], foe=stage[kind+'_id'];
      const outfit=lead.costumes[(i<10)!==mobile?1:2];
      await portal.locator('#fighterSelect').selectOption(lead.id);
      await portal.locator('#leadOutfit').selectOption(outfit.id);
      if(!i){
        await page.reload({waitUntil:'domcontentloaded'});
        await portal.locator('#leadOutfit option').first().waitFor({state:'attached'});
        assert.equal(await portal.locator('#leadOutfit').inputValue(),outfit.id);
      }
      await portal.locator('#trainingMode').click();
      await portal.locator('#opponentSelect').selectOption(foe);
      await portal.locator('#stageSelect').selectOption(stage.id);
      assert.equal(await portal.locator('#matchLeadOutfit').inputValue(),outfit.id);
      assert.ok(await portal.locator('#matchRivalLabel').isHidden());
      await portal.locator('#setupDialog').evaluate(async setup=>{
        const imgs=[...setup.querySelectorAll('.match-preview img')];
        for(let i=0;i<100;i++){
          if(imgs.every(img=>img.naturalWidth && img.currentSrc===img.dataset.requested))return;
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        throw Error('A stale illustration remained visible');
      });
      if(i===14&&!mobile)await shot('preparation');
      await portal.locator('#launchFree').click();
      await portal.locator('#battleLoading').waitFor({state:'hidden'});
      const initial=await snap(), [hero,boss]=initial.actors;
      assert.ok(initial.frame>=9 && !initial.paused);
      assert.deepEqual(initial.errors,[]);
      assert.equal(initial.config.stageId,stage.id);
      assert.deepEqual([hero.id,boss.id],[lead.id,foe]);
      assert.equal(hero.sprite,outfit.sprite);
      const enemy = data[kind==='boss'?'bosses':'enemies'].find(a=>a.id===foe);
      assert.equal(boss.rig,enemy.visual.kind==='machine',foe);
      const portrait=await arena.locator('#hud1 .hud-portrait').evaluate(async img=>{
        await img.decode();
        return new URL(img.currentSrc).pathname;
      });
      assert.equal(portrait,'/cqc/'+enemy.portrait,foe);
      assert.equal(boss.pieces,data.production.reconciliationKinetics.articulated[foe]??0,foe);
      assert.equal(hero.rig,false);
      assert.deepEqual(initial.planes,stage.layerOrder||[]);
      const {zoom,width}=initial.camera;
      assert.ok(Math.abs(boss.bounds.h/hero.bounds.h-boss.meters/1.78)<1e-6);
      for(const actor of [hero,boss]){
        const b=actor.bounds;
        assert.ok(b.x>=0 && b.x+b.w<=width);
        assert.ok((b.y-568)*zoom+568>=105);
        assert.ok(b.y+b.h<=568.1);
      }
      await shot(id);
      if(!mobile && foe==='vb_boss_drydock_goliath'){
        await page.setViewportSize({width:844,height:390});
        await arena.locator('[data-input=right]').waitFor({state:'visible'});
        const compact=await snap();
        assert.deepEqual(compact.camera,initial.camera);
        assert.equal(compact.actors[0].sprite,hero.sprite);
        await shot('goliath-mobile');
        await page.setViewportSize({width:1366,height:768});
      }
      // Advance the player while the dummy is idle. Input must neither zoom the
      // stage nor displace the boss. The node suite additionally tests contact.
      const move=arena.locator('[data-input=right]');
      if(await move.isVisible())await move.tap();
      else{await page.keyboard.down('KeyD');await page.waitForTimeout(100);await page.keyboard.up('KeyD');}
      await arena.locator('#pauseButton').click();
      const paused=await snap();
      assert.equal(paused.paused,true);
      assert.equal(paused.actors[1].x,boss.x);
      assert.deepEqual(initial.camera,paused.camera);
      await page.waitForTimeout(70);
      assert.equal((await snap()).frame,paused.frame);
      await arena.locator('#resumeButton').click();
      await arena.locator('#exitButton').click();
      await portal.locator('#battleOverlay').waitFor({state:'hidden'});
      matches.push({id,stage:stage.id,lead:lead.id,outfit:outfit.id,foe,portrait,meters:boss.meters,rig:boss.rig,pieces:boss.pieces,
        zoom,heroPx:hero.bounds.h*zoom,opponentPx:boss.bounds.h*zoom,planes:initial.planes.length,
        pausedFrame:paused.frame});
      console.log(id,stage.id,initial.planes.length);
    }
  }
  assert.equal(new Set(matches.map(m=>m.outfit)).size,20);
  assert.equal(new Set(matches.map(m=>m.foe)).size,40);
  await page.setViewportSize({width:1280,height:840});
  const [lead,reserve,rival]=data.fighters;
  await portal.locator('#fighterSelect').selectOption(lead.id);
  await portal.locator('#duoToggle').check();
  await portal.locator('#reserveSelect').selectOption(reserve.id);
  await portal.locator('#reserveOutfit').selectOption(reserve.costumes[2].id);
  await portal.locator('#versusMode').click();
  await portal.locator('#opponentSelect').selectOption(rival.id);
  await portal.locator('#matchLeadOutfit').selectOption(lead.costumes[2].id);
  await portal.locator('#matchRivalOutfit').selectOption(rival.costumes[1].id);
  await portal.locator('#controlSelect').selectOption('local');
  await shot('duo');
  report.layouts=[];
  for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[844,390]]){
    await page.setViewportSize({width,height});
    const layout=await portal.locator('#setupDialog').evaluate(async el=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const cta=el.querySelector('#launchFree').getBoundingClientRect();
      return {width:innerWidth,height:innerHeight,actionBottom:Math.ceil(cta.bottom),
        overflow:el.scrollWidth-el.clientWidth,verticalScroll:el.scrollHeight-el.clientHeight};
    });
    report.layouts.push(layout);
    assert.ok(layout.overflow<=1&&layout.actionBottom<=layout.height,JSON.stringify(layout));
    await shot('duo-'+width);
  }
  await page.setViewportSize({width:1280,height:840});
  await portal.locator('#launchFree').click();
  await portal.locator('#battleLoading').waitFor({state:'hidden'});
  const duel=await snap();
  assert.equal(duel.config.mode,'local');
  assert.equal(duel.actors.length,4);
  for(const [fighter,side,slot] of [[lead,0,2],[reserve,0,2],[rival,1,1]]){
    assert.equal(duel.actors.find(a=>a.id===fighter.id&&a.side===side).sprite,fighter.costumes[slot].sprite);
  }
  assert.deepEqual(errors,[]);
  report.duo=duel.actors.map(x=>[x.side,x.id,x.sprite]);
  report.status='passed';
} catch(err){
  await shot('failure');throw err;
} finally{
  await writeFile(path.join(dest,'frames.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
