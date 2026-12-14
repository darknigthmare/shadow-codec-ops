// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/techniques/academy.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/combat-academy-v053.html?screen=mastery',{waitUntil:'domcontentloaded',timeout:90000});
  const loaded=()=>page.waitForFunction(()=>window.__CQC053Academy?.currentProfile('core__meryl_mgs1')?.signature,null,{timeout:90000});
  await loaded();
  const result=await page.evaluate(()=>{
    const api=window.__CQC053Academy,v=document.getElementById('fightFrame').contentWindow.__CQC055Versus;
    const roster=new Map(v.fighters.map(f=>[f.uid,f.combat])), ids=new Set(),fail=[];
    let certifications=0;
    for(const orig of Object.values(api.data.mastery)){
      const combat=roster.get(orig.uid),live=api.currentProfile(orig.uid);
      if(!live || live.trials.length!==8){fail.push(orig.uid); continue}
      for(const [index,t] of live.trials.entries()){
        ids.add(t.id);
        const move=combat.moves[t.slot],sig=combat.signature,cert=orig.trials[index].goal.event==='confirmCancel' && sig;
        const command=map=>cert?map[sig.from]+' → '+map[sig.to]:map[t.slot];
        if(t.id!==orig.trials[index].id || !move || t.startup!==move.startup || t.active!==move.active ||
           t.recovery!==move.recovery || t.commandP1!==command(v.commands(0)) || t.commandP2!==command(v.commands(1)))fail.push(t.id);
        if(cert){
          certifications++;
          if(!t.name.includes(sig.name) || t.goal.event!=='signature' || t.goal.uid!==orig.uid ||
             t.goal.from!==sig.from || t.goal.to!==sig.to)fail.push(t.id);
        }else if(t.name!==move.name)fail.push(t.id);
      }
    }
    if(!v.setBinding(0,'light','KeyV') || !v.setBinding(1,'light','KeyB'))throw Error('Bindings');
    api.show('mastery');
    return {trials:ids.size,certifications,fail:fail.slice(0,10),original:api.data.mastery.core__meryl_mgs1.trials[0].name};
  });
  assert.deepEqual(result.fail,[]);
  assert.equal(result.trials,3048);
  assert.equal(result.certifications,290);
  assert.match(result.original,/Jab/);
  const search=q=>page.fill('#masterSearch',q);
  const text=s=>page.textContent(s);
  const show=mode=>page.evaluate(mode=>window.__CQC053Academy.show(mode),mode);
  const trial='[data-trial="core__meryl_mgs1::trial8"]';
  await search('Intervalle de Galuade');
  assert.match(await text('#masterDetail'),/Fil entre ancrages/);
  assert.doesNotMatch(await text('#masterDetail'),/Arme de Viper/);
  await search('Poing de la recrue');
  assert.match(await text('#masterDetail'),/Premier feu/);
  assert.doesNotMatch(await text('#masterDetail'),/Jab/);
  assert.equal(await text(trial+' code'),'V → K');
  await show('matchup');
  await page.selectOption('#matchP2','core__meryl_mgs1');
  assert.equal(await text('#matchAnalysis .analysis:last-child .signature code'),'B → G');
  await show('mastery');
  await search('Premier feu');
  await page.click(trial);
  const battle=page.frames().find(frame=>frame.url().includes('unified-versus'));
  await battle.waitForFunction(()=>window.__CQC055Versus.getState()?.a.f.uid==='core__meryl_mgs1',null,{timeout:45000});
  assert.match(await text('#goalName'),/Premier feu/);
  await battle.evaluate(()=>{
    const id='core__meryl_mgs1::trial8',event={type:'signature',actor:0,uid:'core__meryl_mgs1',from:'light',to:'heavy'};
    parent.postMessage({type:'cqc-versus-telemetry',session:'bad',events:[event]},location.origin);
    parent.postMessage({type:'cqc-versus-telemetry',session:id,events:[{actor:0,type:'confirmCancel',slot:'heavy'},{...event,actor:1},{...event,from:'low'}]},location.origin);
  });
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.__CQC053Academy.profile().xp),0);
  const success=await battle.evaluate(()=>{
    const v=window.__CQC055Versus,s=v.getState(),engine=v.engine;
    s.a.x=580;s.b.x=650;
    const step=slot=>engine.step(s,[{...engine.empty(),slot},engine.empty()]);
    step('light');
    for(let i=0;i<30&&!s.a.attack?.confirmed;i++)step();
    step('heavy');
    for(let i=0;i<30&&!s.metrics.signature;i++)step();
    return {signatures:s.metrics.signature,events:s.events.slice(-10).map(e=>e.type)};
  });
  assert.equal(success.signatures,1,JSON.stringify(success));
  await page.waitForSelector('#complete.show');
  assert.equal(await page.evaluate(()=>window.__CQC053Academy.profile().xp),150);
  await page.reload({waitUntil:'domcontentloaded'});
  await loaded();
  await show('mastery');
  await search('Premier feu');
  assert.equal(await page.locator(trial+'.done').count(),1);
  assert.equal(await page.evaluate(()=>window.__CQC053Academy.profile().xp),150);
  assert.deepEqual(errors,[]);
  console.log('Académie',result,success);
} finally {
  await browser?.close();
  server.close();
}
