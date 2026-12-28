import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';
const file='public/cqc/src/cqc-optique-volume.js';
const before=execFileSync('git',['show','aaba7f34dd65bf582a04e58369de592e230a3751:'+file],{encoding:'utf8'}),after=fs.readFileSync(file,'utf8');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
try {
 const page=await browser.newPage();
 const test=await page.evaluate(async({before,after})=>{
 const w=1280,h=720;
 const env={sx:.32,sy:.091,density:.24,beam:.8,indoor:true,sunlight:[1,.8,.5]};
 const lamps=[{x:128,y:319,dx:1,dy:.42,color:[1,1,1]},{x:956,y:115,dx:-.38,dy:.78,color:[.35,.8,.95]}];
 window.CQC_DEGATS_DECOR={lamps:()=>lamps};
 const shots=Array.from({length:6},(_,i)=>({x:154+195*i,y:330+97*(i%2),radius:112+18*i,intensity:.72,color:[1,.2,.1]}));
 function init(){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   return c.getContext('2d',{willReadFrequently:true});
 }
 function load(src){(0,eval)(src);return CQC_OPTIQUE_VOLUME;}
 const old=load(before),current=load(after);
 const left=init(),right=init(),view=init(),oldBody=init(),nextBody=init();
 for(const [c,x,y,s] of [[left,567,414,154],[right,774,358,210]]){
  const g=c.createLinearGradient(x-s,y-s,x+s,y+s);
  for(let i=0;i<36;i++)g.addColorStop(i/35,i%2?'#ee8747':'#14211c');
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,s*.74,s,0,0,Math.PI*2);c.fill();
  c.fillStyle='#ff12ee92';c.fillRect(1094,180,30,30);
  c.fillStyle='#ffffff03';c.fillRect(17,100,21,30);
 }
 const edge=init();edge.fillStyle='#56a991';edge.fillRect(-34,55,80,480);edge.fillRect(1200,460,80,260);
 const blank=init();
 const pixels=c=>new Uint32Array(c.getImageData(0,0,w,h).data.buffer);
 function frame(api,c,options,actors,n,check){
   const store=[];
   view.fillStyle='#193545';view.fillRect(0,0,w,h);
   const started=performance.now();
   api.begin(options,env,{state:{frame:n},view:{}},{},shots);
   let count=0,time=performance.now()-started;
   for(const a of actors){
     c.clearRect(0,0,w,h);c.drawImage(a.canvas,0,0);
     const t=performance.now();
     api.actor(c,{x:541,y:568,width:150,height:255});
     time+=performance.now()-t;
     if(check) store.push(pixels(c));
   }
   const t=performance.now();
   api.finish(view);
   time+=performance.now()-t;
   if(check){store.push(pixels(view));return {store,stats:api.status()};}
   return time;
 }
 let totals=0,other=0,errors=[];
 const many=[left,right],mixed=[left,right,blank,edge];
 for(const quality of [0,1,2])for(const mode of [1,2,3])for(const actors of [mixed,many,[],[edge]]){
   const opts={quality,volumes:!!(mode&1),occlusion:!!(mode&2),sceneryDamage:true};
   const a=frame(old,oldBody,opts,actors,69,true),b=frame(current,nextBody,opts,actors,69,true);
   const info=[quality,mode,actors.length];
   if(JSON.stringify(a.stats)!==JSON.stringify(b.stats))errors.push([info,a.stats,b.stats]);
   for(let j=0;j<a.store.length;j++){
    const u=a.store[j],v=b.store[j];let delta=0,first;
    totals+=u.length;
    for(let i=0;i<u.length;i++)if(u[i]!==v[i]){delta++;if(!first)first=[i%w,Math.floor(i/w),u[i],v[i]];}
    other+=delta;if(delta&&errors.length<8)errors.push([info,j,delta,first]);
   }
 }
 const timings=[];
 for(const [mode,quality] of [[3,0],[1,0],[2,0],[3,2]]){
  const opts={quality,volumes:!!(mode&1),occlusion:!!(mode&2),sceneryDamage:true};
  const ms=[[],[]],engines=[old,current],ctx=[oldBody,nextBody];
  for(let i=0;i<12;i++){
   for(const j of (i%2?[1,0]:[0,1])){
      let t=0;for(let n=0;n<12;n++)t+=frame(engines[j],ctx[j],opts,many,n+i*12,false);
      if(i>=3)ms[j].push(t/12);
   }
  }
  const [a,b]=ms.map(v=>v.sort((x,y)=>x-y)[4]);
  timings.push({mode,quality,old:a,current:b,gain:1-b/a});
 }
 return {totals,other,errors,timings};
 },{before,after});
 console.log(JSON.stringify(test));
 assert.deepEqual(test.errors,[]);
 assert.equal(test.other,0);
 assert.equal(test.totals,91238400);
}finally{await browser.close();}
