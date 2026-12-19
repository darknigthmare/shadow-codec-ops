// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/relief/ia.mjs
// All assets are served locally. A historical comparison reuses the current
// engine and roster with only the previous adapter substituted in a fresh tab.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import '../../../../public/cqc/src/cqc-pass10-cpu-ai.js';

const adapter=globalThis.CQC_PASS10_CPU_AI;
const ids=adapter.fighterUIDs;
assert.equal(new Set(ids).size,61);
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const ref='7cb8debff7ba0b1db0579f4241ca83f01f1b2cd3';
const old=spawnSync('git',['show',ref+':public/cqc/src/cqc-pass10-cpu-ai.js'],{cwd:root});
if(old.status===0)assert.equal(createHash('sha256').update(old.stdout).digest('hex'),
 '0712ee98b5c0a896dd88af8616c0763a633cf1a841ecf2f118dfbf2a9cddf180');

// Ineligible calls must return the exact untouched native command, with the
// existing countdown fix. None of these calls may ask for a body or a move.
const sentinel={slot:'heavy'},stub={cpu(s,p){p.cpuWait--;return sentinel;}};
adapter.attachEngine(stub);
const f={uid:'core__solid',combat:{signature:{from:'light',to:'heavy'},moves:{}}};
for(const options of [{mode:'local'},{replay:true},{training:true},{teams:[[],[]]},
 {aiProfile49:'zoner'},{aiProfile49:['balanced','turtle']},{aiProfile49:{1:'boss'}}]){
 const p={slot:1,ai:options.mode!=='local',cpuWait:1,f,onGround:true,life:1};
 assert.equal(stub.cpu({phase:'fight',options},p,{life:1}),sentinel);
 assert.equal(p.cpuWait,-1);
}

// Run the engine from the loaded Versus page, using the standard CPU reaction
// cap. Only the active CPU can deal damage. The target never issues a command.
function samples(ids){
 const V=window.__CQC055Versus,E=V.engine,AI=window.CQC_PASS10_CPU_AI,roster=V.fighters;
 const find=uid=>roster.find(f=>f.uid===uid);
 const opponent=find('core__meryl_mgs1');
 function duel(uid,side=1,options={}){
  const actor=find(uid);
  if(!actor?.combat.signature||!window.CQC_GESTES?.[uid]||window.CQC_PASS18_MACHINES.hasComposite(actor))
   throw Error('Missing duelist profile '+uid);
  const state=E.create(side?opponent:actor,side?actor:opponent,{mode:'cpu',seed:98,rounds:1,skipIntro:true,...options});
  const p=side?state.b:state.a,o=side?state.a:state.b;
  p.ai=true;o.ai=false;
  const visible=new Proxy(o,{get(obj,key){
   if(['input','inputs','keys','pressed','buffer','commands'].includes(key))throw Error('Player control access');
   return obj[key];
  }});
  const starts=[];
  for(let t=0;t<1650&&state.phase==='fight';t++){
   const n=p.stats.starts;
   const cmd=E.cpu(state,p,visible);
   p.cpuWait=Math.min(p.cpuWait||18,18);
   E.step(state,side?[E.empty(),cmd]:[cmd,E.empty()]);
   if(p.stats.starts>n)starts.push([state.frame,p.lastStarted]);
  }
  return {uid,starts,damage:p.stats.damage,denied:p.stats.denied,confirmed:state.metrics.signature||0,
    types:new Set(starts.map(x=>x[1])).size,seed:state.seed};
 }
 const standard=roster.filter(f=>f.uid!=='oc__parallaxe');
 const coverage=list=>({total:list.length,dedicated:list.filter(f=>AI.hasStyle(f)).length});
 return {
  standard:coverage(standard),original:coverage(roster),machines:[...AI.machineUIDs].sort(),
  tests:ids.map(uid=>duel(uid)),manual:duel('core__quiet',1,{aiProfile49:'sniper'}),
  duplicate:duel('core__solid'),mirrored:duel('core__boss',0)
 };
}

