import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

// Compare each shader to the reference CPU renderer before presentation.
// controle.mjs separately exercises all contexts together in a Versus round.
const gpu=!process.argv.includes('--canvas');
const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu']
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(base+'materials-test.html',route=>route.fulfill({
    contentType:'text/html',body:'<canvas width="640" height="360"></canvas>'
  }));
  await page.goto(base+'materials-test.html');
  for(const name of ['surfaces','gpu','matieres'])await page.addScriptTag({url:base+'src/cqc-optique-'+name+'.js'});
  const report=await page.evaluate(async gpu=>{
    const api=CQC_OPTIQUE_MATIERES,shader=CQC_OPTIQUE_GPU;
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){
      const ctx=get.apply(this,args);
      if(this.dataset.cqcMaterials&&ctx)window.materialGL=ctx;
      return ctx;
    };
    const screen=document.querySelector('canvas'),ctx=screen.getContext('2d',{willReadFrequently:true});
    const environment=Uint8ClampedArray.from({length:32*14*4},(_,i)=>
      [32+(i>>2)%32*6,211-Math.floor(i/128)*11,104+(i>>2)%32*2,255][i%4]);
    const scene={sx:.1,sy:.2,tint:[.8,.85,.9],sunlight:[1,.8,.65],environment};
    const lights=Array.from({length:6},(_,i)=>({
      x:182+i*56,y:125+i*12,radius:103,color:i%2?[.35,.72,1]:[1,.49,.09],intensity:.65
    }));
    const all={materials:true,reflections:true,subsurface:true};
    const tests=[
      {file:'poses/vb_latch',uid:'vb_latch',source:[66,7,488,784],width:143,height:230},
      {file:'bosses/vb_boss_rail_warden',uid:'vb_boss_rail_warden',source:[0,0,1881,836],width:417,height:185,machine:true}
    ];
    const results=[];
    for(const entry of tests){
      const sprite=new Image();
      sprite.src='originals/veilbreak/assets/'+entry.file+'.png';
      await sprite.decode();
      const {width:w,height:h,machine=false,uid}=entry,x=320-(w>>1),y=300-h;
      const actor={x:320,y:300,width:w,height:h,face:1,machine,fighter:{uid}};
      ctx.clearRect(0,0,640,360);
      ctx.drawImage(sprite,...entry.source,x,y,w,h);
      const fixture=ctx.getImageData(x,y,w,h);
      function render(enabled,options,lights,pose='idle'){
        ctx.putImageData(fixture,x,y);
        api.shade(ctx,{...actor,pose},scene,{...options,gpuMaterials:enabled},lights);
        return ctx.getImageData(x,y,w,h).data;
      }
      // A WebGL source may move Chromium's 2D context to a different
      // backing store. Warm up before comparing two reads of one fixture.
      render(true,all,lights);
      const warm=shader.status();
      let comparisons=0,changed=0,maxDelta=0,alphaErrors=0;
      for(const quality of [0,1,2]){
        for(const [options,local] of [[{materials:true},[]],[{reflections:true},[]],[{},lights],[all,lights],
          ...(machine?[]:[[{subsurface:true},[]]])]){
          const settings={...options,quality};
          const cpu=render(false,settings,local);
          if(shader.status().backend!=='canvas2d')throw Error('Acceleration not disabled');
          const gl=render(true,settings,local),status=shader.status();
          if(status.error||status.backend!==(gpu?'webgl2':'canvas2d'))throw Error(JSON.stringify(status));
          if(status.quality!==quality)throw Error('Wrong quality');
          if(gpu&&status.passes!==(settings.subsurface&&!machine?2:1))throw Error('Wrong pass count');
          for(let n=0;n<gl.length;n+=4){
            if(gl[n+3]!==fixture.data[n+3]||gl[n+3]!==cpu[n+3])alphaErrors++;
            // Compare visible (premultiplied) channels at translucent edges.
            for(let c=0;c<3;c++){
              maxDelta=Math.max(maxDelta,Math.abs(gl[n+c]-cpu[n+c])*gl[n+3]/255);
              if(gl[n+c]!==fixture.data[n+c])changed++;
            }
          }
          comparisons++;
        }
      }
      const end=shader.status();
      if(gpu&&end.uploads>warm.uploads+1)throw Error('Unchanged masks uploaded for lighting changes');
      results.push({uid,comparisons,maxDelta,alphaErrors,changed,end});
      window.drawTest=pose=>render(true,all,lights,pose);
    }
    for(let i=0;i<15;i++)drawTest('pose'+i);
    return {results,cache:api.status(),status:shader.status(),glError:window.materialGL?.getError()||0};
  },gpu);
  for(const row of report.results){
    assert.equal(row.alphaErrors,0);
    assert.ok(row.changed>1000);
    assert.ok(row.maxDelta<=1.05,JSON.stringify(row));
  }
  assert.equal(report.glError,0);
  assert.equal(report.status.entries,gpu?report.cache.entries:0);
  assert.ok(report.cache.evictions>0);
  if(gpu){
    await page.evaluate(()=>{
      window.lose=materialGL.getExtension('WEBGL_lose_context');
      lose.loseContext();
    });
    await page.waitForFunction(()=>CQC_OPTIQUE_GPU.status().lost);
    const sample=()=>page.evaluate(()=>{
      drawTest('pose14');
      return CQC_OPTIQUE_GPU.status();
    });
    const lost=await sample();
    assert.equal(lost.backend,'canvas2d');
    assert.equal(lost.entries,0);
    await page.evaluate(()=>lose.restoreContext());
    await page.waitForFunction(()=>!CQC_OPTIQUE_GPU.status().lost);
    const resumed=await sample();
    assert.equal(resumed.backend,'webgl2');
    assert.equal(resumed.uploads,lost.uploads+1);
    assert.equal(resumed.entries,1);
  }
  assert.deepEqual(errors,[]);
  console.log(report.status.backend,report.results.map(({uid,comparisons,maxDelta,alphaErrors})=>
    ({uid,comparisons,maxDelta,alphaErrors})),report.status);
}finally{
  await browser.close();
  server.close();
}
