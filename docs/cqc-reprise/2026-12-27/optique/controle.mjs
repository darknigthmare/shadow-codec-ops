import {chromium, server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

// Only the test injects a hit. Freeze the same actual match for both profiles.
const gpu=!process.argv.includes('--canvas');
const capture=process.env.CQC_CAPTURE;
const backend=gpu?'webgl2':'canvas2d';
const args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try {
  const page=await browser.newPage({viewport:gpu?{width:1280,height:800}:{width:844,height:390},hasTouch:!gpu});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    window.gls=[];
    HTMLCanvasElement.prototype.getContext=function(...args){
      const ctx=get.apply(this,args);
      if(ctx&&args[0]==='webgl2'&&!gls.includes(ctx))gls.push(ctx);
      return ctx;
    };
    window.instances=[];
    const draw=WebGL2RenderingContext.prototype.drawArraysInstanced;
    WebGL2RenderingContext.prototype.drawArraysInstanced=function(...args){
      instances.push(args[3]);
      return draw.apply(this,args);
    };
  });
  await page.route('https://**',r=>r.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:80000});
  const total=await page.evaluate(async()=>{
    window.g=__CQC055Versus;
    window.o=CQC_OPTIQUE_OPTIONS;
    window.view=document.getElementById('game');
    const id='oc__parallaxe';
    g.select(id,id);
    if(!await g.start(id,id,0,'local'))throw Error('Start failed');
    window.s=g.getState();
    g.pause(true);
    // Step the actual renderer explicitly below. Do not spend extra frames
    // redrawing the paused match while waiting for the next arena to load.
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    s.frame=88;s.phase='fight';s.phaseT=0;
    s.fx=[{kind:'hit',tag:'blade',x:491,y:430,t:35,max:40},{kind:'blast',tag:'rocket',x:465,y:426,t:20,max:26}];
    window.snapshot=()=>JSON.stringify([s.frame,s.phase,s.phaseT,s.timer,s.fx,s.traps,s.projectiles,
      ...[s.a,s.b].map(p=>[p.x,p.y,p.vx,p.vy,p.life,p.buffs,p.r,p.attack])]);
    // Avoid Chromium moving the game canvas to software after repeated readbacks.
    const copy=document.createElement('canvas');
    copy.width=1280;copy.height=720;
    const ctx=copy.getContext('2d',{willReadFrequently:true});
    window.pixels=()=>{
      ctx.drawImage(view,0,0);
      return new Uint32Array(ctx.getImageData(0,0,1280,720).data.buffer);
    };
    window.changes=(a,b)=>a.reduce((n,value,i)=>n+(value!==b[i]),0);
    g.draw();
    window.initial=snapshot();
    window.original=pixels();
    return {stages:g.stages.length,gl:gls.length,profile:o.profile(),paused:g.diagnostics().paused};
  });
  console.log(backend,total);
  assert.equal(total.profile,'classic');
  assert.equal(total.gl,0);
  assert.ok(total.paused);
  const checks=await page.evaluate(()=>{
    const result={};
    for(const key of ['lighting','atmosphere','rays','filmic','shadows','materials','reflections','lights','spray','instancing','next','classic']){
      o.preset(key==='next'?'next':'classic');
      if(!['classic','next'].includes(key))o.set({[key]:true,spray:['spray','instancing'].includes(key)});
      instances.length=0;
      g.draw();
      const frame=pixels(),diff=changes(original,frame);
      if(key==='shadows'){
        // Isolate the sky and floor. Alpha at sprite edges can round differently
        // when they are first composited on a transparent actor layer.
        let max=0;
        for(let i=0;i<220*1280;i++){
          if(original[i]===frame[i])continue;
          for(const shift of [0,8,16])
            max=Math.max(max,Math.abs((original[i]>>>shift&255)-(frame[i]>>>shift&255)));
        }
        result.skyMax=max;
        result.ground=changes(original.subarray(568*1280),frame.subarray(568*1280));
      }
      if(key==='lights')result.emitters=CQC_OPTIQUE.status().lights;
      result[key]=diff;
      if(key==='next'){
        result.stage=CQC_OPTIQUE.status().backend;
        result.materialsStatus=CQC_OPTIQUE_GPU.status();
        result.sprayStatus=CQC_OPTIQUE_PARTICULES.status();
        result.instances=instances.slice();
      }
    }
    result.match=snapshot()===initial;
    result.glErrors=gls.map(gl=>gl.getError());
    return result;
  });
  console.log(checks);
  assert.equal(checks.classic,0,'return to the original pixels');

  // Offscreen alpha compositing on a GPU may round an 8-bit channel by one.
  assert.ok(checks.skyMax<=1,'shadow pass must preserve the sky and HUD');
  assert.ok(checks.ground>0,'projection reaches the ground');
  for(const key of ['lighting','shadows','atmosphere','rays','filmic','materials','reflections','lights','spray','instancing','next'])
    assert.ok(checks[key]>0,key);
  assert.equal(checks.emitters,1);
  assert.equal(checks.stage,backend);
  assert.equal(checks.materialsStatus.backend,backend);
  assert.equal(checks.materialsStatus.error,'');
  assert.equal(checks.sprayStatus.backend,backend);
  assert.equal(checks.sprayStatus.count,38);
  assert.deepEqual(checks.instances,gpu?[38]:[]);
  assert.ok(checks.match);
  assert.ok(checks.glErrors.every(e=>!e));

  if(gpu){
    await page.evaluate(()=>{
      o.preset('next');
      window.pipelines=[CQC_OPTIQUE,CQC_OPTIQUE_GPU,CQC_OPTIQUE_PARTICULES];
      if(gls.length!==pipelines.length)throw Error('Missing or duplicated optics context');
      window.lose=gls.map(gl=>gl.getExtension('WEBGL_lose_context'));
      lose.forEach(ext=>ext.loseContext());
    });
    await page.waitForFunction(()=>pipelines.every(p=>p.status().lost));
    const backends=()=>page.evaluate(()=>{
      g.draw();
      return pipelines.map(p=>p.status().backend);
    });
    assert.deepEqual(await backends(),['canvas2d','canvas2d','canvas2d']);
    await page.evaluate(()=>lose.forEach(ext=>ext.restoreContext()));
    await page.waitForFunction(()=>pipelines.every(p=>!p.status().lost));
    assert.deepEqual(await backends(),[backend,backend,backend]);
    console.log('Stage, materials and particles recovered');
  }

  const timings=await page.evaluate(()=>{
    const read=()=>view.getContext('2d').getImageData(0,0,1,1);
    const samples={};
    for(const profile of ['classic','next']){
      o.preset(profile);
      g.draw();read();
      samples[profile]=[];
      for(let i=0;i<5;i++){
        const start=performance.now();
        g.draw();read();
        samples[profile].push(Math.round(performance.now()-start));
      }
    }
    return samples;
  });
  console.log('Synchronous draw and readback (ms)',timings);

  // The full sweep is opt-in. The layer cache evicts stages throughout the run.
  const indexes=process.argv.includes('--all')?Array.from({length:total.stages},(_,i)=>i):[0,1,2,3];
  const wet=[],climates={};
  for(const i of indexes){
    const row=await page.evaluate(async({i,record})=>{
      const stage=g.stages[i];
      await CQC_STAGE_LAYERS.preload(stage);
      const status=CQC_STAGE_LAYERS.status(stage);
      if(status.state!=='ready')throw Error(JSON.stringify(status));
      s.stage=stage;
      const data={id:stage.id,name:stage.name};
      o.preset('classic');g.draw();
      const before=pixels();
      if(record)data.classic=view.toDataURL('image/webp',.92);
      o.preset('next');g.draw();
      data.diff=changes(before,pixels());
      if(record)data.next=view.toDataURL('image/webp',.92);
      data.backend=CQC_OPTIQUE.status().backend;
      const optics=CQC_OPTIQUE.status();
      data.wet=optics.wet;
      data.weather=optics.weather;
      data.hits=optics.cache.hits;
      if(optics.cache.bytes>optics.cache.maxBytes)throw Error('Pose cache overflow');
      data.errors=gls.map(gl=>gl.getError());
      data.match=snapshot()===initial;
      return data;
    },{i,record:Boolean(capture)&&i<4});
    if(capture&&i<4)for(const mode of ['classic','next']){
      await writeFile(join(capture,backend+'-'+i+'-'+mode+'.webp'),Buffer.from(row[mode].split(',')[1],'base64'));
      delete row[mode];
    }
    if(row.wet)wet.push(row.id);
    assert.ok(row.hits>0);
    (climates[row.weather]??=[]).push(row.id);
    console.log(i,row.id,row.name,row.diff);
    assert.equal(row.backend,backend);
    assert.ok(row.diff>1000&&row.match&&row.errors.every(e=>!e),row.id);
  }
  assert.ok(wet.includes('tanker_deck')&&!wet.includes('flower_field'));
  console.log('Wet floors',wet.length,wet.join(', '));
  console.log('Weather',JSON.stringify(climates));
  assert.ok(climates.rain.includes('tanker_deck')&&climates.snow.includes('shadow_heliport'));
  assert.deepEqual(errors,[]);
  console.log('OK',backend,indexes.length);
}finally{
  await browser.close();
  server.close();
}
