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
const series={
  core__amanda_pw:'amanda',
  completion44__xof_trooper_44:'quai',
  archive__snake_nes:'sentier',
  archive__virgil_at9:'virgil',
  npc53__malak_tpp:'carton',
  npc53__viscount_tpp:'registre',
  completion44__diamond_dogs_scout_44:'fenetre',
  archive__snake_tts:'cadre',
  npc53__mosquito_tpp:'ecusson',
  completion44__msf_soldier_44:'dojo',
  roster51__volgin_delta:'maquette',
  archive__naked_delta:'coutures',
  archive__paz:'mesure',
  core__campbell_mpo:'vehicule',
  archive__raiden_vr:'secondes'
};
const errors=[];
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
  const page=await browser.newPage();
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
  await page.goto(url);await page.waitForFunction(()=>window.CQC56);
  const coverage=await page.evaluate(()=>{
    const {authored,fullyPaintedStories,fullScenePaintings,composedScenes}=CQC56.data.counts;
    return {authored,fullyPaintedStories,fullScenePaintings,composedStories:authored-fullyPaintedStories,composedScenes};
  });
  assert.deepEqual(coverage,{authored:354,fullyPaintedStories:96,fullScenePaintings:576,composedStories:258,composedScenes:1548});
  const gallery=()=>page.click('#galleryBtn');
  const painted='canvas[data-art-state="ready"]';
  const viewer='.art-viewer '+painted;
  const closeArt=()=>page.click('#modalActions button');
  await gallery();
  const size=await page.locator('.gallery-card').count();
  assert.equal(size,381);
  await page.waitForSelector('.gallery-cover img:not([hidden])');
  const loaded=await page.locator('.gallery-cover img').count();
  assert.ok(loaded>0 && loaded<size);
  await page.selectOption('#galleryMode','won');
  await page.waitForSelector('#galleryGrid [role=status]');
  await page.selectOption('#galleryMode','art');
  assert.equal(await page.locator('.location-card').count(),148);
  // All unassigned backgrounds must still be discoverable as standalone artwork.
  const galleryOnly={
    'Manhattan au soir':'endings-sea58:4',
    'Promenade au bord de Manhattan':'sea:4',
    'Épave offshore':'endings-desert58:3',
    'Épave de machine géante dans la vallée':'endings-war58:3'
  };
  for(const [query,plate] of Object.entries(galleryOnly)){
    await page.fill('#gallerySearch',query);
    assert.equal(await page.locator('.location-card').count(),1,query);
    await page.click('.location-card');
    await page.waitForSelector(viewer+'[data-plate="'+plate+'"]');
    assert.ok(await page.locator('#artNavigation').isHidden());
    await closeArt();
  }
  await page.selectOption('#galleryMode','all');
  for(const [uid,folder] of Object.entries(series)){
    const title=await page.evaluate(uid=>CQC56.data.stories[uid].title,uid);
    await page.fill('#gallerySearch',uid==='core__amanda_pw'?'Amanda':title);
    const cover='.gallery-card[data-uid="'+uid+'"] .gallery-cover';
    await page.waitForSelector(cover+' img[src$="/chroniques-'+folder+'/01.png"]:not([hidden])');
    assert.equal(await page.locator(cover+' canvas').count(),0);
  }
  await page.fill('#gallerySearch','Vamp');
  const profile='.gallery-card[data-uid="core__vamp_mgs4"]';
  await page.waitForSelector(profile+' .gallery-cover img:not([hidden])');
  await page.click(profile+' .actions button:first-child');
  await page.waitForSelector('#heroArt[data-scene-key="core__vamp_mgs4:intro:0"][data-portrait-ready=true]');
  await page.click('#beginBtn');
  await page.waitForSelector('#sceneArt[data-plate="bassin1:0"][data-stage-layers=false][data-art-ready=true]');
  await page.click('#illustrationBtn');
  await page.waitForSelector(viewer+'[data-portrait-ready=true][data-stage-layers=false]');
  await page.click('#artBackdrop');
  await page.waitForSelector(viewer+'[data-composition="clean-art"]');
  await page.click('#artBackdrop');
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
  // Test all chapter pages in a fresh local save, including the locked endings.
  await page.evaluate(()=>localStorage.clear());
  await page.goto(url+'?uid=core__amanda_pw');
  const storyPages=async (folder,first)=>{
    const key=i=>'[data-plate="'+folder+i+':0"][data-full-scene=true]';
    for(let i=first;i<first+3;i++){
      const storyPage='#sceneArt'+key(i)+'[data-art-ready=true][data-composition="full-scene"]';
      await page.waitForSelector(storyPage);
      const saved=await page.evaluate(()=>CQC56.snapshot().profile.active);
      await page.click('#illustrationBtn');
      await page.waitForSelector(viewer+key(i));
      assert.equal(await page.locator('#artBackdrop').count(),0);
      assert.equal(await page.isDisabled('#artPrev'),i===first);
      assert.equal(await page.isDisabled('#artNext'),i===first+2);
      if(i===first){
        await page.click('#artNext');
        await page.waitForSelector(viewer+key(i+1));
        assert.match(await page.locator('#artPosition').innerText(),/2\s*\/\s*3/);
        await page.click('#artPrev');
        await page.waitForSelector(viewer+key(i));
      }
      await closeArt();
      await page.waitForSelector(storyPage);
      assert.deepEqual(await page.evaluate(()=>CQC56.snapshot().profile.active),saved);
      if(i<first+2)await page.click('#nextBtn');
    }
  };
  for(const [uid,folder] of Object.entries(series)){
    if(uid!=='core__amanda_pw')await page.evaluate(uid=>{CQC56.menu();CQC56.select(uid);},uid);
    await page.waitForSelector('#heroArt[data-plate="'+folder+'1:0"][data-art-ready=true]');
    await page.click('#beginBtn');
    if(uid!=='core__amanda_pw'){
      await page.locator('#modalActions').getByRole('button',{name:'Commencer',exact:true}).click();
    }
    await storyPages(folder,1);
    // Drive the game’s progression API with simulated results, without running fights.
    await page.evaluate(uid=>{
      const {core,data,snapshot,importText}=CQC56;
      let p=core.next(data,snapshot().profile);
      for(const duel of data.stories[uid].route){
        if(p.unlocked.includes(uid))throw Error('Epilogue unlocked early for '+uid);
        p=core.next(data,p);
        p=core.result(data,p,{winner:uid,loser:duel.opponent,life:100,seconds:15});
        p=core.next(data,p);
      }
      if(!p.unlocked.includes(uid)||p.active.phase!=='outro')throw Error('Missing epilogue for '+uid);
      importText(core.envelope(data,p,snapshot().revision+1));
    },uid);
    await page.click('#resumeBtn');
    await storyPages(folder,4);
  }
  await page.goto(url+'?uid=pass19__wanderer_survive');
  await page.evaluate(()=>{localStorage.clear();});await page.reload();
  await page.click('#beginBtn');
  await page.click('#illustrationBtn');
  await page.waitForSelector(viewer+'[data-stage-layers=true][data-portrait-ready=true]');
  assert.ok(await page.locator('#artNavigation').isHidden());
  assert.match(await page.locator('.art-viewer p').innerText(),/1 \/ 1/);
  await closeArt();
  await gallery();
  const results=await page.evaluate(async series=>{
    const d=CQC56.data,env={motion:false,viewer:true,fighters:Object.fromEntries(d.fighters.map(f=>[f.uid,f])),
      stages:Object.fromEntries(d.stages.map(s=>[s.id,s]))};
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;document.body.append(canvas);
    let exercises=0,panels=0,paintings=0,towers=0,archives=0;
    const files=Object.fromEntries(Object.values(series).map(folder=>[folder,[]]));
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
          const folder=series[s.uid];
          const isTower=s.uid==='core__cunningham'&&phase==='outro'&&i===0;
          const isPod=s.uid==='npc53__mammal_pod_pw'&&phase==='outro'&&i===1;
          if(!simulation){
            if(full&&!folder&&s.uid!=='core__meryl_mgs1')continue;
            if(!isTower&&!isPod&&!full&&(!/^assets\/chroniques-/.test(legacy.file)||keys.has(visual.set)))continue;
            keys.add(visual.set);
          }
          paintedFile='';
          const begin=performance.now();
          CQC56_CINEMA.draw(canvas,s,phase,phase==='outro'?7:0,i,env);
          const ready=()=>canvas.dataset.artReady==='true'&&(full||canvas.dataset.portraitReady==='true')
            && canvas.dataset.stageLayers===String(simulation);
          while(!ready()&&performance.now()-begin<8500)await new Promise(resolve=>setTimeout(resolve,30));
          if(!ready())failed.push([s.uid,phase,i,{...canvas.dataset}]);
          if(folder){
            const index=i+(phase==='intro'?1:4);
            const frame=canvas.dataset;
            if(frame.plate!==folder+index+':0'||frame.sceneKey!==s.uid+':'+phase+':'+i||
               frame.fullScene!=='true'||frame.composition!=='full-scene'||frame.portraitReady!=='not-required'||
               frame.actorRenderer||paintedFile!=='/assets/chroniques-'+folder+'/0'+index+'.png'){
              failed.push([s.uid,phase,i,paintedFile,{...frame}]);
            }
            files[folder].push(paintedFile);
          }else if(isPod){
            if(canvas.dataset.plate!=='signals59:3')failed.push([s.uid,phase,i,canvas.dataset.plate]);
            archives++;
          }else if(isTower){
            if(canvas.dataset.plate!=='resolutions58:4')failed.push([s.uid,phase,i,canvas.dataset.plate]);
            towers++;
          }else if(simulation)exercises++;else if(full)paintings++;else panels++;
        }
      }
    }
    canvas.remove();
    return {exercises,panels,paintings,files,towers,archives,failed};
  },series);
  assert.deepEqual(results.failed,[]);
  assert.equal(results.exercises,54);
  assert.equal(results.paintings,6);
  for(const folder of Object.values(series)){
    assert.deepEqual(results.files[folder],[1,2,3,4,5,6].map(i=>'/assets/chroniques-'+folder+'/0'+i+'.png'));
  }
  assert.equal(results.panels,18);
  assert.equal(results.towers,1);
  assert.equal(results.archives,1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({gallery:size,initialCovers:loaded,locations:148,galleryOnly:Object.values(galleryOnly),storyPages:Object.keys(series).length*6,viewportWidths:[320,390,768,1280],...coverage,...results,errors}));
}finally{
  await browser?.close();
  server.close();
}
