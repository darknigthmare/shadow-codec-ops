// TMPDIR=/dev/shm CQC_DOJO_PHOTOS=/workspace node docs/cqc-reprise/2026-12-14/relief/guide-mobile.mjs
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html';
const photographs=process.env.CQC_DOJO_PHOTOS;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    // Keep an actual confirmed hit on screen long enough to test all three layouts.
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  await page.evaluate(()=>window.__CQC055Versus.select('core__meryl_mgs1','core__solid'));
  const key=code=>page.keyboard.press(code);
  const focused=()=>page.evaluate(()=>document.activeElement.id||document.activeElement.dataset.guide);
  await key('F1');
  const route=await page.inputValue('#linkRoute45');
  for(let i=0;i<40&&await focused()!=='link45';i++)await key('Tab');
  assert.equal(await focused(),'link45');
  await key('Enter');
  await page.waitForSelector('#dojoGuide:not([hidden])',{timeout:120000});
  assert.equal(await focused(),'speed');
  const api=await page.evaluate(()=>{
    const v=window.__CQC055Versus,s=v.getState();v.draw();
    return {a:s.a.f.uid,b:s.b.f.uid,keys:v.getBindings().p1,training:s.options.training};
  });
  assert.equal(api.a,'core__meryl_mgs1');assert.equal(api.b,'core__solid');assert.ok(api.training);
  // Step back to let both silhouettes read at the instant of contact.
  await page.keyboard.down(api.keys.l);
  await page.evaluate(()=>{
    const v=window.__CQC055Versus,s=v.getState();
    for(let i=0;i<25&&s.b.x-s.a.x<108;i++)v.advance(1000/60);
  });
  await page.keyboard.up(api.keys.l);
  const [first]=route.split(',');
  if(first==='low')await page.keyboard.down(api.keys.d);
  await page.keyboard.press(api.keys[first==='low'?'light':first]);
  if(first==='low')await page.keyboard.up(api.keys.d);
  const step=await page.evaluate(()=>{
    const v=window.__CQC055Versus,guide=document.querySelector('#dojoGuide');
    for(let i=0;i<90&&guide.dataset.step!=='open';i++)v.advance(1000/60);
    for(let i=0;i<10;i++)v.advance(1000/60);
    v.draw();return guide.dataset.step;
  });
  assert.equal(step,'open',route);

  const guide=page.locator('#dojoGuide'),speed=guide.locator('[data-guide=speed]');
  const inspect=async tag=>{
    const problems=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const guide=rect('#dojoGuide'),canvas=rect('#game'),hud=rect('#responsiveFightHUD');
      // object-fit:contain can leave margins *inside* the canvas element.
      const scale=Math.min(canvas.width/1280,canvas.height/720);
      const region=(x,y,w,h)=>new DOMRect(canvas.x+(canvas.width-1280*scale)/2+x*scale,
        canvas.y+(canvas.height-720*scale)/2+y*scale,w*scale,h*scale);
      const panel=region(22,141,320,132);
      const bars=hud.height?hud:region(0,0,1280,82);
      const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
      const issues=[];
      if(overlap(guide,panel)||overlap(guide,bars))issues.push('statistiques ou jauges');
      if(guide.x<0||guide.right>innerWidth||guide.top<0||guide.bottom>innerHeight)issues.push('hors écran');
      if(overlap(guide,region(370,274,540,292)))issues.push('aire de jeu');
      for(const n of document.querySelectorAll('#dojoGuide button,#pauseBtn,#tauntBtn,#touch45 button')){
        const r=n.getBoundingClientRect();
        if(!r.width||!r.height)continue;
        const label=n.dataset.guide||n.id||n.dataset.code;
        if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push(label+' hors écran');
        if(!n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push(label+' inaccessible');
        if(!n.closest('#dojoGuide')&&overlap(r,guide))issues.push(label+' superposé');
        if(overlap(r,bars))issues.push(label+' sur les jauges');
        if(n.dataset.guide&&(r.width<44||r.height<34))issues.push(label+' trop petit');
      }
      for(const n of document.querySelectorAll('#dojoGuide,#dojoGuide [data-guide]:not(i)')){
        if(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)issues.push((n.dataset.guide||n.id)+' tronqué');
      }
      return issues;
    });
    assert.deepEqual(problems,[],tag+' · '+problems.join(', '));
  };
  for(const [width,height,suffix] of [[1280,800,''],[390,844,'-portrait'],[844,390,'-mobile'],[568,320],[320,568],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{
      await new Promise(requestAnimationFrame);window.__CQC055Versus.draw();
    });
    const tag=width+'×'+height;
    await inspect(tag);
    if(photographs&&suffix!==undefined)await page.screenshot({path:join(photographs,'CQC-Dojo'+suffix+'-20261214.jpg'),quality:95});
    await speed.tap();
    assert.equal(await speed.getAttribute('aria-pressed'),'true');
    await inspect(tag+' · ralenti');
    await speed.tap();
    assert.equal(await speed.getAttribute('aria-pressed'),'false');
  }
  await page.setViewportSize({width:390,height:844});
  await guide.locator('[data-guide=reset]').tap();
  assert.equal(await guide.getAttribute('data-step'),'ready');
  await inspect('390×844 · répéter');

  // Leave the exercise at half speed without using the pointer. A real
  // match after the return to selection must run at 60 simulation steps/s.
  await page.setViewportSize({width:1280,height:800});
  if(await focused()==='reset')await key('Shift+Tab');
  assert.equal(await focused(),'speed');
  await key('Enter');
  assert.equal(await speed.getAttribute('aria-pressed'),'true');
  const advance=()=>page.evaluate(()=>window.__CQC055Versus.advance(100));
  assert.equal(await advance(),3);
  await key('Escape');
  assert.equal(await focused(),'resume43');
  assert.equal(await advance(),0);
  await key('Tab');
  assert.equal(await focused(),'leaveFight');
  await key('Enter');
  assert.ok(await page.isVisible('#selectScreen'));
  assert.ok(await guide.isHidden());
  await page.evaluate(()=>window.__CQC055Versus.start('core__meryl_mgs1','core__solid',0,'local'));
  assert.equal(await page.evaluate(()=>window.__CQC055Versus.getState().options.training),false);
  assert.ok(await guide.isHidden());
  assert.equal(await advance(),6);
  assert.deepEqual(errors,[]);
  console.log('Liaison de Meryl et Solid · six tailles · lecture, jauges, commandes tactiles, ralenti et sortie clavier à vitesse normale validés.');

}finally{
  await browser?.close();
  server.close();
}
