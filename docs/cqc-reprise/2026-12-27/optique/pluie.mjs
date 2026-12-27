import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const gpu=process.argv.includes('--gpu');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu']});
try {
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];p.on('pageerror',err=>errors.push(err.message));
 p.setDefaultTimeout(95000);
 await p.route('https://**',r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
 const {shot,shards,...result}=await p.evaluate(async()=>{
   const g=__CQC055Versus,o=CQC_OPTIQUE_OPTIONS,id='oc__parallaxe';
   g.select(id,id);
   if(!await g.start(id,id,3,'local'))throw Error('Missing stage');
   g.pause(true);
   const s=g.getState(),canvas=document.getElementById('game');
   s.frame=88;s.phase='fight';s.phaseT=0;
   s.a.vx=5;s.a.y=568;s.b.y=425;s.b.vx=-3;
   s.fx=[{t:14,max:24,kind:'blast',tag:'explosive',x:600,y:546}];
   const state=()=>JSON.stringify([s.frame,s.phase,s.a.x,s.a.y,s.b.x,s.b.y,s.timer,s.fx,s.a.life,s.b.life]);
   // Read a copy. Reading the game canvas repeatedly can migrate the entire
   // stage to the software rasterizer between the two classic captures.
   const copy=document.createElement('canvas');copy.width=1280;copy.height=720;
   const dest=copy.getContext('2d',{willReadFrequently:true});
   const old=state(),before=()=>{
     dest.drawImage(canvas,0,0);
     return new Uint32Array(dest.getImageData(0,0,1280,720).data.buffer);
   };
   const draw=()=>{g.draw();return before();};
   const diff=(a,b)=>a.reduce((n,x,i)=>n+(x===b[i]?0:1),0);
   o.preset('classic');const classic=draw();
   o.set({reflections:true,weather:true});draw();const a=draw();
   const status=CQC_OPTIQUE.status(),shot=copy.toDataURL('image/webp',.85).split(',')[1];
   const same=diff(a,draw());
   s.frame+=8;draw();s.frame-=8;const rewind=diff(a,draw());
   o.set({reflections:true,weather:false});const b=draw();
   const off=CQC_OPTIQUE.status().water;
   o.preset('classic');const restored=diff(classic,draw());
   const oldState=old===state();
   o.set({reflections:true,weather:true,sceneryDamage:true});
   const damage=CQC_DEGATS_DECOR;
   s.frame=200;s.fx=[{t:24,max:24,kind:'blast',tag:'explosive',x:873,y:530}];
   damage.record(s);
   s.frame+=23;s.fx=[];damage.record(s);
   const broken=damage.status(s).broken;
   draw();
   const debris=CQC_OPTIQUE.status().water.debris;
   const shards=copy.toDataURL('image/webp',.9).split(',')[1];
   o.set({reflections:true,weather:true,sceneryDamage:false});draw();
   const clean=CQC_OPTIQUE.status().water.debris;
   return {oldState,status:status.water,weather:status.weather,same,rewind,off,restored,broken,debris,clean,shards,
     floor:diff(a.subarray(568*1280),b.subarray(568*1280)),shot};
 });
 console.log(result);
 if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'pluie.webp'),Buffer.from(shot,'base64'));
 if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'embruns.webp'),Buffer.from(shards,'base64'));
 assert.ok(result.broken>=2&&result.debris>0);
 assert.equal(result.clean,0);
 assert.ok(result.status.pools>0&&result.status.rain>0&&result.floor>1000);
 assert.equal(result.status.steps,3);assert.equal(result.status.impacts,1);
 assert.equal(result.off,null);assert.ok(result.oldState);
 assert.equal(result.same+result.rewind+result.restored,0);
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
