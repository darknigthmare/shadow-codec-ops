import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const cap=process.env.CQC_CAPTURE,gpu=process.argv.includes('--gpu');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
 args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/modules/arsenal-files-v044.html';
try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
 const errors=[],sizes=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',res=>{if(res.status()>=400&&res.url().startsWith(url.split('/modules')[0]))errors.push([res.status(),res.url()]);});
 await p.route(/^https:/,route=>route.abort());
 await p.goto(url,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__CQC044Arsenal?.engine);
 const shot=async label=>{
  if(cap&&process.argv.includes('--captures'))await p.screenshot({path:join(cap,'tactile-'+label+'.jpg'),quality:90});
 };
 // Sample isolated layers so that a complete background cannot hide a missing effect.
 const inspect=()=>p.evaluate(()=>{
  const E=ArsenalEngine,P=CQC_PASS28_ARSENAL_PRESENTATION,F=CQC_PASS18_ARSENAL_VFX,O=CQC_OPTIQUE_OPTIONS;
  const layer=()=>{
   const canvas=document.createElement('canvas');
   canvas.width=1280;canvas.height=720;
   return canvas.getContext('2d',{willReadFrequently:true});
  };
  // Keep the WebGL resolve off the software readback canvas. The integration
  // pass below also checks all layers together on the real combat surface.
  const c=layer(),spray=layer(),sky=layer();
  const classic=O.preset('classic'),active=O.preset('next');
  const hash=(ctx=c)=>{
   const data=new Uint32Array(ctx.getImageData(0,0,1280,720).data.buffer);
   let h=0;
   for(let i=0;i<data.length;i++)if(data[i])h=Math.imul((h^data[i]^i)>>>0,16777619);
   ctx.clearRect(0,0,1280,720);
   return h>>>0;
  };
  return __CQC044Arsenal.data.machines.map(def=>{
   const s=E.create(def,{mode:'practice'}),camera=P.camera(s);
   Object.assign(s.boss,{radar:100,lock:100,exposure:100});
   const i=s.hp.findIndex((hp,j)=>E.isUnlocked(s,j)),a=E.partPoint(s,i);
   if(i<0||!E.damagePart(s,i,s.hp[i]))throw Error('Target '+def.id);
   s.tick+=7;
   for(const f of s.fx)f.t-=7;
   const hit=s.wreckage[0],distance=Math.hypot(hit.x-a.x,hit.y-a.y);
   const writes=JSON.stringify(s);
   const frame=F.prepare(sky,s,active),weather=hash(sky);
   function world(fn){
    c.save();c.transform(camera.zoom,0,0,camera.zoom,camera.tx,camera.ty);fn();c.restore();
    return hash();
   }
   const disabled=F.prepare(c,s,classic);
   F.ground(c,s,disabled,camera);F.emission(c,s,disabled);F.sparks(c,s,disabled,camera);
   const off=hash();
   const cloud=world(()=>F.emission(c,s,frame)),sparks=F.sparks(spray,s,frame,camera);
   const backend=CQC_OPTIQUE_PARTICULES.status().backend,particles=hash(spray);
   const ground=(state)=>world(()=>F.ground(c,state,{...frame,settings:{sceneryDamage:true}},camera));
   const fragments=ground(s),duplicate=ground(s),unchanged=writes===JSON.stringify(s);
   s.tick=245;
   const settled=ground(s),clear=world(()=>F.emission(c,s,frame));
   s.tick=2090;s.player.x=1050;
   const still=ground(s),reset=ground(E.create(def));
   return {id:def.id,stage:frame.scene.stage.id,type:frame.scene.weather,reduced:frame.view.reducedMotion,
    off,distance,fragments,duplicate,settled,still,unchanged,reset,cloud,clear,sparks,backend,particles,weather};
  });
 });
 const full=await inspect();
 await p.emulateMedia({reducedMotion:'reduce'});
 const reduced=await inspect();
 await p.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(full.length,35);assert.equal(reduced.length,35);
 for(const d of [...full,...reduced]){
  assert.ok(d.stage&&d.unchanged&&!d.distance&&!d.reset&&!d.clear&&!d.off,JSON.stringify(d));
  assert.ok(d.fragments&&d.fragments===d.duplicate&&d.settled&&d.settled===d.still,JSON.stringify(d));
  if(d.reduced)assert.ok(!d.weather&&!d.cloud&&!d.sparks&&!d.particles&&d.fragments===d.settled,JSON.stringify(d));
  else{
   assert.ok(d.cloud&&d.sparks>0&&d.particles&&d.fragments!==d.settled,JSON.stringify(d));
   if(d.type!=='none')assert.ok(d.weather,JSON.stringify(d));
   assert.equal(d.backend,gpu?'webgl2':'canvas2d');
  }
 }
 console.log('35 impacts, smoke, weather, settling and reduced motion',full.filter(r=>r.type!=='none').length,'wet or dusty sites',full[0].backend);
 const profiles=await p.evaluate(async ids=>{
  const E=ArsenalEngine,R=ArsenalRender,L=CQC_PASS27_ARSENAL_NATIVE_SCENES,A=CQC_PASS27_ARSENAL_NATIVE_PLAYER;
  const O=CQC_OPTIQUE_OPTIONS,results=[];
  const c=document.getElementById('game').getContext('2d');
  for(const id of ids){
   const def=__CQC044Arsenal.data.machines.find(m=>m.id===id);
   const items=A.requirements(def);
   await Promise.all([CQC_PASS18_MACHINES.whenReadyBoss(id),L.preload(def),
    CQC_PASS18_VFX.whenReady([],{engine:'core',boss:id}),...items.map(item=>CQC_COMBAT_SPRITES.whenReady(item.uid,item))]);
   if(!L.ready(def)||!A.ready(def))throw Error('Missing layer '+id);
   const s=E.create(def);s.tick=24;
   Object.assign(s.boss,{radar:100,lock:100,exposure:100});
   const i=s.hp.findIndex((hp,j)=>E.isUnlocked(s,j));
   E.damagePart(s,i,s.hp[i]);s.tick+=7;
   for(const f of s.fx)f.t-=7;
   const state=JSON.stringify(s);
   // Chromium can change its canvas rasterizer on repeated readback.
   // Preserve the first three readings and compare two complete transitions
   // after the switch. No discarded frame is used as the control image.
   const hashes=['classic','classic','classic','classic','next','classic','next','classic'].map(profile=>{
    R.draw(c,s,{settings:O.preset(profile)});
    const data=new Uint32Array(c.getImageData(0,0,1280,720).data.buffer);
    let h=0;
    for(let i=0;i<data.length;i++)h=Math.imul(h^data[i],16777619);
    return h>>>0;
   });
   results.push({id,hashes,unchanged:state===JSON.stringify(s)});
  }
  O.preset('next');
  return results;
 },full.filter(r=>r.type!=='none').map(r=>r.id).concat('rex'));
 for(const r of profiles){
  const [,,,base,active,restored,repeated,final]=r.hashes;
  assert.ok(r.unchanged&&base!==active&&base===restored&&base===final&&active===repeated,JSON.stringify(r));
 }
 console.log(profiles.length,'complete frames back to Classic at the same tick. First readings differed on',
  profiles.filter(r=>r.hashes[0]!==r.hashes[3]).map(r=>r.id));
 const tap=selector=>p.locator(selector).tap();
 const key=code=>tap('[data-key="'+code+'"]');
 await tap('#practice');
 await p.waitForFunction(()=>window.__CQC044Arsenal.getState()?.tick>=4);
 const initial=await p.evaluate(()=>__CQC044Arsenal.profile());
 const dimensions=[[844,390],[390,844],[640,320],[320,568],[568,320],[1024,768],[768,1024],[667,375],[915,412],[360,800],[480,300],[1280,720]];
 for(const [width,height] of dimensions){
  await p.setViewportSize({width,height});
  const size=await p.evaluate(()=>{
   const controls=[...document.querySelectorAll('.touch button,.playButtons button, .mobileSlots select')].filter(el=>el.clientWidth);
   const bad=[];
   for(const el of controls){
    const r=el.getBoundingClientRect();
    for(const [x,y] of [[.5,.5],[.1,.1],[.9,.9],[.1,.9],[.9,.1]]){
     const top=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);
     if(!el.contains(top)||r.height<44||r.width<44){bad.push([el.id||el.textContent,r.toJSON()]);break;}
    }
   }
   const r=document.getElementById('game').getBoundingClientRect();
   return {width:innerWidth,height:innerHeight,w:r.width,h:r.height,inView:r.top>=0&&r.left>=0&&r.bottom<=innerHeight+.1&&r.right<=innerWidth+.1,count:controls.length,bad};
  });
  assert.ok(size.inView&&size.count>=12&&size.bad.length===0,JSON.stringify(size));
  sizes.push(size);
  if(width===844||width===390)await shot(width);
 }
 console.log('Tactile layouts',sizes.length);
 await p.setViewportSize({width:844,height:390});
 // Exactly one owner tick may see a very short press.
 const ready=async check=>p.waitForFunction(check,null,{timeout:5000});
 const reset=async()=>{
  await p.evaluate(()=>{
   const s=__CQC044Arsenal.getState();
   s.player.x=300;s.player.y=598;s.player.vy=0;s.player.hp=6000;s.player.cd=0;
   s.player.dash=0;s.player.dashCd=0;s.player.parryCd=0;s.boss.clock=10000;s.events=[];s.bullets=[];
  });
 };
 await reset();
 await key('ArrowLeft');await ready(()=>__CQC044Arsenal.getState().player.x<300);
 await reset();await key('ArrowRight');await ready(()=>__CQC044Arsenal.getState().player.x>300);
 await key('ArrowUp');await ready(()=>__CQC044Arsenal.getState().player.y<598);
 await key('ShiftLeft');await ready(()=>__CQC044Arsenal.getState().player.dashCd>0);
 await reset();await key('KeyJ');await ready(()=>__CQC044Arsenal.getState().player.ammo<12);
 await reset();await key('KeyH');await ready(()=>__CQC044Arsenal.getState().player.rockets<4);
 await key('KeyK');await ready(()=>__CQC044Arsenal.getState().target===1);
 await key('KeyI');await ready(()=>__CQC044Arsenal.getState().player.parryCd>0);
 await key('KeyR');await ready(()=>__CQC044Arsenal.getState().player.reload>0);
 await key('KeyL');await ready(()=>__CQC044Arsenal.getState().player.hp>6000);
 console.log('10 controls tapped');
 await tap('#pauseButton');
 const freeze=()=>p.evaluate(()=>JSON.stringify(__CQC044Arsenal.getState()));
 const before=await freeze();
 await tap('#arsenalImage summary');
 const switches=await p.locator('#opticalGrid input').count();
 assert.equal(switches,9);
 for(const field of ['weather','volumes','spray','sceneryDamage','shadows','lights','adaptive']){
  await tap('[data-optical="'+field+'"]');
  const value=await p.evaluate(field=>CQC_OPTIQUE_OPTIONS.get()[field],field);
  assert.equal(value,false);
 }
 assert.equal(await p.locator('[data-optical=instancing]').isDisabled(),true);
 assert.equal(await p.locator('[data-optical=atmosphere]').isDisabled(),true);
 assert.equal(await freeze(),before);
 await p.evaluate(()=>CQC_OPTIQUE_OPTIONS.preset('next'));
 await tap('#resetPaused');await ready(()=>!__CQC044Arsenal.getState().paused&&__CQC044Arsenal.getState().stats.shots===0);
 const levels=await p.evaluate(()=>{
  const s=__CQC044Arsenal.getState(),c=document.getElementById('game').getContext('2d');
  const sc=CQC_PASS27_ARSENAL_NATIVE_SCENES;
  return [0,1,2].map(quality=>{
   const before=sc.diagnostics(),settings={...CQC_OPTIQUE_OPTIONS.get(),quality};
   const far=CQC_OPTIQUE.backdrop(c,settings);
   ArsenalRender.draw(c,s,{settings});
   const after=sc.diagnostics();
   return [far.canvas.width,c.canvas.width,after.backgrounds-before.backgrounds,after.foregrounds-before.foregrounds];
  });
 });
 assert.deepEqual(levels,[[1280,1280,1,1],[960,1280,1,1],[640,1280,1,1]]);
 await tap('#pauseButton');await tap('#pauseLeave');
 assert.deepEqual(await p.evaluate(()=>__CQC044Arsenal.profile()),initial);
 assert.deepEqual(errors,[]);
 console.log('Pause, settings, rendering tiers and independent records passed');
 if(cap)await writeFile(join(cap,'effets-arsenal'+(gpu?'-gpu':'')+'.json'),JSON.stringify({full,reduced,profiles,sizes,levels,errors,switches,taps:10},null,2)+'\n');
}finally{await browser.close();server.close();}
