import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const read = path => readFileSync(new URL('../public/cqc/'+path,import.meta.url),'utf8');
const core = read('modules/core-v032.html');
const portion = (a,b) => core.slice(core.indexOf(a),core.indexOf(b,core.indexOf(a)));
const h = createContext({Math,console});
h.window = h;
const run = code => runInContext(code,h);
for(const s of ['bruitages','machines-alertes'])run(read('src/cqc-'+s+'.js'));
run(portion('const CATALOG=', 'const CHRONICLES=') +
  portion('function machineSoundPoint(', 'function combatEffect('));
const sounds = h.CQC_BRUITAGES, marks = h.CQC_MACHINES_ALERTES;
const ctx = {sampleRate:48000,createBuffer(_,n){
  const samples = new Float32Array(n);
  return {getChannelData:()=>samples};
}};
const sample = name => sounds.effect(ctx,name);
const hear = s => {
  const events = [], first = JSON.stringify(s);
  function listen(sound,x){events.push({sound,x});}
  sounds.observeCore(s,h.getMove,listen,h.machineSoundPoint);
  const count = events.length;
  sounds.observeCore(s,h.getMove,listen,h.machineSoundPoint);
  assert.equal(events.length,count);
  assert.equal(JSON.stringify(s),first);
  return events;
};
function boss(id,difficulty='normal',phase=1) {
  const s=h.createMatch({mode:'boss',bossId:id,seed:1964,difficulty});
  while(s.phase==='intro')h.stepMatch(s);
  if(phase===2){
    s.boss.phase=2;
    for(const k in s.boss.legs)s.boss.legs[k]=0;
  }
  s.boss.idle=900;
  s.events=[];hear(s);s.frame++;
  return s;
}

test('Moving targets use the real exposure windows at all three difficulties',()=>{
  assert.match(core,/observeCore\?\.\(match,getMove,combatEffect,machineSoundPoint,hurtbox,hitbox\)/);
  for(const difficulty of ['easy','normal','hard'])for(const [id,key,method] of [
    ['ray','water','beginRayAttack'],['raxa','right','beginPortableAttack'],
    ['gander','missiles','beginGanderAttack'],['shagohod','shgSignal','beginShgAction']
  ]){
    const s=boss(id,difficulty,id==='ray'?1:2), b=s.boss;
    assert.ok(h[method](s,key));
    const a=b.attack, marks=[];
    for(let n=0;n<340;n++){
      if(n)h.stepMatch(s);
      for(const {sound,x} of hear(s)){
        if(sound==='unseal'||sound==='seal')marks.push([n,sound,x]);
      }
      if(id!=='shagohod'&&!b.attack)break;
    }
    const ends=id==='ray'?[a.windup-18,a.windup+a.active+24]:
      id==='shagohod'?[79,289]:[id==='gander'?18:20,a.windup+a.active+a.recovery-(id==='gander'?10:8)];
    assert.deepEqual(marks.map(([n,sound])=>[n,sound]),[[ends[0],'unseal'],[ends[1],'seal']]);
    if(id==='raxa')assert.notEqual(marks[0][2],marks[1][2]);
  }
});

test('The first lift, push and real landing are separate steps',()=>{
  for(const [id,key,method,lead] of [['gander','stomp','beginGanderAttack',33],['raxa','step','beginPortableAttack',31]]){
    const s=boss(id);
    assert.ok(h[method](s,key));
    const a=s.boss.attack, log=[];
    for(let n=0;n<=a.windup+14;n++){
      if(n)h.stepMatch(s);
      for(const e of s.events)if(e.type==='grappleImpact'){
        assert.equal(sounds.coreCue(e,s),e);
        assert.equal(sounds.core(ctx,e.type,e,s,h.getMove),sample('slam'));
        log.push([n,'slam']);
      }
      for(const {sound} of hear(s))log.push([n,sound]);
    }
    assert.deepEqual(log,[[0,'warning'],[a.windup-lead,'hoist'],[a.windup,'piston'],[a.windup+12,'slam']]);
  }
});

