import assert from 'node:assert/strict';
import { chromium, server } from './local-browser.mjs';

const uids = ['core__end','core__volgin'];
const result = {scope:'Versus', pairs:uids, rounds:[], pageErrors:[]};
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for (const [width,pair] of [[1440,uids],[390,[...uids].reverse()]]) {
    const page = await browser.newPage({viewport:{width,height:width===1440?1000:844}});
    page.setDefaultTimeout(12500);
    page.on('pageerror',err=>result.pageErrors.push(err.message));
    await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
    await page.evaluate(ids=>__CQC055Versus.select(...ids),pair);
    const round={width,selections:[]};
    for (const [slot,uid] of pair.entries()) {
      const first=await page.evaluate(({uid,slot})=>CQC_COSTUMES_PASS17.chosen(slot,uid),{uid,slot});
      assert.equal(first,'original');
      await page.locator('button.cqc-wardrobe-button:visible').nth(slot).click();
      const dlg=page.locator('dialog.cqc-wardrobe-dialog[open]');
      await dlg.locator('[data-costume="zombie"]').click();
      await dlg.getByRole('button',{name:'Équiper',exact:true}).click();
      await dlg.waitFor({state:'detached'});
      await page.waitForFunction(({uid,slot})=>CQC_COSTUMES_PASS17.chosen(slot,uid)==='zombie'&&CQC_COMBAT_SPRITES.status(uid,{costume:'zombie'}).ready,{uid,slot});
      const selection=await page.evaluate(({uid,slot})=>{
        const entry=CQC_COMBAT_SPRITES.getEntry(uid,{uid,costume:'zombie'});
        const actions=slot===0?entry.actions:entry.oppositeActions;
        const frame=actions.idle.frames[0];
        return {uid,slot,chosen:CQC_COSTUMES_PASS17.chosen(slot,uid),native:CQC_NATIVE_WARDROBE.availableFor(uid).map(a=>a.id),
          options:CQC_COSTUMES_PASS17.optionsFor(uid).map(a=>a.id),reviewer:entry.review.reviewer,status:entry.review.status,
          mirror:entry.mirror,facing:entry.facing,actions:Object.keys(actions),file:frame.file,sha256:frame.sha256,rect:frame.rect,pivot:frame.pivot};
      },{uid,slot});
      assert.equal(selection.reviewer,'Root P48');
      assert.equal(selection.status,'approved');
      assert.equal(selection.mirror,false);
      assert.equal(selection.facing,1);
      assert.ok(selection.file.includes(slot===0?'-right-':'-left-'));
      assert.ok(selection.native.includes('retro-msx') && selection.native.includes('tuxedo'));
      round.selections.push(selection);
    }
    await page.locator('#matchSettingsButtonPass17').click();
    await page.locator('#mode').selectOption('local');
    await page.locator('#matchSettingsPass17').getByRole('button',{name:'APPLIQUER',exact:true}).click();
    await page.locator('#launch').click();
    await page.locator('#stageConfirmPass17').click();
    await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight'||__CQC055Versus.getLoadingState()?.status==='failed');
    round.combat=await page.evaluate(()=>{
      const ui=__CQC055Versus,s=ui.getState();
      if(!s) throw Error(document.querySelector('#matchLoadingTextPass10').textContent);
      ui.pause(true);ui.draw();
      return {phase:s.phase,stage:s.stage.id,players:[s.a,s.b].map(p=>({uid:p.f.uid,costume:p.f.costume,face:p.face,
        originalProfile:JSON.stringify(p.f.combat)===JSON.stringify(ui.fighters.find(f=>f.uid===p.f.uid).combat),
        owned:CQC_PASS48_NATIVE_ORIGINS.owns(p),ready:CQC_COMBAT_SPRITES.status(p.f.uid,{costume:p.f.costume}).ready})),
        allowed:CQC_PASS48_VS_DELAYED_BURSTS.status().allowlist};
    });
    for(const [slot,p] of round.combat.players.entries()) {
      assert.deepEqual(p,{uid:pair[slot],costume:'zombie',face:slot?-1:1,originalProfile:true,owned:true,ready:true});
    }
    result.rounds.push(round);
    await page.close();
  }
  assert.deepEqual(result.pageErrors,[]);
  result.status='PASS';
  console.log(JSON.stringify(result,null,2));
} catch(err) {console.error(result.pageErrors);throw err;}
finally { await browser?.close();server.close(); }
