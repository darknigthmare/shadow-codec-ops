import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const button=page.locator('#comparePass17'),box=page.locator('#duelPass17'),slider=box.locator('input');
  const onde=[['core__snake_gb','cyborg'],['core__fear','oc-furry-archive']];
  const flux=[['completion__dwarf_gekko_mgs4','oc-tuxedo-archive'],['core__bloody_brad','oc-retro-archive']];
  for(const pair of [null,onde,flux]){
    await page.evaluate(async pair=>{
      const game=__CQC055Versus,[a,b]=game.fighters;
      if(pair)for(const [i,[uid,id]] of pair.entries()){
        if(!CQC_COSTUMES_PASS17.select(i,uid,id))throw Error('Costume '+uid);
      }
      if(!await game.start(pair?.[0][0]||a.uid,pair?.[1][0]||b.uid,0,'local'))throw Error('Match');
      const {a:p,b:q}=game.getState();
      if(pair&&[p,q].some((actor,i)=>actor.f.costume!==pair[i][1]))throw Error('Tenue');
    },pair);
    await page.keyboard.press('F1');
    assert.equal(await box.isVisible(),false);
    await page.locator('.pass17-pause-side article button').first().click();
    const independent=page.locator('.pass17-clock input').first();
    await independent.press('End');
    const before=await independent.inputValue();
    await button.focus();await page.keyboard.press('Enter');
    assert.ok(await box.isVisible());
    const report=await box.evaluate(panel=>{
      const state=__CQC055Versus.getState(),frame=state.frame;
      const selectors=[...panel.querySelectorAll('select')];
      const [a,b]=[state.a.f.combat.moves,state.b.f.combat.moves];
      const input=panel.querySelector('input'),result=panel.querySelector('strong');
      const phases=[...panel.querySelectorAll('.pass17-track span')];
      const set=(i,key)=>{selectors[i].value=key;selectors[i].dispatchEvent(new Event('change'));};
      const end=m=>m.startup+m.active+m.recovery-1;
      let pairs=0,rests=0,ties=0,checks=0;
      for(const [i,moves] of [a,b].entries()){
        if(selectors[i].options.length!==Object.keys(moves).length)throw Error('Liste');
      }
      for(const [slotA,x] of Object.entries(a)){
        set(0,slotA);
        for(const [slotB,y] of Object.entries(b)){
          set(1,slotB);
          if(selectors[0].value!==slotA||selectors[1].value!==slotB)throw Error('Sélections');
          if(+input.max!==Math.max(end(x),end(y)))throw Error('Longueur');
          const diff=y.startup-x.startup;
          if(!diff)ties++;
          if(!diff?result.textContent!=='Activation simultanée':
            !result.textContent.startsWith((diff>0?'J1':'J2')+' s’active '+Math.abs(diff)+' image'))throw Error('Écart');
          for(const tick of new Set([1,x.startup,y.startup,x.startup+x.active,y.startup+y.active,end(x),end(y),+input.max])){
            input.value=tick;input.dispatchEvent(new Event('input'));
            for(const [i,m] of [x,y].entries()){
              const phase=tick<m.startup?'Départ':tick<m.startup+m.active?'Action':tick<=end(m)?'Retour':'Repos';
              if(phase==='Repos')rests++;
              if(phases[i].textContent!==phase)throw Error('Lecture '+tick);
              checks++;
            }
          }
          for(const [i,jump] of [...panel.querySelectorAll('.pass17-jumps:not(.pass17-playback) button')].entries()){
            jump.click();
            if(input.valueAsNumber!==[x,y][i].startup)throw Error('Activation');
          }
          pairs++;
        }
      }
      set(0,'special');set(1,'specialForward');
      if(state.frame!==frame)throw Error('Simulation');
      return {pairs,rests,ties,checks};
    });
    console.log(pair===flux?'Flux':pair?'Onde':'Standard',report);
    assert.equal(report.pairs,100);assert.ok(report.rests);
    await slider.press('Home');await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'2');
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.equal(await slider.inputValue(),'2');
    await slider.press('End');
    assert.equal(await slider.inputValue(),await slider.getAttribute('max'));
    await button.tap();
    assert.equal(await independent.inputValue(),before);
    await button.tap();
    if(pair){
      await box.locator('.pass17-jumps:not(.pass17-playback) button').last().tap();
      for(const width of (pair===flux?[1280,390]:[1280])){
        await page.setViewportSize({width,height:850});
        if(width===390)await page.emulateMedia({reducedMotion:'reduce'});
        await page.locator('#pause43').evaluate(node=>{node.scrollTop=0;});
        assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth));
        if(process.env.CQC_FLUX_QA)await page.screenshot({path:process.env.CQC_FLUX_QA+(pair===flux?'/compare-flux-':'/compare-onde-')+width+'.jpg',quality:91});
      }
      assert.equal(await box.locator('canvas:visible').count(),2);
    }
    await slider.press('F2');
    assert.ok(await button.isHidden());
    assert.equal(await page.locator('#finishFight46').getAttribute('aria-pressed'),'true');
    await page.keyboard.press('F1');
    assert.ok(await button.isVisible());assert.ok(await box.isHidden());
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#pause43').isHidden());
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