test('Breaking an open port cancels its closing stroke and its queued volley',()=>{
  const s=boss('gander','normal',2);
  h.beginGanderAttack(s,'missiles');
  const log=[];
  for(let n=0;n<60;n++){
    if(n)h.stepMatch(s);
    if(n===23){
      s.boss.modules.missiles=100;
      h.ganderHitPort(s,'missiles',{x:1150,y:470});
    }
    log.push(...hear(s).map(e=>e.sound));
  }
  assert.deepEqual(log,['warning','unseal']);
  assert.equal(s.boss.attack,null);
});

test('An armour refusal requires a resolved projectile, a miss and a cancelled guide stay silent',()=>{
  for(const [id,key,kind,tick] of [
    ['gander','cannon','ganderNikita','ganderProjectilesTick'],
    ['raxa','left','portableRocket','portableProjectilesTick'],
    ['sahelanthropus','emitter','sahelRocket','sahelProjectilesTick']
  ])for(const mode of ['blocked','miss','accepted','cancelled']){
    const s=boss(id,'normal',2),b=s.boss;
    if(mode==='accepted')b.attack={kind:id==='sahelanthropus'?'railgun':key,t:34,windup:100,active:24,recovery:40};
    const t=id==='gander'?h.ganderPort(s,key):id==='raxa'?h.raxaPod(s,key):h.sahelTarget(s,key);
    const q={owner:0,id:999,kind,x:t.x-t.r-9,y:t.y,vx:12,vy:0,heading:0,angle:0,target:key,ttl:3,trail:[],resolved:false};
    if(mode==='miss'){q.y=90;q.ttl=1;}
    s.projectiles.push(q);hear(s);s.events=[];s.frame++;
    if(mode==='cancelled')s.projectiles=[];else h[tick](s);
    const sounds=hear(s).filter(e=>e.sound==='guard');
    assert.deepEqual(sounds,mode==='blocked'?[{sound:'guard',x:q.x}]:[]);
    assert.equal(q.resolved,mode==='blocked'||mode==='accepted');
  }
});

test('A module break localizes one cue at the actual projectile, including the last blast',()=>{
  for(const [id,key,clip] of [['zeke','rail','debris'],['sahelanthropus','left','debris'],
    ['sahelanthropus','emitter','emp'],['peace_walker','pod','jam'],['chrysalis','pod','debris']]){
    const s=boss(id,'normal',2),b=s.boss,pt={x:901,y:255};
    if(id==='zeke'){b[key]=100;h.hitZeke(s,key);}
    else if(id==='sahelanthropus'){
      if(key==='emitter')b.attack={kind:'railgun',t:64,windup:115};else b.tanks[key]=100;
      h.sahelHit(s,key,pt);
    }else{
      b.phase='battle';
      b.attack={kind:id==='chrysalis'?'rail':'launch',t:45,windup:120};
      h.pwAiHit(s,key,pt);
    }
    const contact=s.events.find(e=>e.type==='hit');
    assert.ok(contact);
    assert.equal(sounds.coreCue(contact,s),undefined);
    const marker=s.events.find(e=>e!==contact);
    if(id==='zeke'||id==='peace_walker')assert.deepEqual(hear(s),[{sound:clip,x:contact.x}]);
    else {
      const e=sounds.coreCue(marker,s);
      assert.equal(e.x,contact.x);
      assert.equal(sounds.core(ctx,e.type,e,s,h.getMove),sample(clip));
    }
  }
});

test('A rail shot pans between the emitter and the first rock, with a different final fracture',()=>{
  for(const hp of [3,1]){
    const s=boss('sahelanthropus','normal',2);
    h.beginSahelAttack(s,'railgun');
    for(const rock of s.boss.covers)rock.hp=hp;
    s.events=[];h.sahelBeamFire(s);
    const {from,clipped}=s.boss.attack.beam;
    const [cover,shot]=s.events.map(e=>sounds.coreCue(e,s));
    assert.equal(shot.x,from.x);
    assert.equal(cover.x,clipped.x);
    assert.equal(sounds.core(ctx,cover.type,cover,s,h.getMove),sample(hp===1?'fracture':'grit'));
    assert.equal(sounds.core(ctx,shot.type,shot,s,h.getMove),sample('rail'));
  }
});

