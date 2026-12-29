import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';

const read = path => readFileSync(new URL('../public/cqc/' + path, import.meta.url), 'utf8');
const mixer = read('src/cqc-bruitages.js');
const pass8 = read('src/cqc-pass8-combat-engine.js');
const fighters = JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0] + ']');
const fighter = fighters.find(f => f.uid === 'core__meryl_mgs1');
const profile = 'cqc-v044-profile';

function rig({absent=false, denied=false, storage=true, pan=true}={}) {
  const events={}, played=[], values=new Map();
  const listen = (k,f) => {events[k]=f;};
  const graph = () => ({connect(dest){this.to=dest;}, disconnect(){this.to=null;}});
  let ctx;
  class AudioContext {
    sampleRate=48000;
    state='running';
    currentTime=0;
    destination={};
    constructor() {
      if(denied) throw Error('Audio unavailable');
      if(!pan) this.createStereoPanner=undefined;
      ctx=this;
    }
    createGain(){return this.output={...graph(),gain:{}};}
    createDynamicsCompressor(){return {...graph(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createStereoPanner(){return {...graph(),pan:{}};}
    createBuffer(channels,length,rate){
      assert.equal(channels,1);
      const data=new Float32Array(length);
      return {duration:length/rate,getChannelData:()=>data};
    }
    createBufferSource(){
      return {...graph(),playbackRate:{},start(at){this.at=at;this.pan=this.to.pan?.value;played.push(this);},
        stop(){this.stopped=true;}};
    }
  }
  const button={addEventListener:listen,setAttribute(k,v){this[k]=v;}};
  const document={hidden:false,addEventListener:listen,createElement:()=>button};
  const root={document,addEventListener:listen,AudioContext:absent?undefined:AudioContext,Math,
    localStorage:storage?{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}:null};
  runInNewContext(pass8,root);
  runInNewContext(mixer,root);
  const api=root.CQC_BRUITAGES,E=root.CQCCombat048Pass8;
  api.mount({classList:{contains:()=>false},after(){}});
  const unlock=()=>events.keydown({isTrusted:true});
  const fight=()=>E.create(fighter,fighter,{skipIntro:true});
  function tick(s, input={}, foe={}) {
    E.step(s,[input,foe]);
    if(ctx)ctx.currentTime+=1/60;
    const before=JSON.stringify(s);
    api.versus(s);api.versus(s);
    assert.equal(JSON.stringify(s),before);
  }
  return {api,E,events,played,root,button,values,fight,tick,unlock,get ctx(){return ctx;}};
}

test('trusted gesture only, independent master and effects levels, mute, pause, hidden page and teardown',()=>{
  const r=rig(),s=r.fight(),gesture={isTrusted:true};
  const change=(masterVolume,sfxVolume)=>{
    r.values.set(profile,JSON.stringify({settings:{masterVolume,sfxVolume}}));
    r.events.storage({key:profile});
  };
  r.events.keydown({isTrusted:false});
  assert.equal(r.ctx,undefined);
  change(100,0);r.unlock();change(0,100);r.unlock();
  assert.equal(r.ctx,undefined);
  change(50,40);r.unlock();
  assert.equal(r.api.status().volume,.2);
  r.tick(s,{jump:true});
  assert.equal(r.played.length,1);
  r.events.click(gesture);
  assert.ok(r.played[0].stopped && !r.played[0].to);
  assert.equal(r.button['aria-pressed'],'false');
  r.api.impact('hit',500);
  r.events.click(gesture);r.api.versus(s);
  assert.equal(r.played.length,1);
  r.api.impact('hit',300);r.api.silence();
  assert.equal(r.api.status().active,0);
  r.root.document.hidden=true;r.events.visibilitychange();
  r.api.impact('hit',500);
  r.root.document.hidden=false;r.events.pagehide({persisted:false});
  r.api.impact('hit',500);
  assert.equal(r.played.length,2);
});

test('missing audio and browser storage do not prevent combat',()=>{
  for(const options of [{absent:true},{denied:true},{storage:false,pan:false}]){
    const r=rig(options),s=r.fight();r.unlock();r.tick(s,{jump:true});
    assert.equal(s.metrics.jump,1);
    assert.equal(r.played.length,options.pan===false?1:0);
    if(options.pan===false)assert.equal(r.played[0].pan,undefined);
    else assert.ok(r.button.disabled);
  }
});

test('Pass8 releases a full burst on its travelling frames, including instant collisions',()=>{
  for(const close of [false,true]){
    const r=rig(),s=r.fight(),move=fighter.combat.moves.super;
    s.a.meter=100;
    if(close)s.b.x=s.a.x+70;
    r.unlock();
    const shots=[];
    for(let i=1;i<=move.startup+move.count*move.interval;i++){
      const n=r.played.length;
      r.tick(s,i===1?{slot:'super'}:{});
      if(r.played.slice(n).some(t=>t.buffer===r.api.core(r.ctx,'shot')))shots.push(i);
    }
    assert.equal(s.metrics.projectile,move.count);
    assert.deepEqual(shots,Array.from({length:move.count},(_,i)=>move.startup+i*move.interval));
    assert.ok(r.played.every(p=>Number.isFinite(p.pan)&&Math.abs(p.pan)<=.74));
  }
});

test('one contact for a guard and distinct sounds for a miss, block, guard break and hit',()=>{
  const r=rig(),contacts=[];r.unlock();
  for(const mode of ['miss','block','break','hit']){
    const s=r.fight(),n=r.played.length;
    if(mode!=='miss')s.b.x=s.a.x+70;
    if(mode==='break')s.b.guard=1;
    for(let i=0;i<15;i++)r.tick(s,i?{}:{slot:'light'},{guard:mode==='block'||mode==='break'});
    assert.equal(r.played.length-n,mode==='miss'?1:2);
    contacts.push(r.played.at(-1).buffer);
  }
  assert.equal(new Set(contacts).size,4);
});

test('foot contacts follow actual half strides on both sides, including reversals and resets',()=>{
  const r=rig(),s=r.fight(),p=s.a;r.unlock();p.vx=4;
  r.root.CQC_COMBAT_SPRITES={strideBounds:motion=>motion};
  const sample=(phase,limbs=[[],[]])=>{
    r.ctx.currentTime+=.2;s.frame++;
    const motion={phase,limbs};
    r.api.foot(s,p,145,motion);r.api.foot(s,p,145,motion);
  };
  sample(.45);sample(.53);sample(.93);sample(1.05);
  p.vx=-4;sample(.93);sample(.45);
  assert.equal(r.played.length,4);
  assert.ok(r.played.every(voice=>voice.pan<0));
  p.face=-1;sample(-.58);sample(-1.11,[]);
  p.onGround=false;sample(-1.6);p.onGround=true;sample(-1.9);
  p.hit=20;sample(-2.2);p.hit=0;
  r.api.silence();sample(-2.8);
  assert.equal(r.played.length,4);
});

test('all legacy effects have finite, dry buffers and leave music and voices to the imported bank',()=>{
  const r=rig(),source=read('modules/core-v032.html');
  const events=runInNewContext(source.match(/const AUDIO_EVENTS=(\[[^\n]*\]);/)[1]);
  const hashes=new Set();r.unlock();
  for(const event of events){
    const sound=r.api.core(r.ctx,event);
    if(event==='music'||event==='intro'){assert.equal(sound,null);continue;}
    assert.ok(sound,event);
    assert.equal(sound,r.api.core(r.ctx,event));
    const data=sound.getChannelData(0);
    assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<1));
    assert.ok(data.some(n=>Math.abs(n)>.08));
    assert.ok(Math.abs(data[0])<1e-6&&Math.abs(data.at(-1))<1e-6);
    hashes.add(createHash('sha256').update(data).digest('hex'));
  }
  assert.ok(hashes.size>=30);
});

test('Arsenal keeps short volleys audible during catch-up and drops interrupted warnings',()=>{
  const html=read('modules/arsenal-files-v044.html');
  const data=JSON.parse(html.match(/<script>const DATA = (.+);/)[1]);
  const source=html.split('/* Pure fixed-step combat simulation. No DOM, no storage, no real-time callbacks. */')[1].split('</script>')[0];
  const r=rig();r.unlock();runInNewContext(source,r.root);
  const a=r.root.ArsenalEngine;
  const start=id=>{
    const s=a.create(data.machines.find(m=>m.id===id),{mode:'practice'});
    r.api.arsenal(s);
    a.schedule(s,{kind:'volley',sources:[0]});
    a.step(s);
    r.api.arsenal(s);
    return s;
  };
  function advance(s,frames,input={}) {
    r.ctx.currentTime+=frames/60;
    a.advance(s,a.STEP*frames,input);
    const before=JSON.stringify(s);
    r.api.arsenal(s);r.api.arsenal(s);
    assert.equal(JSON.stringify(s),before);
  }
  const s=start('rex');
  assert.equal(r.played.length,2);
  advance(s,15);advance(s,15);
  assert.equal(r.played.length,2);
  advance(s,13);
  assert.ok(s.events.every(e=>e.age>=e.warn+e.active));
  assert.equal(s.bullets.length,3);
  assert.equal(r.played.length,3);
  advance(s,1);
  assert.equal(r.played.length,3);
  const cancelled=start('grad');
  advance(cancelled,10,{action:true});
  assert.equal(cancelled.events.length,0);
  const n=r.played.length;
  advance(cancelled,15);advance(cancelled,15);
  assert.equal(r.played.length,n);
  advance(cancelled,1,{fire:true});
  advance(cancelled,1,{fire:true});
  assert.equal(r.played.length,n+1);
});

test('mission warnings, delayed cannon, cancelled hazard and reused draws are independent',()=>{
  const r=rig();r.unlock();
  const p={x:280,grounded:true,ammo:2,sub:3,rations:1};
  const s={player:p,shots:0,projectiles:[],hazards:[],target:0};
  const step=()=>{
    r.ctx.currentTime+=.1;
    const before=JSON.stringify(s);
    r.api.challenge(s);r.api.challenge(s);
    assert.equal(JSON.stringify(s),before);
  };
  step();
  const hazard={nativeWeapon:{kind:'beam'},active:.45,initialActive:.45,t:.4};
  s.hazards.push(hazard);
  s.projectiles.push({side:'boss',id:'cannon',nativePending:true,x:880});
  step();step();
  assert.equal(r.played.length,2);
  s.projectiles[0].nativePending=false;
  step();step();
  assert.equal(r.played.length,3);
  hazard.t=0;
  step();
  assert.equal(r.played.length,3);
  hazard.active-=.025;
  step();step();
  assert.equal(r.played.length,4);
  s.hazards=[{t:.7,type:'wave',x:490,w:42,active:.8}];
  step();
  s.hazards=[];
  step();
  assert.equal(r.played.length,5);
  s.shots++;p.ammo--;
  step();step();
  assert.equal(r.played.length,6);
  assert.ok(r.played.at(-1).pan<0);
});

test('finisher phase edges and final blow retain priority at the voice limit',()=>{
  const r=rig();r.unlock();
  const sc={fin:{phases:['aim','shot','impact']},duration:99,frame:0,winner:1};
  for(let i=0;i<99;i++){
    r.ctx.currentTime+=1/60;sc.frame=i;
    r.api.finisher(sc);r.api.finisher(sc);
  }
  assert.equal(r.played.length,3);
  for(let i=0;i<16;i++){r.ctx.currentTime+=.12;r.api.impact('hit',180);}
  assert.equal(r.api.status().active,12);
  assert.equal(r.played.length,12);
  r.api.result();
  assert.equal(r.api.status().active,12);
  assert.equal(r.played.length,13);
  assert.ok(r.played[0].stopped);
  r.played.at(-1).onended();
  assert.equal(r.api.status().active,11);
  r.api.silence();
  assert.equal(r.api.status().active,0);
});

test('point-blank release still follows the art route, including an alternate costume',()=>{
  const r=rig();r.unlock();
  let checked=0;
  r.root.CQC_PROJECTILE_FLIGHT={effect(round,actor){
    if(round.age===1&&!round.dead&&round.owner===actor.slot&&actor.f.costume==='gala'){
      checked++;return 'thrown-knife';
    }
  }};
  const s=r.fight();s.a.f={...fighter,costume:'gala'};
  s.a.meter=100;s.b.x=s.a.x+70;
  const move=s.a.f.combat.moves.super;
  for(let i=0;i<move.startup+move.count*move.interval;i++)r.tick(s,i?{}:{slot:'super'});
  assert.equal(checked,move.count);
  assert.ok(r.played.every(p=>p.buffer!==r.api.core(r.ctx,'shot')));
});

test('identical finisher phases follow their combat family and let the pose decay',()=>{
  const r=rig(),voices=new Set();r.unlock();
  for(const family of ['blade','cqc']){
    const sc={fin:{family,phases:['contact','pose']},duration:120,frame:0,winner:0};
    r.api.finisher(sc);voices.add(r.played.at(-1).buffer);
    r.ctx.currentTime+=1;sc.frame=60;r.api.finisher(sc);
  }
  assert.equal(voices.size,2);
  assert.equal(r.played.length,2);
});

// Drive the same post-step hook as Versus. Record Web Audio starts without
// exposing the name or implementation of any private voice in the mixer.
function arena(){
  const r=rig();r.unlock();
  runInNewContext(read('src/cqc-impacts.js'),r.root);
  runInNewContext(read('src/cqc-pass19-smoke-mechanics.js'),r.root);
  const match=(a='meryl_mgs1',b='meryl_mgs1')=>{
    const pick=id=>structuredClone(fighters.find(f=>f.uid==='core__'+id));
    const s=r.E.create(pick(a),pick(b),{training:true,freeMeter:true,freeResource:true});
    s.a.x=230;s.b.x=920;return s;
  };
  function advance(s,n,inputs=()=>[{},{}]){
    const log=[];
    for(let i=0;i<n;i++){
      r.E.step(s,inputs(s.frame+1));
      r.ctx.currentTime+=1/60;
      const prev=r.played.length;
      const before=s.events.at(-1)?.frame===s.frame&&JSON.stringify(s);
      r.api.versus(s);r.api.versus(s);
      if(before)assert.equal(JSON.stringify(s),before);
      for(const node of r.played.slice(prev))log.push({frame:s.frame,clip:node.buffer,pan:node.pan,node});
    }
    return log;
  }
  return {r,match,advance};
}

test('live telegraphs lock on the warning tick with no duplicate cue on a held frame or pause',()=>{
  const {r,match,advance}=arena(),first=new Set(),last=new Set();
  for(const [actor,slot,expected] of [
    ['quiet','special',[15,37,46]],['fortune','special',[17,41,51]],
    ['sam','special',[11,27,34]],['volgin','super',[1,44,55]]
  ]){
    const s=match(actor);
    const calls=advance(s,expected.at(-1),f=>[f===1?{slot}:{},{}]);
    assert.deepEqual(calls.map(c=>c.frame),expected);
    assert.ok(calls.every(c=>c.pan<0));
    first.add(calls[0].clip);last.add(calls[1].clip);
    assert.ok(calls[1].clip.duration < (expected[2]-expected[1])/60);
    assert.notEqual(calls[1].clip,calls[2].clip);
  }
  assert.equal(first.size,4);assert.equal(last.size,3);
  const quick=match('quiet');
  const move=quick.a.f.combat.moves.special;
  Object.assign(move,{startup:16,tag:'rocket'});
  const lock=advance(quick,10,f=>[f===1?{slot:'special'}:{},{}]);
  assert.deepEqual(lock.map(c=>c.frame),[10]);
  r.api.silence();assert.ok(lock[0].node.stopped);
  const count=r.played.length;r.api.versus(quick);
  assert.equal(r.played.length,count);
  assert.deepEqual(advance(quick,6).map(c=>c.frame),[16]);
  const s=match('quiet');s.b.x=620;
  const cancelled=advance(s,51,f=>[f===1?{slot:'special'}:{},f===1?{slot:'special'}:{}]);
  assert.equal(s.a.attack,null);
  assert.equal(s.metrics.projectile,1);
  assert.ok(cancelled.every(c=>c.frame!==37&&c.frame!==46));
});

test('return, wall bounce, reflection, blade interception and barrier follow separate contact points',()=>{
  const {match,advance}=arena(),voices=new Set();
  for(const [a,b,type,options]of [
    ['dirtyduck','meryl_mgs1','return',{x:535}],
    ['ocelot_mgs2','meryl_mgs1','ricochet',{duck:true}],
    ['meryl_mgs1','fox','reflect',{x:820,foe:35,move:'specialBack'}],
    ['meryl_mgs1','meryl_mgs1','projectileDestroyed',{x:720,foe:28,move:'light'}],
    ['fortune','fortune','barrier',{foe:1,move:'specialDown'}]
  ]){
    const s=match(a,b);if(options.x)s.b.x=options.x;
    const played=advance(s,103,f=>[f===1?{slot:'special'}:{},
      options.foe===f?{slot:options.move}:{down:options.duck}]);
    const e=s.events.find(e=>e.type===type);
    assert.ok(e,type);
    const hit=played.filter(c=>c.frame===e.frame);
    assert.equal(hit.length,type==='projectileDestroyed'?2:1,type);
    const turn=hit.at(-1);
    assert.notEqual(turn.clip,played[0].clip,type);
    assert.ok(turn.pan>0||type==='projectileDestroyed',type);
    if(type==='projectileDestroyed')assert.ok(turn.pan<hit[0].pan);
    if(type==='reflect')assert.ok(played.at(-1).pan<0);
    voices.add(turn.clip);
  }
  assert.equal(voices.size,5);
});

test('hits follow the visual contact material without doubling the projectile or the blast',()=>{
  const {match,advance}=arena(),shots=new Set(),impacts=new Set();
  for(const material of ['nylon','armor','metal']){
    const s=match();s.b.f.visual.material=material;
    const played=advance(s,60,t=>[t===1?{slot:'special'}:{},{}]);
    assert.equal(played.length,2);
    shots.add(played[0].clip);impacts.add(played[1].clip);
    assert.ok(played[1].pan>0&&played[1].pan<(s.b.x-640)/800);
  }
  assert.equal(shots.size,1);assert.equal(impacts.size,3);
  const s=match();s.b.x=705;
  const played=advance(s,108,t=>[t===1?{slot:'specialDown'}:{},{}]);
  const burst=s.events.find(e=>e.type==='explosion');
  assert.ok(burst&&s.metrics.damage);
  assert.equal(played.filter(t=>t.frame===burst.frame).length,1);
});

test('a cold cloud ends only at contact or at its true expiry',()=>{
  const {match,advance}=arena(),end=new Set();
  for(const x of [450,1130]){
    const s=match('python_mpo');s.b.x=x;
    const shots=advance(s,92,t=>[t===1?{slot:'special'}:{},{}]);
    assert.equal(shots.length,2);
    const m=s.a.f.combat.moves.special;
    const hit=s.events.find(e=>e.type==='damage');
    assert.equal(!!hit,x===450);
    assert.equal(shots[1].frame,hit?.frame??m.startup+m.life-1);
    end.add(shots[1].clip);
  }
  assert.equal(end.size,2);
});

test('a late display preserves aim and fire spacing while mute and pauses leave no queued replay',()=>{
  const {r,match}=arena();
  const take=muted=>{
    const s=match('quiet'),log=[];
    const toggle=()=>r.events.click({isTrusted:true});
    for(let t=1;t<=46;t++){
      if(muted&&(t===12||t===22))toggle();
      if(t<37)r.ctx.currentTime+=1/60;
      const n=r.played.length;
      r.E.step(s,[t===1?{slot:'special'}:{},{}]);
      r.api.versus(s);r.api.versus(s);
      for(const voice of r.played.slice(n))log.push(voice);
    }
    const delay=log.at(-1).at-log.at(-2).at;
    assert.ok(Math.abs(delay-9/60)<1e-8);
    r.api.silence();
    assert.ok(log.every(c=>c.stopped));
    return log.map(c=>c.playbackRate.value);
  };
  const full=take(false),muted=take(true);
  assert.equal(full.length,3);assert.deepEqual(muted,full.slice(1));
  const held=match('quiet');
  for(let i=0;i<15;i++)r.tick(held,i?{}:{slot:'special'});
  const n=r.played.length;
  held.frame++;r.ctx.currentTime+=.1;r.api.versus(held);
  assert.equal(r.played.length,n);
});

test('team assistance uses the reserve sight on the reserve clock',()=>{
  const {r,match,advance}=arena();
  runInNewContext(read('src/cqc-p74-tag-team.js'),r.root);
  const a=match(),b=match('quiet','fox');
  b.a.f.combat.assistSlot='special';
  const s=r.E.create(a.a.f,a.b.f,{training:true,teams:[[a.a.f,b.a.f],[a.b.f,b.b.f]]});
  s.a.meter=100;
  const played=advance(s,76,t=>[t===1?{teamAction:'assist'}:{},{}]);
  const start=s.events.find(e=>e.type==='start'&&e.slot==='special').frame;
  for(const t of [15,37,46]){
    const heard=played.filter(c=>c.frame===start+t-1);
    assert.equal(heard.length,1);
    assert.ok(heard[0].pan<(s.a.x-640)/800);
  }
});

test('a reflected ballistic-tagged knife retains its edge on both sides and on a close hit',()=>{
  const {r,match,advance}=arena();
  r.root.CQC_PROJECTILE_FLIGHT={effect(q,p){if(p.f.costume==='gala')return 'thrown-knife';}};
  for(const distance of [80,590]){
    const s=match('meryl_mgs1',distance===80?'meryl_mgs1':'fox');
    s.a.f.costume='gala';s.b.x=s.a.x+distance;
    const played=advance(s,95,t=>[t===1?{slot:'special'}:{},t===35?{slot:'specialBack'}:{}]);
    const impact=s.events.find(e=>e.type==='damage');
    assert.equal(impact.target,distance===80?1:0);
    const target=played.filter(c=>c.frame===impact.frame).at(-1);
    assert.equal(target.clip,r.api.core(r.ctx,'shieldCut'));
  }
});

test('dry and wet Chaff landings precede the cloud and a late sensor shutdown',()=>{
  const {r,match,advance}=arena();
  runInNewContext(read('src/cqc-pass7-combat-fidelity.js'),r.root);
  const kit=r.root.CQC_PASS7_COMBAT_FIDELITY;
  kit.attachEngine(r.E);
  r.root.CQC_OPTIQUE_MATIERES={wet:stage=>stage.wet};
  const bounces=new Set();
  for(const wet of [false,true]){
    const s=match('old_snake');
    const list=[s.a.f];kit.apply(list);s.a.f=list[0];
    s.b.f.visual.kind='machine';s.b.x=1170;s.stage={wet};
    const played=advance(s,86,t=>[t===1?{slot:'specialDown'}:{},{}]);
    assert.deepEqual(played.map(c=>c.frame).filter((_,i)=>i!==1),
      Array.from(s.events).filter(e=>['chaffProjectile','chaffDispersed'].includes(e.type)).map(e=>e.frame));
    assert.equal(played.length,3);
    bounces.add(played[1].clip);
    s.b.x=s.pass7Chaff.fields[0].x;
    const jam=advance(s,20);
    assert.equal(s.metrics.chaffElectronics,1);
    assert.equal(jam.length,1);assert.equal(jam[0].frame,87);
    assert.notEqual(jam[0].clip,played[2].clip);
  }
  assert.equal(bounces.size,2);
  const s=match('old_snake');
  const list=[s.a.f];kit.apply(list);s.a.f=list[0];s.b.x=655;
  const cut=advance(s,93,t=>[t===1?{slot:'specialDown'}:{},t===54?{slot:'light'}:{}]);
  const e=s.events.find(e=>e.type==='chaffDestroyed');
  assert.deepEqual(cut.map(v=>v.frame),[24,59,e.frame]);
  assert.ok(cut[0].pan>(s.a.x-640)/800);
  assert.ok(cut[2].pan<cut[1].pan);
  assert.ok(!s.metrics.chaffDispersed);
});

test('a mine that triggers as it arms has a single release and an EMP grenade only discharges at its fuse',()=>{
  const {r,match,advance}=arena();
  for(const close of [false,true]){
    const s=match();
    const def={kind:'trap',slot:'special',tag:'snare',reach:90,damage:280,level:'low'};
    s.traps.push({id:s.nextId++,x:close?s.b.x:620,y:r.E.FLOOR,life:100,owner:0,def,age:0,arm:6});
    const played=advance(s,8);
    assert.equal(played.length,1);assert.equal(played[0].frame,6);
    assert.equal(!!s.metrics.trapTrigger,close);
    if(close)assert.equal(played[0].clip,r.api.core(r.ctx,'wireTriggered'));
  }
  const s=match('raiden_mgs2');
  const played=advance(s,94,t=>[t===1?{slot:'specialDown'}:{},{}]);
  const detonation=s.events.find(e=>e.type==='explosion');
  assert.notEqual(played[0].clip,r.api.core(r.ctx,'sahelInterrupt'));
  assert.equal(played.at(-1).clip,r.api.core(r.ctx,'sahelInterrupt'));
  assert.equal(played.filter(t=>t.frame===detonation.frame).length,1);
  assert.notEqual(played[0].clip,played.at(-1).clip);
});

test('the eight-voice detail budget leaves room for both launch and contact under load',()=>{
  const {r,match}=arena(),s=match('quiet');
  const step=()=>{
    r.ctx.currentTime+=1/60;
    r.E.step(s,[s.frame?{}:{slot:'special'},{}]);
    r.api.versus(s);
  };
  const def={kind:'trap',slot:'specialDown',tag:'snare',reach:90,damage:280,level:'low'};
  s.traps.push({id:s.nextId++,x:540,y:r.E.FLOOR,life:100,owner:0,def,age:0,arm:15});
  while(s.frame<15)step();
  const [trap,sight]=r.played;
  assert.ok(trap&&sight);
  // This rig holds every active voice until explicitly stopped.
  for(let n=0;n<10;n++){
    r.ctx.currentTime+=.1;
    r.api.impact('hit',640);
  }
  assert.equal(r.api.status().active,12);
  while(s.frame<37)step();
  assert.equal(r.played.length,12);
  while(s.frame<46)step();
  assert.equal(r.played.length,13);
  assert.equal(r.api.status().active,12);
  assert.ok(trap.stopped);
  while(s.frame<81)step();
  assert.equal(s.metrics.damage,1);
  assert.equal(r.played.length,14);
  assert.equal(r.api.status().active,12);
  assert.ok(sight.stopped);
  r.api.silence();
  assert.equal(r.api.status().active,0);
});
