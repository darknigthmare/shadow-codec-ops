// Exercise the real Codex controls at landscape, portrait and compact sizes.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const sizes=[[1366,900],[1024,600],[844,390],[740,360],[720,560],[430,932],[390,844],[375,667],[320,568],[568,320],[540,360],[480,320],[593,337],[352,464],[280,620],[768,1024],[922,430],[1024,768]];
const dir=process.env.CQC_CAPTURE;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(125000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.click('#tenue-open');
  const uid='core__meryl_mgs4';
  await page.selectOption('#tenue-fighter',uid);
  await page.waitForFunction(id=>{const a=document.querySelector('#tenue-plan');return a.dataset.ready==='true'&&a.dataset.uid===id},uid);
  const el=id=>page.locator('#tenue-'+id);
  await el('move').selectOption('heavy');
  const at=t=>el('tick').evaluate((node,t)=>{node.value=t;node.dispatchEvent(new Event('input'))},t);
  await at(7);
  const original=await el('tick').inputValue();
  const cues=el('cues').locator('button');
  const scene=async()=>page.evaluate(()=>{
    const d=id=>document.getElementById('tenue-'+id);
    const dialog=document.getElementById('tenues');
    const box=n=>n.getBoundingClientRect();
    const screen=box(dialog);
    const clip=c=>{const r=box(c);return Math.round(100*Math.max(0,Math.min(r.bottom,screen.bottom)-Math.max(r.y,screen.y))/r.height)};
    const bounds=box(d('plan')),stage=box(document.querySelector('.tn-stage'));
    const controls=[...dialog.querySelectorAll('button,select,input')].filter(n=>n.getClientRects().length&&n.offsetHeight);
    const transport=controls.filter(n=>!n.closest('.tn-info'));
    const crosses=[];
    for(const n of controls)for(const m of controls.slice(controls.indexOf(n)+1)){
      const crop=node=>{
        const {x,y,right,bottom}=box(node),info=node.closest('.tn-info');
        if(!info)return {x,y,right,bottom};
        const frame=box(info);
        return {x:Math.max(x,frame.x),y:Math.max(y,frame.y),right:Math.min(right,frame.right),bottom:Math.min(bottom,frame.bottom)};
      };
      const a=crop(n),b=crop(m);
      if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>2)crosses.push([n.id||n.textContent,m.id||m.textContent]);
    }
    const visible=n=>{
      const r=box(n),x=r.x+r.width*.5,y=r.y+r.height*.5;
      const a=document.elementFromPoint(x,y);return n===a||n.contains(a);
    };
    return {size:[innerWidth,innerHeight],width:dialog.scrollWidth-dialog.clientWidth,height:dialog.scrollHeight-dialog.clientHeight,
      stage:[Math.round(stage.width),Math.round(stage.height)],plan:[Math.round(bounds.width),Math.round(bounds.height)],shown:clip(d('plan')),
      controls:transport.length,hit:transport.filter(visible).length,crosses,
      tick:+d('tick').value,play:d('play').textContent,phase:d('phase').textContent,active:[...d('course').children].filter(n=>n.getAttribute('aria-pressed')==='true').map(n=>n.value)};
  });
  const image=async name=>{if(dir)await page.screenshot({path:dir+'/'+name+'.png',animations:'disabled'})};
  for(const [w,h]of sizes){
    await page.setViewportSize({width:w,height:h});
    await page.evaluate(()=>document.getElementById('tenues').scrollTop=0);
    await el('jump').tap();
    await at(17);
    await image('haut-'+w);
    const a=await scene();
    await el('course').locator('button[value="1"]').tap();
    await cues.nth(1).tap();const b=await scene();
    assert.equal(b.tick,17);assert.deepEqual(b.active,['1']);
    await cues.nth(2).tap();assert.equal((await scene()).tick,34);
    await el('prev').tap();assert.equal((await scene()).tick,33);
    await el('next').tap();const c=await scene();assert.equal(c.tick,34);
    await image('bas-'+w);
    if(w===1366||w===768||w===320||w===390||w===568||w===480){
      await el('focus').tap();
      assert.equal(await el('focus').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.tn-info').isVisible(),false);await el('focus').focus();
      const expanded=await scene();
      assert.equal(expanded.shown,100);assert.equal(expanded.controls,expanded.hit);
      assert.equal(expanded.tick,34);
      await page.keyboard.press('ArrowLeft');assert.equal((await scene()).tick,33);
      await page.keyboard.press('Home');assert.equal((await scene()).tick,0);
      await page.keyboard.press('End');assert.equal((await scene()).tick,34);
      await image('max-'+w);
      await page.keyboard.press('Escape');
      assert.equal(await el('focus').getAttribute('aria-pressed'),'false');
      assert.equal(await page.locator('#tenues').getAttribute('open'),'');
      assert.equal(await page.locator('.tn-info').isVisible(),true);
    }
    for(const result of [a,b,c]){
      assert.deepEqual(result.crosses,[],w+' valides');
      assert.equal(result.controls,result.hit,w+' boutons');
      assert.equal(result.shown,100,w+' scène');
      assert.equal(result.width,0,w+' débordement');
    }
    await el('face').tap();await el('jump').tap();
    assert.equal(await el('tick').inputValue(),original);
    await cues.nth(1).tap();
    assert.equal(await el('tick').inputValue(),await cues.nth(1).getAttribute('data-tick'));
    await at(7);
    await el('responses').tap();await el('reaction').selectOption('blade');
    await at(7);
    assert.equal(await el('plan').getAttribute('data-pose'),'reaction');
    const d=await scene();assert.deepEqual(d.crosses,[],w+' cumul');
    assert.equal(d.controls,d.hit);assert.equal(d.shown,100);assert.equal(d.width,0);
    await cues.nth(1).tap();assert.equal(await el('tick').inputValue(),'5');
    await image('garde-'+w);
    if(w===1366||w===320||w===568){
      await el('jump').tap();await at(14);await el('jump').tap();
      assert.equal(await el('plan').getAttribute('data-pose'),'reaction');
      assert.equal(await el('tick').inputValue(),'5');
    }
    await el('actions').tap();
    assert.equal(await el('tick').inputValue(),original);
    rows.push({a,b,c,d});
    console.log(w,h,a.width,a.height,a.shown,b.shown,c.shown,a.controls,a.hit,a.crosses.length);
  }
  await el('jump').tap();await at(19);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.getElementById('tenue-jump').hidden);
  assert.equal(await el('tick').inputValue(),original);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>!document.getElementById('tenue-jump').hidden);
  await el('speed').selectOption('.125');assert.equal(await el('speed').inputValue(),'.125');
  await el('jump').tap();await at(28);
  await el('walk').tap();await el('walk').tap();
  assert.equal(await el('tick').inputValue(),original);
  await el('close').tap();
  assert.deepEqual(errors,[]);
}finally{
  if(dir)await writeFile(dir+'/mesures.json',JSON.stringify({rows,errors}));
  await browser.close();server.close();
}