test('A direct stomp has one heavy contact even when its shock wave disappears immediately',()=>{
  for(const [id,kind,method,x] of [
    ['rex','stomp','startRexAttack',930],['ray','stomp','beginRayAttack',900],
    ['gander','stomp','beginGanderAttack',990],['raxa','step','beginPortableAttack',950],
    ['zeke','leap','beginZekeAttack',970]
  ]){
    const s=boss(id,'normal',id==='rex'?2:1);
    s.fighters[0].x=x;
    assert.ok(h[method](s,kind));
    let arrivals=0;
    for(let n=0;n<200;n++){
      if(n)h.stepMatch(s);
      const extras=hear(s);
      if(!s.events.some(e=>e.type==='grappleImpact'))continue;
      arrivals++;
      const routed=s.events.map(e=>sounds.coreCue(e,s)).filter(Boolean);
      assert.deepEqual(Array.from(routed,e=>e.type),['hit']);
      assert.equal(sounds.core(ctx,'hit',routed[0],s,h.getMove),sample('slam'));
      assert.deepEqual(extras,[]);
      break;
    }
    assert.equal(arrivals,1);
  }
});

function monitor(s,point){
  const events=[];
  function read(){
    const initial=JSON.stringify(s);
    const receive=(sound,x)=>events.push([sound,x]);
    sounds.challenge(s,receive,null,point);
    const count=events.length;
    sounds.challenge(s,receive,null,point);
    assert.equal(events.length,count);
    assert.equal(JSON.stringify(s),initial);
    return events.splice(0);
  }
  assert.deepEqual(read(),[['engage',undefined]]);
  return read;
}

test('A card reaches its original plate after the operator has targeted another part',()=>{
  const s={boss:'kodoque',player:{x:184,y:588},projectiles:[],hazards:[],parts:[1200,1200],
    phase:1,body:2800,hits:0,target:0,shots:1,t:90,startedAt:90};
  const read=monitor(s,()=>({x:1100,y:228}));
  s.target=1;
  assert.deepEqual(read(),[['scan',184]]);
  s.t-=.1;s.parts[0]-=600;s.hits++;
  marks.acid(s,{targetIndex:0,targetPhase:1},{x:914,y:228});
  assert.deepEqual(read(),[['breach',914]]);
  s.t-=1;s.parts[0]=0;s.hits++;
  marks.acid(s,{targetIndex:0,targetPhase:1},{x:916,y:228});
  assert.deepEqual(read(),[['splinters',916]]);
});

test('The last blade cut uses the accepted point and only a broken part is severed',()=>{
  for(const hp of [4500,2100]){
    const s={boss:'ray',player:{x:184,y:588,bladeModeT:1,bladeNeed:3,bladeCuts:2},
      projectiles:[],hazards:[],legs:[0,1200],head:hp,headOpen:4,activeLeg:0,
      stats:{cuts:2,hits:0},target:2,t:90,startedAt:90,slashes:[{x:704}]};
    const read=monitor(s,()=>({x:957,y:228}));
    const point=marks.plate(s,()=>({x:961,y:229}),true);
    s.player.bladeModeT=0;s.player.bladeCuts++;s.stats.cuts++;s.headOpen=0;
    s.head=Math.max(0,hp-2500);
    marks.resolve(s,point);
    assert.deepEqual(read(),[[s.head?'clash':'shear',961]]);
  }
});

test('A reversed limb neither gives a damage cue nor scans the new target automatically',()=>{
  const p={x:690,y:585};
  const hazard={x:600,w:180,id:'leg-stomp',warn:.15,active:.2,initialActive:.2};
  const s={boss:'ray',player:p,projectiles:[],hazards:[],stats:{hits:0,parries:0,damageTaken:0},
    legs:[80,1600],headOpen:0,activeLeg:-1,target:0,machineClock:0};
  const read=monitor(s,()=>({x:949,y:280}));
  s.hazards.push(hazard);
  assert.deepEqual(read(),[['warning',690]]);
  s.target=2;s.headOpen=4.2;s.activeLeg=0;s.stats.parries++;s.machineClock=10;
  Object.assign(hazard,{warn:0,active:.186,hit:true});
  marks.operator(s,true);
  assert.deepEqual(read(),[['parry',714],['lock',949]]);
  s.headOpen=0;s.activeLeg=-1;s.target=0;
  assert.deepEqual(read(),[['piston',949]]);
});

