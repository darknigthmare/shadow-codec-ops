import { chromium, server } from './local-browser.mjs';
import assert from 'node:assert/strict';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
let browser;
const events = [], errors = [];
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for (const pair of [['core__end','core__volgin'],['core__volgin','core__end']]) {
    const page = await browser.newPage();
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.CQC_PASS48_NATIVE_BATCH_INDEX && window.__CQC055Versus);
    await page.evaluate(pair=>{
      const game=__CQC055Versus;
      void game.startExternal({p1:pair[0],p2:pair[1],costumes:['zombie','zombie'],stage:game.stages[0].id,mode:'training'});
    },pair);
    await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight'||__CQC055Versus.getLoadingState()?.status==='failed');
    assert.equal(await page.evaluate(()=>__CQC055Versus.getState()?.phase),'fight');
    await page.evaluate(()=>__CQC055Versus.pause(true));
    for (const slot of [0,1]) for(const action of ['light','heavy','low','throw','special','specialForward','specialDown','specialBack','super','utility']){
      const entry=await page.evaluate(({slot,action})=>{
        const game=__CQC055Versus;
        game.resetDojo();
        const state=game.getState();
        const player=slot?state.b:state.a;
        if(player.f.costume!=='zombie')throw Error('Missing costume');
        const visual=CQC_PASS48_NATIVE_VISUAL_ACTIONS;
        const origins=CQC_PASS48_NATIVE_ORIGINS;
        const telegraph=CQC_PASS48_NATIVE_TELEGRAPH;
        const before=[visual.diagnostics().selections,origins.diagnostics().sourceRequests,telegraph.diagnostics().previews];
        game.engine.start(state,player,action);
        if(!player.attack)throw Error('Missing action '+action+' for '+player.f.uid);
        const slotName=player.attack.name;
        game.pause(false);
        let ticks=0;
        do { game.advance(1000/60);game.draw();ticks++; }while(player.attack&&ticks<150);
        game.pause(true);
        return {uid:player.f.uid,slot,requested:action,actual:slotName,ticks,
          visualSelections:visual.diagnostics().selections-before[0],
          nativeSourceRequests:origins.diagnostics().sourceRequests-before[1],
          previews:telegraph.diagnostics().previews-before[2]};
      },{slot,action});
      assert.equal(entry.uid,pair[slot]);
      assert.equal(entry.actual,action);
      assert.ok(entry.visualSelections > 0);
      assert.ok(entry.ticks>0&&entry.ticks<150);
      events.push(entry);
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({scope:'Versus training',events,errors},null,2));
} catch (err) {console.error(errors,events.at(-1));throw err;}
finally { await browser?.close();server.close(); }
