import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

// Force each quality on the same paused shot. The governor's thresholds are
// tested separately without depending on the machine running the browser.
const gpu=!process.argv.includes('--canvas');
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
  const data=await page.evaluate(async()=>{
    const game=__CQC055Versus,preferences=CQC_OPTIQUE_OPTIONS,api=CQC_OPTIQUE,id='oc__parallaxe';
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Start failed');
    game.pause(true);
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const state=game.getState();
    state.phase='fight';state.frame=88;state.phaseT=0;
    const zone=()=>JSON.stringify([state.a.x,state.a.y,state.a.life,state.b.x,state.b.y,state.b.life,state.frame,state.timer]);
    const before=zone(),canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
    const read=()=>ctx.getImageData(0,0,1,1);
    const taps=[],viewport=WebGL2RenderingContext.prototype.viewport;
    WebGL2RenderingContext.prototype.viewport=function(x,y,w,h){
      if(h!==284&&!this.canvas.dataset?.cqcMaterials)taps.push([w,h]);
      return viewport.call(this,x,y,w,h);
    };
    const medians=[],corners=[],samples=[[],[],[]],frames=[];
    let shot;
    let level=0;
    const size=c=>[c.canvas.width,c.canvas.height];
    const layers=window.CQC_STAGE_LAYERS;
    window.CQC_STAGE_LAYERS={...layers,
      drawForeground(c,...args){
        if(shot)shot.front=size(c);
        return layers.drawForeground(c,...args);
      }
    };
    window.CQC_OPTIQUE={...api,adapt:o=>({...o,quality:level}),
      backdrop(c,o){
        const bg=api.backdrop(c,o);
        if(shot)shot.back=size(bg);
        return bg;
      },
      place(c,layer,f,info){
        if(shot){
          const {width:w,height:h}=layer.canvas;
          const a=layer.getImageData(0,0,w,h).data;
          let opaque=0,hash=0;
          for(let k=3;k<a.length;k+=4)if(a[k]){opaque++;hash=Math.imul(hash^a[k]^k,16777619);}
          shot.actors.push({size:size(layer),opaque,hash});
        }
        return api.place(c,layer,f,info);
      }
    };
    preferences.preset('next');
    const saved=localStorage.getItem('cqc-optique-v1');
    const run=q=>{
      level=q;const start=performance.now();
      game.draw();read();return performance.now()-start;
    };
    // Chromium can promote the 2D layer when it receives its first WebGL
    // texture. Prime it at full resolution, then compare the same frozen
    // actors exactly, including the return from the lightest tier.
    run(0);taps.length=0;
    for(const i of [0,1,2,0]){
      frames.push(shot={actors:[]});
      run(i);
      shot=null;
      corners.push([[2,100],[1276,110],[3,717],[1276,717]].map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data)));
    }
    for(let i=0;i<9;i++)for(let j=0;j<3;j++){
      const q=(j+i)%3;
      samples[q].push(run(q));
    }
    for(const times of samples)medians.push(Math.round(times.sort((a,b)=>a-b)[4]*10)/10);
    const status=api.status(),stable=zone()===before&&saved===localStorage.getItem('cqc-optique-v1');
    window.CQC_OPTIQUE=api;
    window.CQC_STAGE_LAYERS=layers;
    WebGL2RenderingContext.prototype.viewport=viewport;
    return {medians,taps:taps.slice(0,4),frames,corners,stable,status};
  });
  assert.deepEqual(errors,[]);
  assert.equal(data.status.backend,gpu?'webgl2':'canvas2d');
  assert.equal(data.status.weather,'rain');
  assert.equal(data.stable,true);
  assert.ok(data.status.cache.hits>=50&&data.status.cache.bytes<=data.status.cache.maxBytes);
  const tiers=[[1280,720],[960,540],[640,360],[1280,720]];
  if(gpu)assert.deepEqual(data.taps,tiers);
  assert.deepEqual(data.frames.map(f=>f.back),tiers);
  for(const frame of data.frames){
    assert.deepEqual(frame.front,tiers[0]);
    assert.equal(frame.actors.length,2);
    for(const a of frame.actors){
      assert.deepEqual(a.size,tiers[0]);assert.ok(a.opaque>500);
    }
    assert.deepEqual(frame.actors,data.frames[0].actors);
  }
  for(const row of data.corners)for(const [r,g,b,a] of row)assert.ok(a===255&&r+g+b>0);
  await page.locator('#optiquePause').click();
  const panel=page.locator('#optiqueDialog');
  assert.equal(await panel.locator('[data-optique]').count(),19);
  for(const name of ['adaptive','weather','subsurface','damage','volumes','occlusion','sceneryDamage','accessories','gpuMaterials']){
    await panel.locator('[data-optique='+name+']').uncheck();
  }
  await panel.locator('[type=submit]').click();
  assert.ok(await page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem('cqc-optique-v1'));
    return CQC_OPTIQUE_OPTIONS.profile()==='custom'&&Object.values(saved).filter(Boolean).length===10&&
      !saved.weather&&!saved.damage&&!saved.subsurface&&!saved.adaptive;
  }));
  assert.deepEqual(errors,[]);
  console.log(data.status.backend,'median ms',data.medians,'cache',data.status.cache);
}finally{
  await browser.close();
  server.close();
}
