// Run with node. Uses the same local Chromium harness as the giant scale checks.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import '../../../../public/cqc/src/cqc-pass10-cpu-ai.js';

// The pre-existing CPU timer fix still runs. Outside this cohort there must be
// no body queries, no extra random draws and no changes to the native decision.
const adapter=globalThis.CQC_PASS10_CPU_AI;
const native={slot:'light'},fake={cpu(s,p){p.cpuWait--;return native;}};
adapter.attachEngine(fake);
const once=fake.cpu;
adapter.attachEngine(fake);
assert.equal(once,fake.cpu);
for(const [uid,costume,ai,replay] of [
 ['core__khamsin','original',false,false],['core__khamsin','original',true,true],
 ['core__khamsin','other',true,false],['core__meryl_mgs1','original',true,false],
 ['pass19__fenrir_mgr','original',true,false]
]){
 const p={ai,f:{uid,costume},cpuWait:1,onGround:true,life:1};
 assert.equal(fake.cpu({phase:'fight',options:{replay}},p,{life:1}),native);
 assert.equal(p.cpuWait,-1);
}

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 // Only manually advance match time. Asset loading keeps its animation frames.
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb);
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
 const live=await page.evaluate(async()=>{
  const V=window.__CQC055Versus,E=V.engine;
  document.querySelector('#rounds').value='1';
  V.setFinisherMode('off');
  async function prepare(loading){
   let deadline;
   try{
    await Promise.race([loading,new Promise((_,reject)=>{
     deadline=setTimeout(()=>reject(Error('Loading '+JSON.stringify(V.getLoadingState()))),35000);
    })]);
   }finally{clearTimeout(deadline);}
  }
  await prepare(V.start('core__meryl_mgs1','completion__gekko_mgs4',0,'cpu'));
  function play(){
   const s=V.getState();
   for(let i=0;i<540&&!s.finished;i++)V.advance(250);
   V.draw();
   return {frame:s.frame,winner:s.winner,finished:s.finished,life:[s.a.life,s.b.life],starts:s.b.stats.starts};
  }
  const result=play(),rep=V.getLastReplay();
  if(!rep?.frames.length)throw Error('Missing recording '+JSON.stringify(result));
  await prepare(V.startReplay(rep));
  const playback=play();
  return {result,playback};
 });
 assert.equal(live.result.finished,true);
 assert.ok(live.result.starts>1);
 assert.deepEqual(live.playback,live.result);
 console.log('Versus CPU and replay',live.result);
 const run=await page.evaluate(()=>{
  const V=window.__CQC055Versus,E=V.engine,AI=window.CQC_PASS10_CPU_AI;
  if(!AI.attached(E))throw Error('Missing Versus CPU adapter');
  const rigs=V.fighters.filter(f=>window.CQC_PASS18_MACHINES.hasComposite(f)&&f.uid!=='pass19__fenrir_mgr');
  for(const uid of ['completion__mk2_mgs4','completion__dwarf_gekko_mgs4']){
   if(!AI.hasStyle({uid,costume:'retro-msx'}))throw Error('Missing P38 alternate '+uid);
  }
  const target=V.fighters[0];
  function duel(f,side=1){
   const s=E.create(side?target:f,side?f:target,{skipIntro:true,mode:'cpu',seed:98,rounds:1});
   const p=side?s.b:s.a,o=side?s.a:s.b;
   p.ai=true;o.ai=false;
   // Only the opponent's visible state is available to a CPU decision.
   const visible=new Proxy(o,{get(obj,key){
    if(['input','inputs','keys','commands','pressed','buffer'].includes(key))throw Error('Read player controls');
    return obj[key];
   }});
   const starts=[],rests=[];
   let rest=-1;
   for(let i=0;i<1450&&s.phase==='fight';i++){
    const had=p.attack,n=p.stats.starts;
    const cmd=E.cpu(s,p,visible);
    p.cpuWait=Math.min(p.cpuWait||18,18);
    if(rest>=0){
     if(cmd.left||cmd.right||cmd.guard||cmd.jump||cmd.slot||cmd.dash){rests.push(rest);rest=-1;}
     else rest++;
    }
    E.step(s,side?[E.empty(),cmd]:[cmd,E.empty()]);
    if(p.stats.starts>n)starts.push([s.frame,p.lastStarted]);
    if(had&&!p.attack)rest=0;
   }
   return {uid:f.uid,starts,rests,damage:p.stats.damage,denied:p.stats.denied,seed:s.seed};
  }
  const rows=rigs.map(f=>duel(f));
  const heavy=rigs.find(f=>f.uid==='core__khamsin');
  return {rows,registered:[...AI.machineUIDs],repeat:duel(heavy),reverse:duel(heavy,0)};
 });
 assert.equal(run.rows.length,24);
 assert.deepEqual(run.registered.sort(),run.rows.map(x=>x.uid).sort());
 assert.deepEqual(run.repeat,run.rows.find(x=>x.uid===run.repeat.uid));
 assert.ok(run.reverse.damage>0);
 for(const r of run.rows){
  assert.ok(r.damage>0,r.uid+' stalled');
  assert.equal(r.denied,0,r.uid+' denied');
  assert.ok(new Set(r.starts.map(x=>x[1])).size>=2,r.uid+' repeated only one action');
  assert.ok(r.rests.some(t=>t>=7),r.uid+' never paused');
 }
 assert.equal(new Set(run.rows.map(r=>JSON.stringify(r.starts))).size,24);
 assert.deepEqual(errors,[]);
 console.log('P38',run.rows.length,'distinct CPU sequences, damage, pauses, deterministic replay and mirrored edge verified.');
}finally{
 await browser?.close();
 server.close();
}
