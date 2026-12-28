import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const errors=[];
const capture=process.env.CQC_CAPTURE;
try{
  for(const game of ['versus','veilbreak']){
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**',r=>r.abort());
    let battle=page,options='#optiquePause',pause='#pauseBtn';
    if(game==='versus'){
      await page.goto(base+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:80000});
      assert.equal(await page.evaluate(async()=>{
        const id='oc__parallaxe';
        __CQC055Versus.select(id,id);
        return !!await __CQC055Versus.start(id,id,3,'local');
      }),true);
    }else{
      const {fighters,stages}=JSON.parse(await readFile(new URL('../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
      const config={fighterId:fighters[0].id,opponentId:stages[0].boss_id,stageId:stages[0].id,mode:'training'};
      await page.goto(base+'/originals/veilbreak/index.html');
      await page.evaluate(()=>{
        document.getElementById('battleOverlay').hidden=false;
        const frame=document.getElementById('battleFrame');
        frame.src='battle.html?embedded=1';
        document.getElementById('battleLoading').hidden=true;
      });
      battle=await (await page.locator('#battleFrame').elementHandle()).contentFrame();
      await battle.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.ready);
      await page.evaluate(config=>{
        document.getElementById('battleFrame').contentWindow.postMessage({type:'vb-start',config,token:config.opponentId},location.origin);
      },config);
      options='#optiqueBattle';pause='#pauseButton';
    }
    // Let the game advance on its own RAF clock. There is deliberately no
    // wall-time threshold here. These are software-rendered browser tests.
    await battle.waitForFunction(()=>window.CQC_OPTIQUE?.cadence()?.frames>=30,null,{timeout:80000});
    await battle.locator(pause).click();
    const reading=await battle.evaluate(()=>CQC_OPTIQUE.cadence());
    assert.ok(reading.frames>=30&&reading.frames<=120&&reading.rate>0);
    const storage=()=>battle.evaluate(()=>localStorage.getItem('cqc-optique-v1'));
    const before=await storage();
    await battle.locator(options).click();
    const menu=battle.locator('#optiqueDialog'),meter=menu.locator('.optique-rythme');
    assert.equal(await meter.locator('strong').innerText(),'Duel · '+Math.round(reading.rate)+' images/s');
    assert.match(await meter.locator('small').innerText(),/^Classique · moyenne sur [\d,]+ s · cible 60$/);
    assert.equal(await meter.locator('i').count(),reading.history.length);
    for(const [width,height] of [[844,390],[320,520],[390,844],[1366,768]]){
      await page.setViewportSize({width,height});
      await meter.scrollIntoViewIfNeeded();
      assert.ok(await meter.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return box.width>100&&box.left>=0&&box.right<=innerWidth+.5&&el.scrollWidth<=el.clientWidth+1&&
          Array.from(el.querySelectorAll('i')).every(bar=>bar.getBoundingClientRect().width>0);
      }),game+' '+width);
      if(capture)await page.screenshot({path:join(capture,'fluidite-'+game+'-'+width+'.jpg'),quality:83});
    }
    const change=()=>menu.locator('[data-optique-preset=next]').click();
    await change();
    assert.match(await meter.innerText(),/Classique/);
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
    assert.equal(await storage(),before);
    assert.deepEqual(await battle.evaluate(()=>CQC_OPTIQUE.cadence()),reading);
    await battle.locator(options).click();
    await change();
    await menu.locator('[type=submit]').click();
    await battle.locator(options).click();
    assert.equal(await battle.evaluate(()=>CQC_OPTIQUE_OPTIONS.profile()),'next');
    assert.equal(await meter.isVisible(),false);
    assert.equal(await battle.evaluate(()=>CQC_OPTIQUE.cadence(CQC_OPTIQUE_OPTIONS.get())),null);
    console.log(game,'4 viewports, real draws',reading.frames,'bars',reading.history.length);
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
