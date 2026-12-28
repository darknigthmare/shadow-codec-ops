import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

const gpu=!process.argv.includes('--canvas');
const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu']
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:80000});
  const result=await page.evaluate(async()=>{
    const game=__CQC055Versus,id='oc__parallaxe',decor=CQC_DEGATS_DECOR;
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Start failed');
    game.pause(true);
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const s=game.getState();
    s.phase='fight';s.phaseT=0;s.frame=120;s.a.x=435;s.b.x=845;
    const o=CQC_OPTIQUE_OPTIONS;
    o.preset('classic');o.set({sceneryDamage:true,reflections:true,gpuMaterials:true});
    const snapshot=()=>JSON.stringify([s.frame,s.phase,s.timer,s.fx,s.projectiles,s.traps,s.events,s.a.x,s.b.x,s.a.life,s.b.life]);
    // Capture the real pose layer before the HUD. Compare reflections with
    // and without that layer while leaving glints and the stage identical.
    let action,view;
    window.CQC_DEGATS_DECOR={...decor,draw(ctx,state,camera,opts,stage,lights,layer){
      action=layer;view=camera;
      decor.draw(ctx,state,camera,opts,stage,lights,layer);
    }};
    decor.record(s);game.draw();
    if(!action||!view)throw Error('Missing action layer');
    const canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const capture=layer=>{
      c.clearRect(0,0,1280,720);
      decor.draw(c,s,view,{reflections:true},s.stage,[],layer);
      return new Uint32Array(c.getImageData(0,0,1280,720).data.buffer);
    };
    const delta=(a,b)=>a.reduce((n,value,i)=>n+(value!==b[i]),0);
    // Let Chromium settle on one backing store after the first canvas copy.
    capture(action);
    const plain=capture(),mirror=capture(action),reflected={lens:0,metal:0};
    const lamp=decor.lamps(s,view)[0];
    for(let i=0;i<plain.length;i++)if(plain[i]!==mirror[i]){
      const x=i%1280,y=Math.floor(i/1280);
      if(Math.abs(x-lamp.x)<26*view.zoom&&Math.abs(y-lamp.y)<17*view.zoom)reflected.lens++;
      else if(x>640)reflected.metal++;
    }
    const start=()=>{
      s.frame=120;
      s.fx=[{kind:'blast',tag:'rocket',x:873,y:510,max:26,t:26}];
      const before=snapshot();
      decor.record(s);
      if(before!==snapshot())throw Error('Trigger changed simulation');
      s.fx=[];
    };
    start();
    const counts=[];
    let muted,firePixels;
    for(const elapsed of [0,6,19,20,39,40,120]){
      s.frame=120+elapsed;
      const before=snapshot();
      decor.record(s);game.draw();
      const status=decor.status(s);
      counts.push([elapsed,status.broken,status.pending,status.chained]);
      if(elapsed===6){
        muted=['noFlash','reducedMotion'].map(k=>decor.reflectors(s,{...view,[k]:true}).filter(l=>!l.lamp).length);
        firePixels=delta(plain,capture());
      }
      if(before!==snapshot())throw Error('Rendering changed simulation');
    }
    const settled=capture();
    s.frame=0;decor.record(s);start();s.frame=240;decor.record(s);
    const replayDiff=delta(settled,capture());
    // Ensure an extra reflection-only source can follow six direct sources.
    // Probe a flat steel panel close to the explosion at every quality.
    s.frame=0;decor.record(s);start();s.frame=126;decor.record(s);
    const pulse=decor.reflectors(s,view).find(l=>!l.lamp);
    const cx=Math.round(pulse.x),cy=Math.round(pulse.y);
    const actor={x:cx,y:cy+50,height:100,width:80,face:1,machine:true,state:s,view};
    const scene={sx:.1,sy:.2,tint:[.8,.85,.9],sunlight:[1,.8,.65]};
    const direct=Array.from({length:6},(_,i)=>({x:cx-40+i*10,y:cy-30,radius:90,color:[0,.1,.4],intensity:.12}));
    const panel=(quality,gpuMaterials,sceneryDamage)=>{
      c.clearRect(0,0,1280,720);c.fillStyle='#484a4b';c.fillRect(cx-40,cy-50,80,100);
      CQC_OPTIQUE_MATIERES.shade(c,actor,scene,{reflections:true,quality,gpuMaterials,sceneryDamage},direct);
      return c.getImageData(cx-40,cy-50,80,100).data;
    };
    let maxDelta=0,glint=0;
    for(let q=0;q<3;q++){
      const unlit=panel(q,false,false),cpu=panel(q,false,true),gl=panel(q,true,true);
      for(let i=0;i<gl.length;i++){
        maxDelta=Math.max(maxDelta,Math.abs(gl[i]-cpu[i]));
        glint+=unlit[i]!==cpu[i];
      }
    }
    return {reflected,counts,muted,firePixels,replayDiff,maxDelta,glint,shader:CQC_OPTIQUE_GPU.status()};
  });
  assert.deepEqual(errors,[]);
  console.log(result);
  assert.ok(result.reflected.lens>0&&result.reflected.metal>0);
  assert.deepEqual(result.counts,[[0,1,1,0],[6,1,1,0],[19,1,1,0],[20,2,1,1],[39,2,1,1],[40,3,0,2],[120,3,0,2]]);
  assert.deepEqual(result.muted,[0,0]);
  assert.ok(result.firePixels>1000);
  assert.equal(result.replayDiff,0);
  assert.equal(result.shader.backend,gpu?'webgl2':'canvas2d');
  assert.equal(result.shader.error,'');
  assert.ok(result.maxDelta<=1&&result.glint>0);
}finally{
  await browser.close();server.close();
}