function summary(result){
 const rows=result.tests;
 return {standard:result.standard,withOriginal:result.original,
  uniqueSequences:new Set(rows.map(r=>JSON.stringify(r.starts))).size,
  landed:rows.filter(r=>r.damage>0).length,confirmed:rows.filter(r=>r.confirmed>0).length,
  activations:rows.reduce((n,r)=>n+r.confirmed,0),denied:rows.reduce((n,r)=>n+r.denied,0),
  distinctMoves:[Math.min(...rows.map(r=>r.types)),Math.max(...rows.map(r=>r.types))]};
}

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
 const url='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html';
 const errors=[];
 async function open(legacy=false,original=true){
  const page=await browser.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  if(legacy)await page.route('**/cqc-pass10-cpu-ai.js*',route=>route.fulfill({body:old.stdout,contentType:'application/javascript'}));
  await page.addInitScript(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb);
  });
  await page.goto(url+(original?'?original=parallaxe':''),{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  return page;
 }
 let previous;
 if(old.status===0){
  const baseline=await open(true);
  previous=await baseline.evaluate(samples,ids);
  console.log('7cb8debf',summary(previous));
  assert.deepEqual(previous.standard,{total:381,dedicated:24});
  assert.deepEqual(previous.original,{total:382,dedicated:24});
  await baseline.close();
 }else console.warn('Historical commit unavailable. Running current checks only.');
 const current=await open();
 const results=await current.evaluate(samples,ids);
 const report=summary(results);
 console.log('Current',report);
 assert.deepEqual(report.standard,{total:381,dedicated:84});
 assert.deepEqual(report.withOriginal,{total:382,dedicated:85});
 assert.equal(report.uniqueSequences,61);
 assert.equal(results.machines.length,24);
 if(previous){
  assert.deepEqual(previous.machines,results.machines);
  assert.deepEqual(previous.manual,results.manual);
 }
 assert.deepEqual(results.duplicate,results.tests.find(r=>r.uid===results.duplicate.uid));
 assert.ok(results.mirrored.damage>0);
 for(const row of results.tests){
  assert.ok(row.damage>0&&row.confirmed>0,row.uid+' no signature');
  assert.ok(row.types>=3,row.uid+' insufficient variation');
  assert.equal(row.denied,0,row.uid+' denied');
 }
 // Exercise visible guard, grey life, resource and meter as separate state
 // fixtures. Only the CPU's ordinary command is inspected.
 const choices=await current.evaluate(()=>{
  const V=window.__CQC055Versus,E=V.engine;
  function pick(uid,actor={},target={},mutators49=[]){
   const s=E.create(V.fighters[0],V.fighters.find(f=>f.uid===uid),{mode:'cpu',skipIntro:true,seed:98,mutators49});
   Object.assign(s.b,actor);
   Object.assign(s.a,target);
   return E.cpu(s,s.b,s.a).slot||null;
  }
  const close={x:790},blocked={x:710,block:true};
  return [
   pick('core__boss',close,blocked),
   pick('core__boss',close,blocked,['no_throws']),
   pick('core__armstrong',{gray:410,life:9000}),
   pick('core__venom',{r:3}),
   pick('core__raiden',{meter:100}),
   pick('core__raiden',{meter:100},{},['no_super']),
   pick('core__meryl_mgs1',{},{},['no_projectiles'])
  ];
 });
 assert.deepEqual(choices,['special','low','specialForward','utility','super',null,null]);
 await current.close();

 // Open the normal menu as shipped and let its own cpu49 and recorder run.
 const normal=await open(false,false);
 const live=await normal.evaluate(async()=>{
  const V=window.__CQC055Versus;
  document.querySelector('#rounds').value='1';
  V.setFinisherMode('off');
  async function prepare(load){
   let timer;
   try{
    await Promise.race([load,new Promise((_,reject)=>{
     timer=setTimeout(()=>reject(Error(JSON.stringify(V.getLoadingState()))),40000);
    })]);
   }finally{clearTimeout(timer);}
  }
  function play(){
   const s=V.getState();
   for(let i=0;i<520&&!s.finished;i++)V.advance(250);
   return {finished:s.finished,frame:s.frame,life:[s.a.life,s.b.life],winner:s.winner,
    starts:[s.a.stats.starts,s.b.stats.starts],signatures:s.metrics.signature||0};
  }
  await prepare(V.start('core__meryl_mgs1','core__solid',0,'cpu'));
  const expected=play(),recording=V.getLastReplay();
  if(!recording?.frames.length)throw Error('Missing menu recording');
  await prepare(V.startReplay(recording));
  const actual=play();
  await prepare(V.start('core__meryl_mgs1','core__solid',0,'local'));
  for(let j=0;j<40;j++)V.advance(250);
  const local=V.getState();
  return {expected,actual,total:V.fighters.length,pvp:[local.a.stats.starts,local.b.stats.starts]};
 });
 assert.equal(live.total,381);
 assert.ok(live.expected.finished&&live.expected.signatures>0);
 assert.deepEqual(live.expected,live.actual);
 assert.deepEqual(live.pvp,[0,0]);
 assert.deepEqual(errors,[]);
 console.log('Replay and PvP',live.expected,live.pvp);
}finally{
 await browser?.close();
 server.close();
}
