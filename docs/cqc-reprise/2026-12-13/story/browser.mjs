import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
if(!process.env.CQC_PLAYWRIGHT_MODULE){
  const main=createRequire(import.meta.url).resolve('playwright');
  process.env.CQC_PLAYWRIGHT_MODULE=main.replace(/index\.js$/,'index.mjs');
}
const {chromium,server}=await import('../../2026-12-12/scale/archive/local-browser.mjs');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/modules/chronicles-v056.html';
const errors=[];
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  const page=await browser.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  await page.goto(url);await page.waitForFunction(()=>window.CQC56);
  const gallery=()=>page.click('#galleryBtn');
  const painted='canvas[data-art-state="ready"]';
  const viewer='.art-viewer '+painted;
  const closeArt=()=>page.click('#modalActions button');
  await gallery();
  const size=await page.locator('.gallery-card').count();
  assert.equal(size,380);
  await page.waitForSelector('.gallery-cover img:not([hidden])');
  const loaded=await page.locator('.gallery-cover img').count();
  assert.ok(loaded>0 && loaded<size);
  await page.selectOption('#galleryMode','won');
  await page.waitForSelector('#galleryGrid [role=status]');
  await page.selectOption('#galleryMode','art');
  assert.equal(await page.locator('.location-card').count(),148);
  await page.fill('#gallerySearch','Manhattan au soir');
  await page.click('.location-card');
  await page.waitForSelector(viewer+'[data-plate="endings-sea58:4"]');
  await closeArt();
  await page.selectOption('#galleryMode','all');
  await page.fill('#gallerySearch','Amanda');
  const amandaCover='.gallery-card[data-uid="core__amanda_pw"] .gallery-cover';
  await page.waitForSelector(amandaCover+' img[src$="/chroniques-amanda/01.png"]:not([hidden])');
  assert.equal(await page.locator(amandaCover+' canvas').count(),0);
  await page.fill('#gallerySearch','Vamp');
  const profile='.gallery-card[data-uid="core__vamp_mgs4"]';
  await page.waitForSelector(profile+' .gallery-cover img:not([hidden])');
  await page.click(profile+' .actions button:first-child');
  await page.waitForSelector('#heroArt[data-scene-key="core__vamp_mgs4:intro:0"][data-portrait-ready=true]');
  await page.click('#beginBtn');
  await page.waitForSelector('#sceneArt[data-plate="bassin1:0"][data-stage-layers=false][data-art-ready=true]');
  await page.click('#illustrationBtn');
  await page.waitForSelector(viewer+'[data-portrait-ready=true][data-stage-layers=false]');
  await page.click('.art-viewer button');
  await page.waitForSelector(viewer+'[data-composition="clean-art"]');
  await page.click('.art-viewer button');
  await page.waitForSelector(viewer+'[data-portrait-ready=true]');
  await closeArt();
  await page.click('#nextBtn');
  await page.waitForSelector('#sceneArt[data-plate="bassin2:0"][data-stage-layers=false][data-art-ready=true]');
  await page.click('#skipBtn');
  await page.waitForSelector('#sceneArt[data-stage-layers=true]');
  const save=await page.evaluate(()=>CQC56.snapshot().profile.active);
  await gallery();await page.selectOption('#galleryMode','seen');
  assert.equal(await page.locator('.gallery-card').count(),1);
  assert.ok(await page.locator(profile+' .actions button:last-child').isDisabled());
  await page.click(profile+' .actions button:first-child');
  await page.click('#skipBtn');
  assert.deepEqual(await page.evaluate(()=>CQC56.snapshot().profile.active),save);
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    await page.selectOption('#galleryMode','art');
    await page.waitForSelector('.gallery-cover img:not([hidden])');
    assert.ok(await page.evaluate(()=>{
      const el=document.querySelector('#gallery');
      return el.scrollWidth<=el.clientWidth+1&&document.querySelector('header').scrollWidth<=innerWidth+1;
    }),'horizontal overflow at '+width);
  }
  await page.evaluate(()=>{const gallery=document.querySelector('#gallery');gallery.scrollTop=gallery.scrollHeight;});
  await page.waitForSelector('.location-card:last-child .gallery-cover img:not([hidden])');
  await page.click('.location-card:last-child');await page.waitForSelector(viewer);
  await closeArt();
  // Real prologue navigation, without unlocking any of the eight fights for the ending.
  await page.evaluate(()=>localStorage.clear());
  await page.goto(url+'?uid=core__amanda_pw');
  await page.waitForSelector('#heroArt[data-plate="amanda1:0"][data-art-ready=true]');
  await page.click('#beginBtn');
  for(let i=1;i<=3;i++){
    const key='[data-plate="amanda'+i+':0"][data-full-scene=true]';
    await page.waitForSelector('#sceneArt'+key+'[data-art-ready=true][data-composition="full-scene"]');
    await page.click('#illustrationBtn');
    await page.waitForSelector(viewer+key);
    assert.equal(await page.locator('.art-viewer button').count(),0);
    await closeArt();
    if(i<3)await page.click('#nextBtn');
  }
  await page.goto(url+'?uid=pass19__wanderer_survive');
  await page.evaluate(()=>{localStorage.clear();});await page.reload();
  await page.click('#beginBtn');
  await page.click('#illustrationBtn');
  await page.waitForSelector(viewer+'[data-stage-layers=true][data-portrait-ready=true]');
  assert.match(await page.locator('.art-viewer p').innerText(),/1 \/ 1/);
  await closeArt();
  await gallery();
  const results=await page.evaluate(async()=>{
    const d=CQC56.data,env={motion:false,viewer:true,fighters:Object.fromEntries(d.fighters.map(f=>[f.uid,f])),
      stages:Object.fromEntries(d.stages.map(s=>[s.id,s]))};
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;document.body.append(canvas);
    let exercises=0,panels=0,paintings=0,towers=0;
    const amanda=[];
    // Record the actual image drawn, so stale readiness flags cannot pass the test.
    const ctx=canvas.getContext('2d'),draw=ctx.drawImage;
    let paintedFile='';
    ctx.drawImage=function(source,...args){
      const result=draw.call(this,source,...args);
      if(source instanceof HTMLImageElement)paintedFile=new URL(source.src).pathname;
      return result;
    };
    const failed=[],keys=new Set();
    for(const s of Object.values(d.stories)){
      for(const phase of ['intro','outro']){
        for(const [i,card] of s[phase].entries()){
          const visual=card.visual;
          const legacy=CQC56_PLATE_CATALOG[visual.set];
          if(!legacy?.cells?.[visual.tile])failed.push([s.uid,phase,i,'missing artwork']);
          const simulation=s.edition==='simulation', full=legacy.fullScene;
          const isAmanda=s.uid==='core__amanda_pw';
          const isTower=s.uid==='core__cunningham'&&phase==='outro'&&i===0;
          if(!simulation){
            if(full&&!isAmanda&&s.uid!=='core__meryl_mgs1')continue;
            if(!isTower&&!full&&(!/^assets\/chroniques-/.test(legacy.file)||keys.has(visual.set)))continue;
            keys.add(visual.set);
          }
          paintedFile='';
          const begin=performance.now();
          CQC56_CINEMA.draw(canvas,s,phase,phase==='outro'?7:0,i,env);
          const ready=()=>canvas.dataset.artReady==='true'&&(full||canvas.dataset.portraitReady==='true')
            && canvas.dataset.stageLayers===String(simulation);
          while(!ready()&&performance.now()-begin<8500)await new Promise(resolve=>setTimeout(resolve,30));
          if(!ready())failed.push([s.uid,phase,i,{...canvas.dataset}]);
          if(isAmanda){
            const index=i+(phase==='intro'?1:4);
            const frame=canvas.dataset;
            if(frame.plate!=='amanda'+index+':0'||frame.sceneKey!==s.uid+':'+phase+':'+i||
               frame.fullScene!=='true'||frame.composition!=='full-scene'||frame.portraitReady!=='not-required'||
               frame.actorRenderer||paintedFile!=='/assets/chroniques-amanda/0'+index+'.png'){
              failed.push([s.uid,phase,i,paintedFile,{...frame}]);
            }
            amanda.push(paintedFile);
          }else if(isTower){
            if(canvas.dataset.plate!=='resolutions58:4')failed.push([s.uid,phase,i,canvas.dataset.plate]);
            towers++;
          }else if(simulation)exercises++;else if(full)paintings++;else panels++;
        }
      }
    }
    canvas.remove();
    return {exercises,panels,paintings,amanda,towers,failed};
  });
  assert.deepEqual(results.failed,[]);
  assert.equal(results.exercises,52);
  assert.equal(results.paintings,6);
  assert.deepEqual(results.amanda,[1,2,3,4,5,6].map(i=>'/assets/chroniques-amanda/0'+i+'.png'));
  assert.equal(results.panels,18);
  assert.equal(results.towers,1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({gallery:size,initialCovers:loaded,locations:148,viewportWidths:[320,390,768,1280],...results,errors}));
}finally{
  await browser?.close();
  server.close();
}
