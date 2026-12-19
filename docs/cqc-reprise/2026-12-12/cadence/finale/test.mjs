import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
const update=process.argv.includes('--write');
const root=new URL('../../../../../public/cqc/originals/veilbreak/',import.meta.url);
const sha=async file=>createHash('sha256').update(await readFile(new URL(file,root))).digest('hex');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const report={chromium:browser.version(),moduleSHA256:await sha('battle-finale.js'),cssSHA256:await sha('battle-finale.css'),scenes:[],layouts:[],checks:[],errors:[]};
try{
 const p=await browser.newPage({viewport:{width:1152,height:648},hasTouch:true});
 p.on('pageerror',err=>report.errors.push(err.message));
 await p.route(origin+'/originals/veilbreak/qa',r=>r.fulfill({contentType:'text/html',body:
   '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="veilbreak.css"><link rel="stylesheet" href="battle-finale.css"><script src="battle-finale.js"></script><button id="review">Revoir</button>'}));
 await p.goto(origin+'/originals/veilbreak/qa');
 await p.evaluate(async()=>{
   const api=VeilbreakFinale;
   const data=await fetch('../../data/veilbreak-content.json').then(r=>r.json());
   const machine=data.bosses.find(f=>f.visual.kind==='machine');
   let frame,now=0;
   // Drive only the animation loop, keeping native image decoding, the dialog,
   // focus and the browser's real layout and canvas implementation.
   const schedule=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>{
     if(fn.name!=='frame')return schedule(fn);
     frame=fn;return 0;
   };
   window.signals=[];window.done=0;window.still=false;
   window.player=api.create({assetURL:key=>'../../'+key,reduced:()=>still,
     sound:{silence(){},finalCue(...args){signals.push(args)}}});
   const scene=()=>document.querySelector('.final-scene');
   window.qstart=async(i,k,hardware=false)=>{
     document.getElementById('review').focus();
     signals.length=0;window.done=0;
     const shot=api.plan(data.fighters[i],hardware?machine:data.fighters[(i+1)%10],k,i%2);
     player.play(shot,()=>window.done++);
     const d=scene();
     await Promise.all([...d.querySelectorAll('img')].map(img=>img.decode()));
     frame(now);
     return {id:shot.action.id,winner:shot.winner.id,hardware,image:d.querySelector('img').naturalWidth};
   };
   window.tick=delta=>{frame(now+=delta);return player.snapshot()};
   window.qsample=delta=>{
     const status=tick(delta);
     const d=scene(),canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d');
     const pixels=new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
     let hash=2166136261,lit=0;
     for(let i=0;i<pixels.length;i+=3){
       const color=pixels[i];
       if((color>>>24)>64)lit++;
       hash=Math.imul(hash^color,16777619);
     }
     return {phase:status.beat,ms:status.ms,digest:(hash>>>0).toString(16),lit};
   };
   window.qlayout=()=>{
     const d=scene(),box=selector=>d.querySelector(selector).getBoundingClientRect();
     const controls=box('.final-controls'),report=box('.final-report'),heading=box('h2'),art=box('.final-art');
     const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
     const inside=b=>b.left>=-.5&&b.top>=-.5&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5;
     return {width:innerWidth,height:innerHeight,
       clipped:![controls,report,heading,art].every(inside),
       overlap:overlap(controls,report)||overlap(controls,heading)||overlap(report,heading),
       angularError:Math.abs(art.width/art.height-16/9)};
   };
 });
 const capture=async()=>p.screenshot({type:'jpeg',quality:81});
 const shots=[];
 const captureCell=async()=>{if(update)shots.push((await capture()).toString('base64'))};
 // Each illustration is played against a person and a machine.
 const frames=new Set();
 for(let i=0;i<10;i++)for(let k=0;k<3;k++)for(const hardware of [false,true]){
   const row=await p.evaluate(args=>qstart(...args),[i,k,hardware]);
   assert.ok(row.image>=1500);
   row.frames=[];
   for(const step of [702,258,160,1030,286]){
     const sample=await p.evaluate(n=>qsample(n),step);
     row.frames.push(sample);
     if(sample.ms===1120)frames.add(sample.digest);
     if(i===0&&k===0&&!hardware&&[702,1120,2436].includes(sample.ms))await captureCell();
     if(k===0&&hardware&&sample.ms===1120&&[3,7,9].includes(i))await captureCell();
   }
   assert.deepEqual(row.frames.map(f=>f.phase),['start','contact','contact','release','release']);
   assert.ok(row.frames[1].lit>0&&row.frames[2].lit>0);
   const live=await p.evaluate(()=>({signals,q:qlayout(),summary:document.querySelector('.final-line').textContent}));
   assert.ok(!live.q.clipped&&!live.q.overlap,JSON.stringify(live.q));
   assert.deepEqual(live.signals,['start','contact','release'].map(tag=>[row.winner,k,hardware,tag]));
   row.summary=live.summary;
   const end=await p.evaluate(()=>{tick(764);return [done,player.active,document.activeElement.id]});
   assert.deepEqual(end,[1,false,'review']);
   report.scenes.push(row);
 }
 assert.equal(report.scenes.length,60);
 assert.equal(frames.size,60);
 report.checks.push('60 lectures, empreintes de contact distinctes et trois signaux synchronisés par lecture');
 await p.evaluate(()=>{window.still=true});
 await p.evaluate(()=>qstart(1,0,true));
 const quiet=await p.evaluate(()=>[qsample(690),qsample(495),qsample(980)]);
 assert.equal(new Set(quiet.map(f=>f.digest)).size,1);
 assert.ok(quiet.every(f=>!f.lit));
 assert.deepEqual(await p.evaluate(()=>['.final-strip','.final-report'].map(sel=>{
   const style=getComputedStyle(document.querySelector(sel));return [style.visibility,style.opacity];
 })),[['visible','1'],['visible','1']]);
 for(const [width,height]of [[1366,768],[1920,700],[1024,768],[844,390],[568,272],[412,312],[768,1024],[390,844],[375,667],[320,520],[320,568]]){
   await p.setViewportSize({width,height});
   const view=await p.evaluate(()=>qlayout());
   report.layouts.push(view);
   assert.ok(!view.clipped&&!view.overlap&&view.angularError<.005,JSON.stringify(view));
   if(update&&width===390)await writeFile(new URL('portrait.jpg',import.meta.url),await capture());
 }
 report.checks.push('Mouvement réduit sans animation du canevas et commandes accessibles sur onze formats');
 await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>done),1);
 await p.setViewportSize({width:1152,height:648});
 await p.evaluate(()=>{window.still=false});
 await p.evaluate(()=>qstart(5,2));
 await p.evaluate(()=>tick(955));
 await p.keyboard.press('Space');
 const paused=await p.evaluate(()=>qsample(8400));
 assert.equal(paused.ms,955);
 assert.deepEqual(await p.evaluate(()=>qsample(4000)),paused);
 assert.equal(await p.evaluate(()=>signals.length),1);
 await p.locator('.final-hold').tap();
 assert.equal((await p.evaluate(()=>tick(50))).ms,955);
 assert.equal((await p.evaluate(()=>tick(5))).beat,'contact');
 await p.keyboard.press('p');
 assert.equal(await p.evaluate(()=>player.snapshot().paused),true);
 await p.keyboard.press('Escape');
 assert.deepEqual(await p.evaluate(()=>[done,player.active]),[1,false]);
 report.checks.push('Gel à 955 ms, reprise tactile, contact à 960 ms et accès au résultat depuis la pause');
 await p.evaluate(()=>qstart(7,2));
 const pads=await p.evaluate(()=>{
   const buttons=Array.from({length:10},()=>({pressed:false}));
   Object.defineProperty(navigator,'getGamepads',{value:()=>[{buttons}]});
   const log=[];
   buttons[0].pressed=true;
   // A new play starts with the confirm input held.
   return qstart(7,2).then(()=>{
     log.push(player.active);
     buttons[0].pressed=false;tick(10);
     buttons[9].pressed=true;log.push(tick(55).paused);
     buttons[9].pressed=false;tick(20);
     buttons[9].pressed=true;log.push(tick(20).paused);
     buttons[9].pressed=false;buttons[0].pressed=true;tick(25);
     log.push(player.active,done);
     buttons[0].pressed=false;
     return log;
   });
 });
 assert.deepEqual(pads,[true,true,false,false,1]);
 report.checks.push('Manette simulée, confirmation maintenue ignorée, pause et reprise, sortie unique');
 await p.evaluate(()=>qstart(2,2));
 const hidden=await p.evaluate(()=>{
   const change=hidden=>{
     Object.defineProperty(document,'hidden',{value:hidden,configurable:true});
     document.dispatchEvent(new Event('visibilitychange'));
   };
   tick(980);change(true);const a=tick(8000);
   change(false);const b=tick(70);
   player.pause();change(true);change(false);const c=tick(10);
   player.cancel();
   return [a.ms,a.paused,b.ms,b.paused,c.paused,done,player.active];
 });
 assert.deepEqual(hidden,[980,true,980,false,true,0,false]);
 report.checks.push('Masquage simulé, reprise automatique, pause manuelle préservée et annulation sans rappel');
 assert.deepEqual(report.errors,[]);
 if(update){
   const data=await p.evaluate(async frames=>{
     const c=document.createElement('canvas'),g=c.getContext('2d');
     c.width=1728;c.height=648;
     for(let [i,src] of frames.entries()){
       const image=new Image();image.src='data:image/jpeg;base64,'+src;
       await image.decode();
       g.drawImage(image,(i%3)*576,Math.floor(i/3)*324,576,324);
     }
     return c.toDataURL('image/webp',.89).split(',')[1];
   },shots);
   await writeFile(new URL('cadence.webp',import.meta.url),Buffer.from(data,'base64'));
   await writeFile(new URL('probe.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 }
 console.log({scenes:report.scenes.length,frames:frames.size,layouts:report.layouts.length,checks:report.checks.length});
}finally{await browser.close();server.close()}
