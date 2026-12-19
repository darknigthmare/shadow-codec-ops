// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/guide.mjs
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(120000);
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f);
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',
    {waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const report=await page.evaluate(()=>{
    const api=window.__CQC055Versus,engine=api.engine,roster=api.fighters;
    const partner=roster.find(f=>f.uid==='core__solid'),meryl=roster.find(f=>f.uid==='core__meryl_mgs1');
    const commands=api.commands(0);
    let links=0,signatures=0,min=Infinity,max=0;
    for(const f of roster)for(const [from,to] of f.combat.links){
      const s=engine.create(f,f===partner?meryl:partner,{training:true,freeMeter:true});
      s.a.x=640;s.b.x=676;
      const trial={type:'link',route:[from,to]};
      const g=CQC_DOJO_GUIDE.begin(trial,commands);
      const check=(ok,msg)=>{if(!ok)throw Error([f.uid,from,to,msg,g.step].join(' / '))};
      const step=(slot=null)=>{
        const previous=s.a.attack;
        const input={...engine.empty(),slot};
        engine.step(s,[input,engine.empty()]);
        CQC_DOJO_GUIDE.tick(g,trial,s,input,previous,engine);
      };
      step(from);
      for(let n=0;n<90&&!s.a.attack?.confirmed;n++)step();
      check(g.step==='open'&&g.remaining>0,'no opening');
      const {def,t}=s.a.attack;
      check(g.remaining===def.startup+def.active+Math.min(def.recovery,12)-t,'frame count');
      check(g.note.includes(commands[to]),'wrong key');
      min=Math.min(min,g.remaining);max=Math.max(max,g.remaining);
      const signature=f.combat.signature;
      const isSignature=from===signature.from&&to===signature.to;
      if(!isSignature){
        while(g.remaining>1)step();
        check(g.step==='open'&&g.remaining===1,'closed early');
      }
      step(to);
      check(s.events.some(e=>e.type==='confirmCancel'&&e.slot===to&&e.from===from),'input rejected');
      if(isSignature){
        for(let n=0;n<100&&!s.events.some(e=>e.type==='signature');n++)step();
        check(s.events.some(e=>e.type==='signature'&&e.uid===f.uid),'missing signature');
        signatures++;
      }
      links++;
    }
    return {links,signatures,min,max};
  });
  console.log(report);
  assert.equal(report.signatures,382);
  assert.equal(report.links,795);
  await page.evaluate(()=>{
    const api=window.__CQC055Versus;
    api.select('core__meryl_mgs1','core__solid');
    if(!api.setBinding(0,'heavy','KeyV'))throw Error('mapping');
    api.tech(0,'light');
  });
  assert.equal(await page.inputValue('#linkRoute45'),'light,heavy');
  await page.click('#link45');
  await page.waitForSelector('#dojoGuide');
  const go=ms=>page.evaluate(ms=>__CQC055Versus.advance(ms),ms);
  const count=()=>page.evaluate(()=>__CQC055Versus.getState().frame);
  const guide=page.locator('#dojoGuide');
  const stage=()=>guide.getAttribute('data-step');
  const tick=()=>go(1000/60);
  async function press(key){await page.keyboard.press(key);await tick();}
  async function until(goal,n=50){
    for(let i=0;i<n&&await stage()!==goal;i++)await tick();
    assert.equal(await stage(),goal);
  }
  const repeat=async()=>{
    await guide.locator('[data-guide="reset"]').click();
    assert.equal(await stage(),'ready');
  };
  assert.match(await guide.textContent(),/J → V/);
  await press('j');await press('v');
  assert.equal(await stage(),'early');
  await until('open');
  assert.match(await guide.textContent(),/Maintenant · V/);
  await until('late');
  await repeat();
  await page.selectOption('#dummy','guard',{force:true});
  await press('j');await until('blocked');
  await repeat();
  await page.selectOption('#dummy','idle',{force:true});
  await press('j');await until('open');
  await press('v');assert.equal(await stage(),'second');
  await until('success');
  await repeat();
  await guide.locator('[data-guide="speed"]').click();
  const first=await count();await go(200);
  assert.equal(await count()-first,6);
  await page.evaluate(()=>__CQC055Versus.pause(true));
  const frozen=await count();await go(200);
  assert.equal(await count(),frozen);
  await page.evaluate(()=>__CQC055Versus.pause(false));
  await press('j');await until('open');
  await press('v');await until('success');
  assert.match(await guide.textContent(),/2 fois/);
  await page.evaluate(()=>document.querySelector('#leaveFight').click());
  assert.equal(await guide.isHidden(),true);
  await page.evaluate(()=>__CQC055Versus.start('core__solid','core__meryl_mgs1',0,'training'));
  await page.waitForSelector('#fightScreen:not(.hidden)');
  assert.equal(await guide.isHidden(),true);
  const normal=await count();await go(200);assert.equal(await count()-normal,12);
  assert.deepEqual(errors,[]);
  console.log('Remappage, anticipation, garde, retard, répétition, pause, ralenti et retour au dojo libre validés.');
} finally {await browser?.close();server.close();}
