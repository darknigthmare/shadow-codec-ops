// TMPDIR=/dev/shm CQC_SIGNAL_PHOTOS=/workspace node docs/cqc-reprise/2026-12-14/signal/alertes.mjs
// Real observation events from both keyboards. Only the final KO is forced to seal the replay.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// The shared QA server predates SVG. Serve the two assets as image/svg+xml, like production.
server.prependListener('request',(req,res)=>{
  if(!/^\/assets\/signals\/(?:alert|question)\.svg$/.test(req.url))return;
  const set=res.setHeader.bind(res);
  res.setHeader=(key,value)=>set(key,key.toLowerCase()==='content-type'?'image/svg+xml':value);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  const errors=[],loaded=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().includes('/assets/signals/')&&r.ok())loaded.push(r.url().split('/').pop())});
  // Advance the engine explicitly; the rest of the browser still uses its real RAF.
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_SIGNALS&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const controls=await page.evaluate(async()=>{
    const v=window.__CQC055Versus;
    document.querySelector('#rounds').value='1';v.setFinisherMode('off');
    await v.start('oc__parallaxe','oc__parallaxe',0,'local');
    if(!v.getState()||v.getState().b.ai)throw Error('Duel local indisponible');
    const canvas=document.querySelector('#game'),c=canvas.getContext('2d');
    const bitmap=c.drawImage.bind(c),write=c.fillText.bind(c);
    let markers=[],texts=[],sprites=[];
    c.drawImage=(img,...args)=>{
      if(img.src?.includes('/assets/signals/')){
        if(!img.complete||!img.naturalWidth||!img.naturalHeight)throw Error('SVG non décodé');
        const [x,y,w,h]=args;
        markers.push({glyph:img.src.endsWith('alert.svg')?'!':'?',x,y,w,h,opacity:c.globalAlpha});
      }
      if(img.src?.includes('/combat-sprites/oc__parallaxe/')){
        const [x,y,w,h]=args.slice(-4),mat=c.getTransform();
        sprites.push({center:mat.transformPoint({x:x+w/2,y:y+h/2}).x,top:mat.transformPoint({x,y}).y});
      }
      bitmap(img,...args);
    };
    c.fillText=(text,x,y,...args)=>{
      const m=c.measureText(text),pos=c.getTransform().transformPoint({x,y});
      texts.push({text,x:pos.x-m.actualBoundingBoxLeft,x2:pos.x+m.actualBoundingBoxRight,
        y:pos.y-m.actualBoundingBoxAscent,y2:pos.y+m.actualBoundingBoxDescent});
      write(text,x,y,...args);
    };
    window.signalFrame=n=>{
      for(let i=0;i<n;i++)v.advance(1000/60);
      markers=[];texts=[];sprites=[];v.draw();
      const s=v.getState();
      return {frame:s.frame,markers,sprites,texts,cues:[s.a,s.b].map(p=>CQC_SIGNALS.cue(s,p))};
    };
    window.signalFrame(v.getState().phaseT+15);
    return v.getBindings();
  });
  assert.deepEqual([...new Set(loaded)].sort(),['alert.svg','question.svg']);
  const tick=n=>page.evaluate(n=>window.signalFrame(n),n);
  const capture=async name=>{
    if(process.env.CQC_SIGNAL_PHOTOS)await page.locator('#game').screenshot({
      path:join(process.env.CQC_SIGNAL_PHOTOS,'CQC-'+name+'-20261214.jpg'),quality:94});
  };
  function check(view,slot,glyph,age){
    assert.deepEqual(view.cues[slot],{mark:glyph,age});
    assert.equal(view.cues[1-slot],null);
    assert.equal(view.markers.length,1);
    const m=view.markers[0];
    assert.equal(m.glyph,glyph);
    assert.ok(m.y>=82&&m.x>=0&&m.x+m.w<=1280,'Sortie du cadre ou chevauchement du HUD');
    assert.equal(view.sprites.length,2);
    const player=view.sprites.sort((a,b)=>a.center-b.center)[slot];
    assert.ok(Math.abs(m.x+m.w/2-player.center)<85,'Mauvais côté');
    assert.ok(m.y+m.h<player.top,'Recouvrement de la tête '+JSON.stringify({m,player}));
    const collisions=view.texts.filter(t=>t.x<m.x+m.w&&t.x2>m.x&&t.y<m.y+m.h&&t.y2>m.y);
    assert.deepEqual(collisions,[],'Texte recouvert '+JSON.stringify(collisions));
    return m;
  }
  // Out of range, then step into range and use the second player's optic.
  await page.keyboard.press(controls.p1.utility);
  const doubt=await tick(28);
  await capture('Doute');
  await page.evaluate(()=>window.__CQC055Versus.pause(true));
  const frozen=await tick(18);
  assert.equal(frozen.frame,doubt.frame);
  assert.deepEqual(frozen.markers,doubt.markers);
  await page.evaluate(()=>window.__CQC055Versus.pause(false));
  assert.equal((await tick(38)).markers.length,1);
  assert.deepEqual((await tick(1)).markers,[]);
  await tick(51);
  await page.keyboard.down(controls.p1.r);
  await tick(52);
  await page.keyboard.up(controls.p1.r);
  await page.keyboard.press(controls.p2.utility);
  const alert=await tick(28);
  await capture('Alerte');
  console.log(JSON.stringify({doubt:doubt.markers,alert:alert.markers,sprites:[doubt.sprites,alert.sprites]}));
  check(doubt,0,'?',6);
  check(alert,1,'!',6);

  const replay=await page.evaluate(()=>{
    const v=window.__CQC055Versus,s=v.getState();
    s.b.life=0;window.signalFrame(1);window.signalFrame(s.phaseT);
    return v.getLastReplay();
  });
  assert.ok(replay?.frames.length);
  const replayStart=()=>page.evaluate(async rep=>{
    const v=window.__CQC055Versus;
    await v.startReplay(rep);
    return window.signalFrame(v.getState().phaseT+15);
  },replay);
  await replayStart();
  for(const [frames,original] of [[28,doubt],[170,alert]]){
    const repeated=await tick(frames);
    assert.equal(repeated.frame,original.frame);
    assert.deepEqual(repeated.cues,original.cues);
    assert.deepEqual(repeated.markers,original.markers);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('#responsiveFightHUD').waitFor({state:'visible'});
  const mobile=check(await tick(0),1,'!',6);
  const hud=await page.locator('#responsiveFightHUD').boundingBox();
  const scene=await page.locator('#game').boundingBox();
  assert.ok(hud.y+hud.height<scene.y+mobile.y*scene.height/720,'HUD mobile superposé au signal');
  await page.evaluate(()=>{window.__CQC055Versus.getState().options.noFlash55=true});
  assert.equal(check(await tick(0),1,'!',6).h,64);
  await page.evaluate(()=>{window.__CQC055Versus.getState().options.noFlash55=false});
  await page.emulateMedia({reducedMotion:'reduce'});
  await replayStart();
  const fixed=check(await tick(22),0,'?',0);
  assert.equal(fixed.h,64);
  for(const age of [6,44])assert.deepEqual(check(await tick(age===6?6:38),0,'?',age),fixed);
  assert.deepEqual((await tick(1)).markers,[]);
  assert.equal(check(await tick(131),1,'!',6).h,64);
  assert.deepEqual(errors,[]);
  console.log('SVG ! et ? décodés, J1/J2, HUD ordinateur et mobile, textes, pause, durée, relecture, sans flash et mouvement réduit validés.');
}finally{
  await browser?.close();
  server.close();
}
