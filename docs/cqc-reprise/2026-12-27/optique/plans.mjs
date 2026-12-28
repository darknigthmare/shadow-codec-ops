// Exercise the decoded planes twice with and without the still-camera pass.
// Moving layers and foreground weather must keep tracking the simulation.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.env.CQC_CAPTURE;
const all=process.argv.includes('--all');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(75000);
  await page.route(/^https:/,route=>route.abort());
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.addScriptTag({url:base+'originals/veilbreak/stage-layers.js'});
  const total=await page.evaluate(async base=>{
    const g=__CQC055Versus,api=CQC_OPTIQUE;
    const vb=(await (await fetch(base+'data/veilbreak-content.json')).json()).stages;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const layers=CQC_STAGE_LAYERS;
    let on=true,motion=true;
    window.CQC_OPTIQUE={...api,stillBackground(...args){return on&&api.stillBackground(...args);}};
    window.VeilbreakFX={reducedMotion:()=>!motion};
    const targets=[1,.75,.5].map(ratio=>{
      const c=document.createElement('canvas');
      c.width=1280*ratio;c.height=720*ratio;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.scale(ratio,ratio);return ctx;
    });
    function read(ctx){
      return new Uint32Array(ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data.buffer);
    }
    const before=()=>api.status().background;
    window.testStage=async i=>{
      const versus=i<g.stages.length;
      const stage=versus?g.stages[i]:vb[i-g.stages.length];
      let planes;
      if(versus){
        await layers.preload(stage);
        if(layers.status(stage).state!=='ready')throw Error('Missing stage '+stage.id);
      }else{
        planes=await VeilbreakLayers.load(stage,async path=>{
          const image=new Image();image.src=base+path;await image.decode();return {image};
        });
        if(!planes)throw Error('Missing planes '+stage.id);
      }
      const art=versus&&CQC_STAGE_LAYER_DATA.stages.find(row=>row.id===stage.id);
      const moving=art?art.layers.findIndex(l=>l.phase==='background'&&
        (l.motion||l.railScroll||l.localLuminance?.enabled)):0;
      const result={id:stage.id,versus,pairs:0,stationary:0,moving:0,changed:0,bytes:0,
        fixed:!versus?0:(moving<0?art.layers.length:moving)};
      function paint(ctx,t,camera,zoom){
        ctx.clearRect(0,0,1280,720);
        if(versus){
          const view={fight:true,preview:false,time:t/60,camera,zoom,motion};
          if(!layers.drawBackground(ctx,stage,view)||!layers.drawForeground(ctx,stage,view))
            throw Error('Unpaired stage '+stage.id);
        }else{
          VeilbreakLayers.draw(ctx,planes,t,false);
          VeilbreakLayers.draw(ctx,planes,t,true);
        }
      }
      for(const [tier,ctx] of targets.entries()){
        for(motion of [false,true]){
          const camera=tier===1?-71.25:0,zoom=tier===2?.785:1.04;
          const start=before().copies;
          let earlier;
          on=true;
          for(let j=0;j<3;j++)paint(ctx,100+j,camera,zoom);
          for(const [t,x,z] of [[104,camera,zoom],[288,camera,zoom],[301,camera+74.5,.9]]){
            on=false;paint(ctx,t,x,z);const reference=read(ctx);
            on=true;const copies=before().copies;
            paint(ctx,t,x,z);const rendered=read(ctx);
            const first=reference.findIndex((v,j)=>v!==rendered[j]);
            if(first!==-1)throw Error(JSON.stringify({id:stage.id,tier,t,motion,first,a:reference[first],b:rendered[first]}));
            if(motion&&t===104)earlier=rendered;
            if(motion&&t===288&&earlier.some((v,j)=>v!==rendered[j]))result.changed++;
            if(t===301&&versus&&before().copies!==copies)throw Error('Stale camera '+stage.id);
            result.pairs++;result.bytes=Math.max(result.bytes,before().bytes);
          }
          const copies=before().copies-start;
          if(motion)result.moving+=copies;
          else result.stationary+=copies;
        }
      }
      return result;
    };
    return [g.stages.length,vb.length];
  },base);
  const [vs,vb]=total;
  assert.equal(vs,141);assert.equal(vb,20);
  for(const i of all?Array.from({length:vs+vb},(_,i)=>i):[0,1,3,7,23,42,43,77,125,140,vs,vs+6,vs+19]){
    const row=await page.evaluate(i=>testStage(i),i);
    assert.ok(row.stationary>0);
    assert.equal(row.moving>0,row.fixed>0,row.id);
    assert.ok(row.bytes<=1280*720*4);
    rows.push(row);
    if(i%10===0||!all)console.log(i,row.id,row.stationary,row.moving);
  }
  assert.deepEqual(errors,[]);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.ok(rows.every(r=>r.pairs===18));
  console.log('stages',rows.length,'eligible',rows.filter(r=>r.stationary).length,'still while animated',rows.filter(r=>r.moving).length);
  if(capture)await writeFile(join(capture,all?'plans.json':'plans-extrait.json'),JSON.stringify(rows,null,1));
}finally{await browser.close();server.close()}
