// Compare the whole duel before and after each painting reuse. Count real
// WebGL uploads, including the shadow mask which must remain live.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const capture=process.env.CQC_CAPTURE;
const gpu=process.argv.includes('--gpu');
const constrained=process.argv.includes('--sans-ciel');
assert.ok(!constrained||gpu);
const args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(95000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https:/,route=>route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(async ({gpu,constrained})=>{
    const game=__CQC055Versus,id='oc__parallaxe',api=CQC_OPTIQUE;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const c=document.createElement('canvas'),canvas=document.getElementById('game');
    c.width=canvas.width;c.height=canvas.height;
    const g=c.getContext('2d',{willReadFrequently:true});
    let tier=0,on=true,uploads=0,masks=0,gl,changes={},blits=0;
    window.CQC_OPTIQUE={...api,adapt:o=>({...o,...changes,quality:tier}),stillBackground(...args){
      return on&&api.stillBackground(...args);
    }};
    if(gpu){
      const proto=WebGL2RenderingContext.prototype,upload=proto.texSubImage2D;
      const blit=proto.blitFramebuffer,status=proto.checkFramebufferStatus;
      proto.blitFramebuffer=function(...args){blits++;return blit.apply(this,args);};
      if(constrained)proto.checkFramebufferStatus=function(target){
        if(this.getFramebufferAttachmentParameter(target,this.DEPTH_ATTACHMENT,
          this.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)===this.NONE)return this.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
        return status.call(this,target);
      };
      proto.texSubImage2D=function(...args){
        const src=args.at(-1);
        if(src instanceof HTMLCanvasElement&&args.length===7){
          if(src.width===640&&src.height===284){masks++;gl=this;}
          if(src.width===1280-tier*320&&src.height===720-tier*180)uploads++;
        }
        return upload.apply(this,args);
      };
    }
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Missing duel');
    game.pause(true);CQC_OPTIQUE_OPTIONS.preset('next');
    await CQC_DEGATS_DECOR.preload?.();
    const s=game.getState();
    function draw(enabled){
      on=enabled;uploads=0;masks=0;blits=0;
      const before=api.status().background;
      game.draw();
      const {backend,background}=api.status();
      g.clearRect(0,0,c.width,c.height);g.drawImage(canvas,0,0);
      const pixels=new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer);
      if(pixels.some(v=>(v>>>24)!==255))throw Error('Incomplete screen');
      return {uploads,masks,backend,blits,sky:background.skyReuses-before.skyReuses,bytes:background.skyBytes,
        copied:background.copies-before.copies,reused:background.textureReuses-before.textureReuses,pixels};
    }
    let history;
    window.scenario=(q,pose)=>{
      tier=q;
      game.engine.reset(s);s.phase='fight';s.phaseT=0;s.frame=170;
      const {a,b}=s;
      a.x=380;b.x=900;
      // Warm the camera with the actors in a different pose.
      for(let i=0;i<4;i++){s.frame++;draw(true);}
      s.frame+=33;
      if(pose==='pas'){a.x+=51;b.x-=51;a.vx=4;b.vx=-3;}
      if(pose==='saut')a.y-=138;
      if(pose==='garde')b.block=true;
      if(pose==='impact'){
        a.flash=3;s.fx=[{kind:'blast',x:a.x+67,y:a.y-76,tag:'explosive',max:26,t:20}];
      }
      if(pose==='travelling'){b.x+=85;a.x+=85;}
      if(pose==='zoom'){a.x-=175;b.x+=175;}
      const actual=draw(true);
      const ref=draw(false);
      const first=ref.pixels.findIndex((v,i)=>actual.pixels[i]!==v);
      if(first!==-1)throw Error(JSON.stringify({q,pose,first,got:actual.pixels[first],expected:ref.pixels[first]}));
      // A raw render replaced the cached texture. The next frame uploads it
      // again even if lens and resolution did not change.
      const back=draw(true);
      if(back.pixels.some((v,i)=>ref.pixels[i]!==v))throw Error('Stale '+pose);
      const {pixels,...result}=actual;
      history=result;
      return {...result,pose,q,reference:ref.uploads,refresh:back.uploads,pixels:pixels.length};
    };
    window.toggleLights=key=>{
      // Changing only one lighting switch retains the raw painting but
      // must always replace the already shaded sky. Then move both actors.
      changes={};
      tier=1;
      game.engine.reset(s);s.phase='fight';s.phaseT=0;s.frame=170;
      s.a.x=380;s.b.x=900;
      for(let i=0;i<4;i++)draw(true);
      changes={[key]:false};
      const changed=draw(true);
      s.a.x+=50;s.b.x-=50;s.frame++;
      const stable=draw(true),direct=draw(false);
      if(stable.pixels.some((v,i)=>direct.pixels[i]!==v))throw Error('Stale '+key);
      changes={};
      return {key,raw:changed.reused,first:changed.sky,second:stable.sky,masks:stable.masks,backend:stable.backend};
    };
    window.restore=async()=>{
      const ext=gl?.getExtension('WEBGL_lose_context');
      if(!ext||!history)throw Error('Missing GL context');
      const event=type=>new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Timeout '+type)),12000);
        gl.canvas.addEventListener(type,()=>{
          clearTimeout(timer);
          // Return to the browser first. Restoring during dispatch of the
          // contextlost event is invalid even after preventDefault().
          raf(()=>resolve());
        },{once:true});
      });
      const lost=event('webglcontextlost');ext.loseContext();await lost;
      const fallback=draw(true).backend;
      const live=event('webglcontextrestored');ext.restoreContext();await live;
      const {uploads,reused,backend}=draw(true);
      return {fallback,uploads,reused,backend};
    };
  },{gpu,constrained});
  for(const q of [2,1,0])for(const pose of ['pas','garde','saut','impact','travelling','zoom','repos']){
    const row=await page.evaluate(([q,pose])=>scenario(q,pose),[q,pose]);
    console.log(JSON.stringify(row));
    assert.equal(row.pixels,1280*720);
    assert.equal(row.backend,gpu?'webgl2':'canvas2d');
    assert.equal(row.copied,['travelling','zoom'].includes(pose)?0:1);
    assert.equal(row.reused,gpu?row.copied:0);
    const eligible=gpu&&!constrained&&q<2;
    assert.equal(row.sky,eligible?row.reused:0);
    assert.equal(row.blits,eligible?row.copied:0);
    assert.equal(row.bytes,eligible?1280*720*4:0);
    if(gpu){
      assert.equal(row.uploads,1-row.reused);
      assert.equal(row.masks,1);
      assert.equal(row.reference,1);
      assert.equal(row.refresh,1);
    }
    rows.push(row);
  }
  if(gpu){
    for(const key of ['lighting','atmosphere','rays','filmic','shadows']){
      const result=await page.evaluate(key=>toggleLights(key),key);
      assert.deepEqual(result,{key,raw:1,first:0,second:constrained?0:1,masks:key==='shadows'?0:1,backend:'webgl2'});
      console.log('switch',key,result.second);
    }
    const recovery=await page.evaluate(()=>restore());
    assert.deepEqual(recovery,{fallback:'canvas2d',uploads:1,reused:0,backend:'webgl2'});
    console.log('recovery',recovery);
  }
  assert.deepEqual(errors,[]);
  if(capture)await writeFile(join(capture,constrained?'textures-limite.json':gpu?'textures-gl.json':'textures-2d.json'),JSON.stringify(rows,null,1));
}finally{await browser.close();server.close()}
