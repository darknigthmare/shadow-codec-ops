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
  // Each pair contributes 100 combinations. Exercise a long offset, both
  // orientations, simultaneous actions and one-tick poses on the real clock.
  const duels=await page.evaluate(()=>{
    const rows=window.CQC_PRISME_ACTIONS;
    return Array.from({length:10},(_,i)=>[rows[6*i+i%6],rows[60+6*i+(5-i%6)]].map(({uid,id})=>[uid,id]));
  });
  const total={pairs:0,ties:0,waiting:0,checks:0,short:0};
  for(const [which,pair] of duels.entries()){
    await page.evaluate(async pair=>{
      for(const [i,[uid,id]] of pair.entries()){
        if(!CQC_COSTUMES_PASS17.select(i,uid,id))throw Error('Tenue '+id);
      }
      const game=__CQC055Versus;
      if(!await game.start(pair[0][0],pair[1][0],0,'local'))throw Error('Duel');
    },pair);
    await page.keyboard.press('F1');
    await button.click();
    const align=box.locator('.pass17-playback button').first();
    const play=box.locator('.pass17-playback button').last();
    await align.click();
    const report=await box.evaluate(panel=>{
      const state=__CQC055Versus.getState(),frame=state.frame;
      const selectors=[...panel.querySelectorAll('select')],phases=panel.querySelectorAll('.pass17-track span');
      const input=panel.querySelector('input'),pictures=panel.querySelector('.pass17-pair');
      const buttons=panel.querySelectorAll('.pass17-jumps:not(.pass17-playback) button');
      const tracks=panel.querySelectorAll('.pass17-ticks');
      const set=(i,slot)=>{selectors[i].value=slot;selectors[i].dispatchEvent(new Event('change'));};
      const read=t=>{input.value=t;input.dispatchEvent(new Event('input'));};
      const result={pairs:0,ties:0,waiting:0,checks:0,short:0};
      for(const a of Object.keys(state.a.f.combat.moves)){
        set(0,a);
        for(const b of Object.keys(state.b.f.combat.moves)){
          set(1,b);
          const moves=[state.a.f.combat.moves[a],state.b.f.combat.moves[b]];
          const first=Math.max(...moves.map(m=>m.startup));
          const end=Math.max(...moves.map(m=>first+m.active+m.recovery-1));
          if(input.valueAsNumber!==first||Number(input.max)!==end)throw Error('Étendue');
          if(moves[0].startup===moves[1].startup)result.ties++;
          for(const [i,m] of moves.entries()){
            const offset=first-m.startup;
            if(m.active===1)result.short++;
            const spans=tracks[i].children;
            if(Math.abs(parseFloat(spans[0].style.marginLeft)-offset*100/end)>.001||
              Math.abs(parseFloat(spans[1].style.width)-m.active*100/end)>.001)throw Error('Piste '+i);
            for(const t of new Set([1,offset||1,offset+1,first-1,first,first+m.active-1,first+m.active,end])){
              read(t);
              const expected=t<=offset?'Attente':t<first?'Départ':t<first+m.active?'Action':
                t<first+m.active+m.recovery?'Retour':'Repos';
              if(phases[i].textContent!==expected)throw Error([a,b,i,t,expected,phases[i].textContent].join(' '));
              result.checks++;
              if(expected==='Attente')result.waiting++;
            }
            buttons[i].click();
            if(input.valueAsNumber!==first||phases[i].textContent!=='Action')throw Error('Accès à l’action');
          }
          if(pictures.hidden)throw Error('Dessin absent');
          result.pairs++;
        }
      }
      if(state.frame!==frame)throw Error('Le duel a avancé');
      set(0,'specialDown');set(1,'special');
      return result;
    });
    for(const k of Object.keys(total))total[k]+=report[k];
    if(which===0){
      assert.equal(await box.locator('canvas:visible').count(),2);
      const frozen=await page.evaluate(()=>__CQC055Versus.getState().frame);
      for(const width of [1280,768,390,320]){
        await page.setViewportSize({width,height:900});
        await page.locator('#pause43').evaluate(node=>{node.scrollTop=0;});
        assert.ok(await box.evaluate(e=>e.scrollWidth<=e.clientWidth&&e.getBoundingClientRect().right<=innerWidth));
        if(process.env.CQC_PRISME_QA)await page.screenshot({path:process.env.CQC_PRISME_QA+'/pause-'+width+'.jpg',quality:90});
      }
      await page.evaluate(()=>{
        window.ticks=[];
        const node=document.getElementById('pass17-duel-tick');
        new MutationObserver(()=>ticks.push(node.valueAsNumber)).observe(node,{attributes:true,attributeFilter:['aria-valuetext']});
      });
      await play.click();
      await page.waitForFunction(()=>document.querySelector('.pass17-playback button:last-child').textContent==='Revoir au ralenti');
      const ticks=await page.evaluate(()=>window.ticks);
      assert.deepEqual(ticks,Array.from({length:Number(await slider.getAttribute('max'))},(_,i)=>i+1));
      await play.click();await slider.press('Home');
      await page.waitForTimeout(180);
      assert.equal(await slider.inputValue(),'1');
      await play.click();await button.click();
      assert.equal(await play.textContent(),'Revoir au ralenti');
      await button.click();await align.click();
      assert.equal(await align.getAttribute('aria-pressed'),'false');
      assert.equal(await page.evaluate(()=>__CQC055Versus.getState().frame),frozen);
      await page.setViewportSize({width:1280,height:850});
    }
    await page.keyboard.press('Escape');
  }
  assert.equal(total.pairs,1000);
  assert.ok(total.ties>0&&total.waiting>0&&total.short>0);
  assert.deepEqual(errors,[]);
  console.log(total);
}finally{
  await browser?.close();
  server.close();
}
