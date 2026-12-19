import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  await page.evaluate(async()=>{
    const [a,b]=__CQC055Versus.fighters;
    if(!await __CQC055Versus.start(a.uid,b.uid,0,'local'))throw Error('Match');
  });
  await page.keyboard.press('Escape');
  // Exercise the real pause menu for every profile. Freeze simulation and
  // substitute just the two profile references, without requesting textures.
  const result=await page.evaluate(()=>{
    const game=__CQC055Versus,state=game.getState(),{fighters}=game;
    const before=[state.a.f,state.b.f],frame=state.frame;
    const toggle=()=>document.getElementById('techFight45').click();
    let moves=0,short=0,ticks=0;
    try{
      for(let index=0;index<fighters.length;index+=2){
        state.a.f=fighters[index];state.b.f=fighters[index+1]||before[1];
        toggle();
        for(const [side,p] of [state.a,state.b].entries()){
          if(index+side>=fighters.length)continue;
          for(const [slot,move] of Object.entries(p.f.combat.moves)){
            const wrapper=document.getElementById('move-'+side+'-'+slot);
            if(!wrapper?.hidden)throw Error('Ouverture '+p.f.uid+' '+slot);
            wrapper.previousElementSibling.click();
            const slider=wrapper.querySelector('input');
            const total=move.startup+move.active+move.recovery-1;
            if(slider?.valueAsNumber!==move.startup||Number(slider.max)!==total)throw Error('Durée '+p.f.uid);
            if(move.active===1)short++;
            for(const t of new Set([1,move.startup-1,move.startup,move.startup+move.active-1,move.startup+move.active,total])){
              slider.value=t;slider.dispatchEvent(new Event('input'));
              const phase=t<move.startup?0:t<move.startup+move.active?1:2;
              const figures=wrapper.querySelectorAll('figure');
              if(figures.length!==3||!figures[phase].classList.contains('is-current')||
                    figures[phase].querySelector('button').getAttribute('aria-current')!=='true'||
                  !slider.getAttribute('aria-valuetext').includes('image '+t+' sur '+total))throw Error('Lecture '+p.f.uid);
              ticks++;
            }
            wrapper.querySelector('figure:nth-child(2) button').click();
            if(slider.valueAsNumber!==move.startup)throw Error('Contact '+p.f.uid);
            moves++;
          }
        }
        toggle();
      }
    }finally{state.a.f=before[0];state.b.f=before[1];}
    if(state.frame!==frame)throw Error('Pause interrompue');
    return {profiles:fighters.length,moves,short,ticks};
  });
  console.log(result);
  assert.equal(result.profiles,382);assert.equal(result.moves,3820);
  await page.keyboard.press('F1');
  const buttons=page.locator('.pass17-rhythm-button');
  await buttons.first().click();
  const ctrl=page.locator('.pass17-clock input').first();
  await ctrl.focus();
  const active=Number(await ctrl.inputValue());
  await page.keyboard.press('ArrowLeft');
  assert.equal(Number(await ctrl.inputValue()),active-1);
  await page.keyboard.press('ArrowRight');
  assert.equal(Number(await ctrl.inputValue()),active);
  await page.keyboard.press('End');
  assert.equal(await ctrl.inputValue(),await ctrl.getAttribute('max'));
  await page.keyboard.press('Home');
  assert.equal(await ctrl.inputValue(),'1');
  const jumps=page.locator('.pass17-rhythm:not([hidden]) .pass17-phase');
  await jumps.nth(1).focus();await page.keyboard.press('Enter');
  assert.equal(Number(await ctrl.inputValue()),active);
  await page.keyboard.press('Tab');await page.keyboard.press('Space');
  assert.ok(Number(await ctrl.inputValue())>active);
  await page.keyboard.press('Tab');
  assert.ok(await ctrl.evaluate(el=>document.activeElement===el));
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