test('Arsenal follows the selected exposure and ignores lock chatter',()=>{
  const source=read('modules/arsenal-files-v044.html');
  const list=JSON.parse(source.match(/<script>const DATA = (.+);/)[1]);
  const simulation=source.split('/* Pure fixed-step combat simulation. No DOM, no storage, no real-time callbacks. */')[1].split('</script>')[0];
  const events={},played=[],graph=()=>({connect(){},disconnect(){}});
  let device;
  class Speaker{
    constructor(){device=this;}
    currentTime=0;state='running';destination={};sampleRate=48000;
    createGain(){return {...graph(),gain:{}};}
    createDynamicsCompressor(){return {...graph(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createBuffer(...args){return ctx.createBuffer(...args);}
    createBufferSource(){return {...graph(),playbackRate:{},start(){played.push(this.buffer);},stop(){}};}
  }
  const listen=(key,f)=>{events[key]=f;};
  const env=createContext({Math,console,AudioContext:Speaker,addEventListener:listen,
    document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
    localStorage:{getItem:()=>null,setItem(){}}});
  env.window=env;
  env.defs=list.machines;
  runInContext(simulation,env);
  runInContext(read('src/cqc-bruitages.js'),env);
  const api=env.CQC_BRUITAGES,E=env.ArsenalEngine;
  api.mount({classList:{contains:()=>false},after(){}});
  events.keydown({isTrusted:true});
  function run(id,target,start,steps,input=()=>({}),setup=()=>{}){
    const s=E.create(env.defs.find(f=>f.id===id),{mode:'combat',seed:1964});
    s.boss.clock=980;s.target=target;s.tick=start;
    setup(s);
    for(const i of s.def.parts[target].requires||[])s.hp[i]=0;
    api.arsenal(s);
    const log=[];
    for(let n=1;n<=steps;n++){
      E.step(s,input(n));device.currentTime+=1/60;
      const snapshot=JSON.stringify(s);
      played.length=0;api.arsenal(s);api.arsenal(s);
      assert.equal(JSON.stringify(s),snapshot);
      for(const b of played)log.push([s.tick,['seal','unseal','squelch','scan','emp','lock','slam','timeout','knockout'].find(k=>api.effect(device,k)===b)]);
    }
    return log;
  }
  assert.deepEqual(run('rex',1,95,165),[[112,'seal'],[240,'unseal']]);
  assert.deepEqual(run('rex',0,95,165),[]);
  assert.deepEqual(run('grad',0,0,220,n=>({action:n===1})),[[1,'emp'],[211,'seal']]);
  assert.deepEqual(run('chrysalis',0,0,250,n=>({action:n===1})),[[1,'scan'],[241,'squelch']]);
  assert.deepEqual(run('harrier',0,0,102,n=>({lock:n<=45||n%6===0})),[[45,'lock'],[81,'squelch']]);
  assert.deepEqual(run('rex',0,0,1,undefined,s=>{s.timer=1;}),[[1,'timeout']]);
  assert.deepEqual(run('rex',0,0,1,undefined,s=>{
    s.timer=1;s.player.hp=50;
    s.bullets.push({x:s.player.x+8,y:s.player.y-78,vx:-8,vy:0,owner:'enemy',kind:'bullet',damage:100,t:10});
  }),[[1,'slam'],[1,'knockout']]);
});

test('A surviving pilot hears expiration, an actual knockout overrides the last clock tick',()=>{
  const results=[];
  for(const [t,hp] of [[0,500],[0,0],[.1,0],[.1,500]])sounds.result({t,player:{hp}},name=>results.push(name));
  assert.deepEqual(results,['timeout','knockout','knockout','knockout']);
  assert.match(core,/finish\(s\)\{observe\(s\);window\.CQC_BRUITAGES\?\.result\?\.\(s,send\)/);
});
