import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const gpu=!process.argv.includes('--canvas'),capture=process.env.CQC_CAPTURE;
const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu']
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:gpu?{width:1280,height:800}:{width:844,height:390},hasTouch:!gpu});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:80000});
  const gear=page.locator('#matchSettingsButtonPass17');
  const dialog=page.locator('#matchSettingsPass17');
  const option=dialog.locator('#matchMachineDamage');
  await gear.click();
  assert.equal(await option.isChecked(),false);
  await option.check();
  await dialog.locator('[data-action="cancel"]').click();
  await gear.click();
  assert.equal(await option.isChecked(),false);
  await option.check();
  await dialog.locator('[type="submit"]').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cqc-pass17-match-settings')).machineDamage),true);
  assert.match(await page.locator('#matchSummaryPass17').textContent(),/AVARIES/);
  await gear.click();
  await option.uncheck();
  await dialog.locator('[type="submit"]').click();
  assert.ok(await page.evaluate(()=>CQC_OPTIQUE_OPTIONS.profile()==='classic'));
  const {photos,...result}=await page.evaluate(async capture=>{
    const game=__CQC055Versus,id='oc__parallaxe',engine=game.engine;
    const o=CQC_OPTIQUE_OPTIONS,props=CQC_DEGATS_DECOR,api=CQC_OPTIQUE;
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Start failed');
    game.pause(true);
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const s=game.getState(),canvas=document.getElementById('game'),photos={};
    const copy=document.createElement('canvas');
    copy.width=1280;copy.height=720;
    const ctx=copy.getContext('2d',{willReadFrequently:true});
    const render=()=>{
      game.draw();ctx.drawImage(canvas,0,0);
      return new Uint32Array(ctx.getImageData(0,0,1280,720).data.buffer);
    };
    const delta=(a,b)=>a.reduce((n,x,i)=>n+(x!==b[i]),0);
    const snap=key=>{if(capture)photos[key]=canvas.toDataURL('image/webp',.94).split(',')[1];};
    s.phase='fight';s.phaseT=0;s.frame=88;s.a.x=435;s.b.x=845;
    const check=()=>JSON.stringify([s.frame,s.timer,s.fx,s.a.life,s.b.life,s.a.x,s.b.x,s.projectiles]);
    const baseline=check();
    o.preset('classic');const classic=render();snap('classic');
    const diff={};
    for(const key of ['volumes','occlusion','sceneryDamage']){
      o.preset('classic');o.set({[key]:true});
      diff[key]=delta(classic,render());
    }
    o.preset('classic');diff.restored=delta(classic,render());
    o.preset('next');render();const intact=render(),before=api.status().air;snap('intact');
    const fixtures=props.status(s).props;
    const lamp=fixtures.find(p=>p.type==='lamp'),crate=fixtures.find(p=>p.type==='crate');
    // Inject two blasts into the scenery observer. Remove them before drawing
    // so the comparison captures the same shot without the explosion sprites.
    s.frame=74;
    s.fx=[lamp,crate].map(p=>({kind:'blast',tag:'rocket',x:p.x,y:p.y-p.h*.62,t:20,max:26}));
    props.record(s);
    s.frame=88;
    render();const flashes=api.status().air.flashes;
    s.options.noFlash55=true;render();const muted=api.status().air.flashes;
    s.options.noFlash55=false;s.fx=[];
    o.set({sceneryDamage:false});render();
    o.set({sceneryDamage:true});render();const broken=render();snap('broken');
    const after=api.status().air,wear=props.status(s);
    diff.destroyed=delta(intact,broken);
    const stable=baseline===check();
    // Verify a live projectile against the same lamp. A fresh match has
    // no damage, even if the image profile is still Classique on launch.
    o.preset('classic');
    if(!await game.start(id,id,3,'local'))throw Error('Restart failed');
    game.pause(true);
    const next=game.getState();
    next.phase='fight';next.phaseT=0;next.frame=0;next.a.x=98;next.b.x=745;
    props.record(next);
    const fresh=props.status(next),power=[fresh.props[0].hp];
    for(let i=0;i<2;i++){
      if(!engine.start(next,next.b,'specialForward'))throw Error('Rifle shot blocked');
      for(let t=0;t<100;t++){engine.step(next);props.record(next);}
      power.push(props.status(next).props[0].hp);
    }
    return {photos,before,after,flashes,muted,wear,diff,stable,power};
  },!!capture);
  console.log(JSON.stringify(result));
  assert.deepEqual(errors,[]);
  for(const key of ['occlusion','volumes','sceneryDamage','destroyed'])assert.ok(result.diff[key]>500,key);
  assert.equal(result.diff.restored,0);
  assert.ok(result.stable&&result.before.contacts>0&&result.before.creases>0);
  assert.equal(result.before.lamps,1);assert.equal(result.after.lamps,0);
  assert.equal(result.flashes,2);assert.equal(result.muted,0);
  assert.equal(result.wear.broken,2);
  assert.equal(result.wear.pending,2);
  assert.deepEqual(result.power,[2,1,0]);
  if(capture)for(const [key,data] of Object.entries(photos))
    await writeFile(join(capture,'horizon-'+key+'.webp'),Buffer.from(data,'base64'));
}finally{
  await browser.close();server.close();
}
