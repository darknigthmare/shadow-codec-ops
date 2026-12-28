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
 // Check the weather pass independently of any changes to the light map.
 // Reuse a real, shaded sprite, including fractional positions and crops.
 const weather=await p.evaluate(async()=>{
   const sprite=new Image();
   sprite.src='../assets/combat-sprites/oc__parallaxe/right-idle-walk-guard-v1.png';
   await sprite.decode();
   const make=()=>{
     const c=document.createElement('canvas');c.width=1280;c.height=720;
     return c.getContext('2d',{willReadFrequently:true});
   };
   const lit=make(),layer=make(),types=['rain','storm','spray','snow','dust','sand','embers','ash','mist','fog','petals'];
   const light={sx:.37,sy:.2,tint:[.5,.7,.8],sunlight:[.86,.8,1]};
   let pixels=0,delta=0,peak=0,opacity=0,checked=0,full=0,trimmed=0;
   const fill=layer.fillRect.bind(layer);
   for(const [x,vx,quality] of [[526.7,6,2],[422,-10,1],[9.2,0,2],[1259,-7,2]]){
     const actor={x,y:568,height:270,width:160,actor:{vx},view:{zoom:.95},state:{frame:552}};
     const o={adaptive:true,materials:true,weather:true,quality};
     lit.clearRect(0,0,1280,720);
     lit.drawImage(sprite,85,0,240,369,x-81.5,294.5,177,273.5);
     const bounds=CQC_OPTIQUE_MATIERES.shade(lit,actor,light,o);
     if(!bounds)throw Error('Missing weather coverage');
     const start=Math.max(0,Math.floor(x-132)),width=Math.min(1280-start,264);
     for(const weather of types){
       const draw=box=>{
         layer.clearRect(0,0,1280,720);layer.drawImage(lit.canvas,0,0);
         layer.fillRect=(a,b,w,h)=>{if(box)trimmed+=w*h;else full+=w*h;fill(a,b,w,h);};
         CQC_OPTIQUE_METEO.paint(layer,actor,{weather,wet:true},o,box);
         return layer.getImageData(start,270,width,330).data;
       };
       const a=draw(),b=draw(bounds);
       for(let i=0;i<a.length;i+=4){
         if(a[i+3]!==b[i+3])opacity++;
         for(let j=i;j<i+3;j++){
           const d=Math.abs(a[j]-b[j])*a[i+3]/255;
           delta+=d;peak=Math.max(peak,d);
         }
       }
       checked++;pixels+=a.length/4;
     }
   }
   return {pixels,checked,opacity,mean:delta/(3*pixels),peak,ratio:trimmed/full};
 });
 assert.equal(weather.checked,44);assert.equal(weather.opacity,0);
 // Include the first draw. Moving a gradient between CPU and accelerated
 // Canvas may round colours differently. Bound both the mean and worst
 // premultiplied channel, without allowing even one alpha value to change.
 assert.ok(weather.mean<(gpu?.005:.0003)&&weather.peak<=3&&weather.ratio<.35,JSON.stringify(weather));
 console.log('Weather masks',weather);
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
