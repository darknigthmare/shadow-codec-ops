// CPU lighting only. Compare every output pixel against the previous shader
// before measuring it. Asset decoding, posing and verification are not timed.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const reference='96e83c1d0da5e89d7089ca7fb29e80091865afa7';
const file='public/cqc/src/cqc-optique-matieres.js';
const before=execFileSync('git',['show',reference+':'+file],{encoding:'utf8'});
const after=readFileSync(file,'utf8');
const surfaces=readFileSync('public/cqc/src/cqc-optique-surfaces.js','utf8');
const roster=JSON.parse(readFileSync('public/cqc/data/veilbreak-content.json','utf8'));
const actors=[roster.fighters.find(f=>f.id==='vb_latch'),roster.bosses.find(f=>f.id==='vb_boss_drydock_goliath')]
  .map(({uid,id,visual,sprite})=>({uid,id,visual,sprite}));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage();
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url===base)return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    return url.startsWith(base)?route.continue():route.abort();
  });
  await page.goto(base);
  const result=await page.evaluate(async({before,after,surfaces,actors})=>{
    const W=1280,H=720;
    (0,eval)(surfaces);
    const load=source=>{(0,eval)(source);return CQC_OPTIQUE_MATIERES;};
    const engines=[load(before),load(after)];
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
      const opts={quality,materials:kind!=='flat',reflections:kind!=='dry',
        subsurface:kind!=='opaque',sceneryDamage:true};
      const lights=actors.map((_,i)=>({x:330+i*550+74*Math.sin(n*.76),y:420+16*Math.cos(n*.5),
        color:[1,.28,.05],radius:206,intensity:.92}));
      reflectors=kind==='reflector'?lights:[];
      return {scene,opts,lights:kind==='direct'?lights:[],kind,n};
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
      const api=engines[engine],start=performance.now();
      api.shade(layer,actor,scene,opts,lights);
      return performance.now()-start;
    }
    const cases=['still','still','translation','subpixel','cropped','turn','pose','pose',
      'still','probe','probe','sun','palette','tint','tint','flat','dry','opaque',
      'direct','direct','reflector','reflector','still','still'];
    const pixels=c=>new Uint32Array(c.getImageData(0,0,W,H).data.buffer);
    let total=0,delta=0,checks=0,skin=0;
    const errors=[];
    for(const quality of [0,1,2])for(const [n,kind] of cases.entries()){
      const env=conditions(kind,n,quality);
      for(const i of [0,1]){
        const count=engines[1].status().relit;
        render(0,i,env);render(1,i,env);
        const a=pixels(layers[0]),b=pixels(layers[1]);
        const actual=engines[1].status(),expected=engines[0].status();
        if(actual.skinPixels!==expected.skinPixels)throw Error('skin coverage changed');
        skin=Math.max(skin,actual.skinPixels);
        if(n===1&&actual.relit!==count+1)throw Error('cache miss on identical frame');
        if(['direct','reflector','probe','translation'].includes(kind)&&actual.relit!==count)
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
    for(const kind of ['still','pose','translation','probe','direct','reflector']){
      const ms=[[],[]],start=engines[1].status().relit;
      // Alternate order per block. Three warm-up blocks precede nine samples.
      for(let block=0;block<12;block++)for(const engine of block%2?[1,0]:[0,1]){
        let spent=0;
        for(let n=0;n<6;n++){
          const env=conditions(kind,block*6+n,0);
          spent+=render(engine,0,env)+render(engine,1,env);
        }
        if(block>=3)ms[engine].push(spent/6);
      }
      const [oldMs,newMs]=ms.map(values=>values.sort((a,b)=>a-b)[4]);
      timings.push({kind,oldMs,newMs,relit:engines[1].status().relit-start});
    }
    return {checks,total,delta,skin,errors,timings,cache:engines[1].status()};
  },{before,after,surfaces,actors});
  console.log(JSON.stringify({reference,...result}));
  assert.deepEqual(result.errors,[]);
  assert.equal(result.delta,0);
  assert.equal(result.checks,144);
  assert.equal(result.total,132710400);
  assert.ok(result.skin>0);
  assert.ok(result.timings[0].relit>=140);
}finally{
  await browser.close();
  server.close();
}
