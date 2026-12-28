// Compare the previous and current lighting passes with the same game, rain,
// effects, canvas and camera. The renderer is stepped without advancing combat.
// CDP thread time excludes scheduling stalls. Elapsed time includes readback,
// rasterization and contention. Neither is the refresh rate of a physical phone.
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const region=process.argv.includes('--zone');
const planes=process.argv.includes('--plans');
const sky=process.argv.includes('--ciel');
assert.ok([region,planes,sky].filter(Boolean).length<=1);
const reference=sky?'c161847738ac6cfcb03e0ae7410168cbcf582c38':
  planes?'45c86c043bc6d1c7e20e77eef6ca944795662488':
  region?'685ec7fbadd10dd4e6e39f3a302f37e2d983c7bd':'1509f78355970820680c47e9e4764b1ecc0627ad';
const gpu=process.argv.includes('--gpu'),quick=process.argv.includes('--court');
if(sky)assert.ok(gpu,'--ciel requires --gpu');
const count=quick?6:gpu?12:30,rounds=quick?2:4;
const previous=new Map(['','-matieres','-volume','-gpu'].map(s=>{
  const file='cqc-optique'+s+'.js';
  return [file,execFileSync('git',['show',reference+':public/cqc/src/'+file])];
}));
const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl']
});
const errors=[];
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe';
async function setup(old){
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(95000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https:/,route=>route.abort());
  if(old)for(const [file,body] of previous)
    await page.route('**/src/'+file,r=>r.fulfill({body,contentType:'text/javascript'}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(async ({old,region,planes,sky})=>{
    const game=__CQC055Versus,id='oc__parallaxe',opt=CQC_OPTIQUE_OPTIONS,api=CQC_OPTIQUE;
    const current=sky?api.status().background?.skyReuses!==undefined:
      !!(planes?api.stillBackground:region?api.measure:api.backdrop);
    if(current===old)throw Error('Incorrect lighting version');
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Tanker unavailable');
    game.pause(true);
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    const s=game.getState(),a=s.a,b=s.b,x0=a.x,x1=b.x;
    s.phase='fight';s.phaseT=0;
    await CQC_DEGATS_DECOR.preload?.();
    const canvas=document.getElementById('game'),probe=document.createElement('canvas');
    probe.width=probe.height=1;
    const ctx=probe.getContext('2d',{willReadFrequently:true});
    let quality=0;
    window.CQC_OPTIQUE={...api,adapt:o=>quality?{...o,quality}:o};
    window.prepare=(scene,q)=>{
      quality=q;
      opt.preset(scene.startsWith('classique')?'classic':'next');
    };
    window.sample=(scene,n)=>{
      const times=[],start=api.status().background;
      for(let i=0;i<n;i++){
        s.frame=100+i;
        const pan=scene.endsWith(' mobile');
        const x=pan?i*4-58:scene==='repos'?0:Math.round(70*Math.cos(i*.083));
        a.x=x0+x;b.x=x1+(pan?x:-x);
        s.fx=scene==='feu'?[{kind:'blast',x:a.x+90,y:a.y-125,tag:'explosive',max:34,t:30-i%21}]:[];
        const t=performance.now();
        game.draw();
        // Force presentation on a separate surface to avoid changing the
        // raster backend of the game's own canvas after repeated reads.
        ctx.drawImage(canvas,639,525,1,1,0,0,1,1);
        const pixel=ctx.getImageData(0,0,1,1).data;
        times.push(performance.now()-t);
        if(pixel[3]!==255)throw Error('Incomplete stage');
      }
      const status=api.status();
      const delta=k=>(status.background?.[k]||0)-(start?.[k]||0);
      return {times,backend:status.backend,weather:status.weather,copies:delta('copies'),skies:delta('skyReuses')};
    };
  },{old,region,planes,sky});
  const client=await page.context().newCDPSession(page);
  await client.send('Performance.enable',{timeDomain:'threadTicks'});
  const cpu=async()=>(await client.send('Performance.getMetrics')).metrics.find(m=>m.name==='ThreadTime').value;
  return {page,cpu};
}
try{
  const runs=[await setup(true),await setup(false)],report=[];
  const scenes=[['repos',2],['duel',2],['feu',2],['duel',0],['classique',0]];
  if(planes)scenes.push(['duel mobile',2],['classique mobile',0]);
  if(sky)scenes.push(['duel',1],['feu',1],['repos',0],['duel mobile',1]);
  for(const [scene,q] of scenes){
    const stats=runs.map(()=>({wall:[],thread:[],copies:0,skies:0}));
    for(const {page} of runs)await page.evaluate(([scene,q])=>{prepare(scene,q);sample(scene,6);},[scene,q]);
    for(let i=0;i<rounds;i++)for(const ix of i%2?[1,0]:[0,1]){
      const {page,cpu}=runs[ix];
      const start=await cpu();
      const {times,backend,weather,copies,skies}=await page.evaluate(([scene,n])=>sample(scene,n),[scene,count]);
      stats[ix].thread.push(1000*((await cpu())-start)/count);
      stats[ix].wall.push(...times);
      stats[ix].copies+=copies;
      stats[ix].skies+=skies;
      if(sky)assert.equal(skies,ix&&q<2&&!scene.startsWith('classique')&&!scene.endsWith(' mobile')?count:0,scene);
      if(planes)assert.equal(copies,ix&&!scene.endsWith(' mobile')?count:0,scene);
      if(!scene.startsWith('classique')){
        assert.equal(backend,gpu?'webgl2':'canvas2d');assert.equal(weather,'rain');
      }
    }
    const [before,after]=stats.map(({wall,thread,copies,skies})=>{
      wall.sort((a,b)=>a-b);
      const fixed=t=>+t.toFixed(2);
      return {threadMs:fixed(thread.reduce((a,b)=>a+b)/thread.length),
        p50:fixed(wall[Math.floor(wall.length*.50)]),p95:fixed(wall[Math.floor(wall.length*.95)]),
        withinBudget:wall.filter(t=>t<=1000/60).length,frames:wall.length,copies,...(sky?{skies}:{})};
    });
    const row={scene,quality:q,before,after};
    report.push(row);console.log(JSON.stringify(row));
  }
  assert.deepEqual(errors,[]);
  const file=(sky?'ciel-':planes?'plans-':region?'zone-':'')+(gpu?'cadence-gl.json':'cadence-2d.json');
  if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,file),
    JSON.stringify({reference,report},null,2)+'\n');
}finally{await browser.close();server.close();}
