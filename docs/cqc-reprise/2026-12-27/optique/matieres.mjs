// CPU or WebGL2 material lighting only. Compare every output pixel against the previous shader
// before measuring it. Asset decoding, posing and verification are not timed.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const reference='ac0dffe7c249f7783013c2061570abb933cc38be';
const file='public/cqc/src/cqc-optique-matieres.js';
const before=execFileSync('git',['show',reference+':'+file],{encoding:'utf8'});
const after=readFileSync(file,'utf8');
const webgl=process.argv.includes('--webgl'),mobile=process.argv.includes('--mobile');
const gpu=readFileSync('public/cqc/src/cqc-optique-gpu.js','utf8');
const surfaces=readFileSync('public/cqc/src/cqc-optique-surfaces.js','utf8');
const roster=JSON.parse(readFileSync('public/cqc/data/veilbreak-content.json','utf8'));
const actors=[roster.fighters.find(f=>f.id==='vb_latch'),roster.bosses.find(f=>f.id==='vb_boss_drydock_goliath')]
  .map(({uid,id,visual,sprite})=>({uid,id,visual,sprite}));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:webgl?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl']});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2}:
    {viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url===base)return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    return url.startsWith(base)?route.continue():route.abort();
  });
  await page.goto(base);
  const result=await page.evaluate(async({before,after,surfaces,actors,webgl,gpu,mobile})=>{
    const W=1280,H=720;
    (0,eval)(surfaces);
    const load=source=>{(0,eval)(source);return CQC_OPTIQUE_MATIERES;};
    const engines=[load(before),load(after)];
    const shaders=engines.map(()=>{(0,eval)(gpu);return CQC_OPTIQUE_GPU;});
    const layers=engines.map(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      return canvas.getContext('2d',{willReadFrequently:true});
    });
    const files=[...actors.map(a=>a.sprite),'originals/veilbreak/assets/elevation/vb_latch_1.png'];
    const art=await Promise.all(files.map(async file=>{
      const image=new Image();image.src=file;await image.decode();return image;
    }));
    const probe=new Uint8ClampedArray(32*14*4);
    let reflectors=[];
    window.CQC_DEGATS_DECOR={reflectors:()=>reflectors};
    function conditions(kind,n,quality){
      const offset=kind==='probe'?n*37:0;
      // The stage meter reuses a byte array. Mutating it in place catches
      // any accidental retention of the caller's buffer by the lighting cache.
      for(let j=0;j<probe.length;j+=4){
        probe[j]=(j*7+offset)%251;probe[j+1]=(j*3+offset)%233;
        probe[j+2]=(j*5+offset)%211;probe[j+3]=255;
      }
      const scene={sx:.37,sy:.11,sunlight:[1,.8,.57],tint:[.42,.51,.28],environment:probe};
      if(kind==='sun')scene.sx=.22+.03*n;
      if(kind==='palette')scene.sunlight=[.56,.9,1];
      if(kind==='tint'){scene.environment=null;scene.tint=[.26,.04*n,.7];}
      const opts={quality,gpuMaterials:true,materials:kind!=='flat',reflections:kind!=='dry',
        subsurface:kind!=='opaque',sceneryDamage:true};
      const lights=actors.map((_,i)=>({x:330+i*550+74*Math.sin(n*.76),y:420+16*Math.cos(n*.5),
        color:[1,.28,.05],radius:206,intensity:.92}));
      const salvo=Array.from({length:6},(_,i)=>({
        x:(n*17+i*225)%1280,y:377+100*Math.sin(n*.13+i*2.7),
        radius:i%2?45:85,intensity:.54,color:[.35,.72,1]
      }));
      reflectors=kind==='reflector'||kind==='mixed'?lights:[];
      let local=[];
      if(kind==='direct')local=lights;
      if(kind==='salvo'||kind==='mixed')local=salvo;
      if(kind==='far')local=salvo.map(l=>({...l,y:36}));
      if(kind==='edge')local=salvo.map((l,i)=>({...l,x:330+97*i+.001,y:425,radius:36.4}));
      return {scene,opts,lights:local,kind,n};
    }
    function render(engine,i,env){
      const {kind,n,scene,opts,lights}=env;
      const alternate=kind==='pose'&&n%2;
      const fighter=actors[i],image=alternate&&!i?art[2]:art[i];
      const face=(i?-1:1)*(kind==='turn'||(alternate&&i)?-1:1);
      const shift=kind==='translation'?n%21-10:kind==='subpixel'?.375:0;
      const x=kind==='cropped'?(i?1250:24):(i?880:330)+shift;
      const y=568+(kind==='translation'?n%7-3:0);
      const height=i?208:256,width=Math.round(height*image.width/image.height);
      const actor={x,y,width,height,face,machine:!!i,fighter,weapon:fighter.visual.weapon,
        pose:alternate?'action':'idle',state:{frame:n},view:{zoom:1}};
      const layer=layers[engine];
      layer.clearRect(0,0,W,H);
      layer.save();layer.translate(x,y);layer.scale(face,1);
      layer.drawImage(image,-Math.floor(width/2),-height,width,height);
      layer.restore();
      window.CQC_OPTIQUE_GPU=shaders[engine];
      const api=engines[engine],start=performance.now();
      api.shade(layer,actor,scene,opts,lights);
      // Synchronize queue completion before timing a WebGL submission.
      if(webgl)layer.getImageData(330,420,1,1);
      return performance.now()-start;
    }
    const cases=['still','still','translation','subpixel','cropped','turn','pose','pose',
      'still','probe','probe','sun','palette','tint','tint','flat','dry','opaque',
      'direct','direct','reflector','reflector','still','still','salvo','mixed',
      'far','far','edge','mixed','salvo','salvo'];
    const pixels=c=>new Uint32Array(c.getImageData(0,0,W,H).data.buffer);
    let total=0,delta=0,checks=0,skin=0;
    const errors=[];
    if(webgl)for(const e of [0,1])for(const i of [0,1])render(e,i,conditions('still',0,0));
    for(const quality of [0,1,2])for(const [n,kind] of cases.entries()){
      const env=conditions(kind,n,quality);
      for(const i of [0,1]){
        const count=engines[1].status().relit;
        render(0,i,env);render(1,i,env);
        const a=pixels(layers[0]),b=pixels(layers[1]);
        const actual=engines[1].status(),expected=engines[0].status();
        if(actual.skinPixels!==expected.skinPixels)throw Error('skin coverage changed');
        skin=Math.max(skin,actual.skinPixels);
        for(const shader of shaders){
          const state=shader.status();
          if(state.backend!==(webgl?'webgl2':'canvas2d')||state.error)throw Error(JSON.stringify(state));
        }
        if(!webgl&&n===1&&actual.relit!==count+1)throw Error('cache miss on identical frame');
        if(['direct','probe','translation'].includes(kind)&&actual.relit!==count)
          throw Error('stale lighting during '+kind);
        if(actual.bytes>actual.maxBytes||actual.entries>actual.maxEntries)throw Error('cache overflow');
        let changed=0,first;
        for(let k=0;k<a.length;k++)if(a[k]!==b[k]){
          if(!changed)first=[k%W,Math.floor(k/W),a[k],b[k]];
          changed++;
        }
        total+=a.length;delta+=changed;checks++;
        if(changed&&errors.length<8)errors.push({kind,n,i,quality,first,changed});
      }
    }
    const timings=[];
    const quality=mobile?2:0,rounds=webgl?3:6;
    for(const kind of ['direct','salvo','mixed','far','reflector']){
      const ms=[[],[]],start=engines[1].status();
      // Alternate order per block. Discard three warm-up blocks.
      for(let block=0;block<12;block++)for(const engine of block%2?[1,0]:[0,1]){
        let spent=0;
        for(let n=0;n<rounds;n++){
          const env=conditions(kind,block*rounds+n,quality);
          spent+=render(engine,0,env)+render(engine,1,env);
        }
        if(block>=3)ms[engine].push(spent/rounds);
      }
      const [oldMs,newMs]=ms.map(values=>values.sort((a,b)=>a-b)[4]);
      const end=engines[1].status();
      timings.push({kind,oldMs,newMs,relit:end.relit-start.relit,
        rejected:end.rejected-start.rejected,submitted:end.submitted-start.submitted});
    }
    return {checks,total,delta,skin,errors,timings,quality,backend:shaders[1].status(),cache:engines[1].status()};
  },{before,after,surfaces,actors,webgl,gpu,mobile});
  console.log(JSON.stringify({reference,webgl,mobile,...result}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(result.errors,[]);
  assert.equal(result.delta,0);
  assert.equal(result.checks,192);
  assert.equal(result.total,176947200);
  assert.ok(result.skin>0);
  const far=result.timings.find(t=>t.kind==='far');
  assert.equal(far.submitted,0);
  assert.ok(far.rejected>0);
  assert.ok(result.timings.find(t=>t.kind==='mixed').submitted>0);
  if(!webgl)assert.ok(far.relit>=140);
}finally{
  await browser.close();
  server.close();
}
