import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext,runInContext} from 'node:vm';

const read = file => readFileSync(new URL('../public/cqc/' + file,import.meta.url),'utf8');
const vb = name => read('originals/veilbreak/' + name + '.js');
const data = JSON.parse(read('data/veilbreak-content.json'));
const actors = [...data.fighters,...data.enemies,...data.bosses];
const byId = id => actors.find(f => f.id === 'vb_' + id || f.id === id);
const profile = 'cqc-v044-profile';
const mixer = vb('battle-audio');

// Exercise the real spatial adapter, teams and Pass8. Only the Web Audio
// device and the controls for advancing the display clock are substitutes.
function rig() {
  const values = new Map(), events = {}, played = [], active = new Set();
  const listen = (key,fn) => { events[key]=fn; };
  const button = {addEventListener:listen,setAttribute(){}};
  const link = () => ({connect(node){this.output=node;},disconnect(){this.output=null;}});
  let device;
  class Device {
    constructor(){device=this;}
    sampleRate=48000;
    state='running';
    currentTime=0;
    destination={};
    createGain(){return {...link(),gain:{}};}
    createDynamicsCompressor(){return {...link(),threshold:{},ratio:{},knee:{},attack:{},release:{}};}
    createStereoPanner(){return {...link(),pan:{}};}
    createBuffer(channels,n,rate) {
      const samples=Array.from({length:channels},()=>new Float32Array(n));
      return {duration:n/rate,sampleRate:rate,getChannelData:i=>samples[i]};
    }
    createBufferSource() {
      return {...link(),playbackRate:{value:1},start(at=device.currentTime){
        this.at=at;
        this.end=at+this.buffer.duration/this.playbackRate.value;
        this.pan=this.output.pan?.value;
        played.push(this);active.add(this);
      },stop(){active.delete(this);this.stopped=true;}};
    }
  }
  const doc = {hidden:false,addEventListener:listen};
  const root = createContext({Math,AudioContext:Device,document:doc,addEventListener:listen,
    localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}});
  for (const name of ['src/cqc-p74-tag-team.js','originals/veilbreak/battle-space.js',
    'src/cqc-impacts.js','src/cqc-pass8-combat-engine.js']) runInContext(read(name),root);
  runInContext(mixer,root);
  const api=root.VeilbreakAudio.create(button), E=root.CQCCombat048Pass8;
  function duel(a='latch',b='breakwater',options={}) {
    return E.create(byId(a),byId(b),{training:true,freeMeter:true,freeResource:true,...options});
  }
  function step(s,a={},b={},time=device.currentTime+1/60) {
    E.step(s,[a,b]);
    device.currentTime=time;
    for (const voice of active) {
      if (voice.end>time) continue;
      active.delete(voice);voice.onended();
    }
    const n=played.length;
    api.tick(s);api.tick(s);
    return played.slice(n);
  }
  function run(s,frames,input=()=>[{},{}]) {
    const log=[];
    for (let i=0;i<frames;i++) {
      for (const node of step(s,...input(s.frame+1,s)))log.push({frame:s.frame,node});
    }
    return log;
  }
  const unlock=()=>events.pointerdown({isTrusted:true});
  return {api,E,duel,step,run,root,events,played,doc,values,unlock,get device(){return device;}};
}

const digest=buffer=>createHash('sha256').update(buffer.getChannelData(0)).digest('hex');

test('all live ammunition has a stable attack, including pairs released during one eight-tick paint',()=>{
  const r=rig(),voices=new Map();
  r.unlock();
  let shots=0,commands=0,volleys=0,warnings=0;
  for (const f of actors) for (const m of Object.values(f.combat.moves)) {
    if (m.kind!=='projectile')continue;
    const N=m.count||1;
    const travel=Array.from({length:N},(_,i)=>m.startup+i*(m.interval||0));
    const s=r.duel(f.id);
    const log=[],zero=r.device.currentTime;
    for (let t=1;t<=travel.at(-1);t++) {
      const now=t<m.startup?t:m.startup+8*Math.floor((t-m.startup)/8);
      const sounds=r.step(s,t===1?{slot:m.slot}:{},{},zero+now/60);
      for (const node of sounds)log.push({t,node});
    }
    const warn=m.startup>=24||m.tag==='precision';
    const prior=m.slot==='super'?[1]:[];
    if (warn)prior.push(m.startup-Math.min(10,Math.round(m.startup/4)));
    assert.deepEqual(log.filter(x=>x.t<m.startup).map(x=>x.t),prior,m.id);
    const start=log.find(x=>x.t===m.startup)?.node;
    assert.ok(start,m.id);
    const actual=log.filter(x=>x.node.buffer===start.buffer);
    assert.deepEqual(actual.map(x=>x.t),travel,m.id);
    if (m.interval<8 && N>1) {
      assert.ok(Math.abs((actual[1].node.at-start.at)*60-m.interval)<1e-6);
    }
    const key=digest(start.buffer);
    if (voices.has(m.asset_id))assert.equal(key,voices.get(m.asset_id));
    voices.set(m.asset_id,key);
    if (f.id==='vb_boss_drydock_goliath') {
      assert.ok(s.a.x>640 && start.pan<0);
      assert.ok(log.every(x=>Number.isFinite(x.node.pan)));
    }
    shots+=actual.length;commands++;volleys+=+(N>1);warnings+=+warn;
  }
  assert.deepEqual([commands,shots,volleys,warnings],[53,93,31,47]);
  assert.equal(voices.size,17);
  assert.equal(new Set(voices.values()).size,voices.size);
});

test('each of the nine traps arms on its live tick and an immediate trigger owns just one sound',()=>{
  const r=rig(),ends=new Map();
  r.unlock();
  for (const f of actors) for (const m of Object.values(f.combat.moves)) {
    if (m.kind!=='trap')continue;
    const at=m.startup+m.arm-1;
    for (const trigger of [false,true]) {
      const s=r.duel(f.id);s.a.x=230;s.b.x=trigger?320:860;
      const log=r.run(s,at+5,t=>[t===1?{slot:m.slot}:{},{}]);
      const sounds=log.filter(c=>c.frame>=m.startup);
      assert.deepEqual(sounds.map(c=>c.frame),[m.startup,at],m.id);
      assert.equal(!!s.metrics.trapTrigger,trigger,m.id);
      assert.ok(sounds[0].node.pan>(230-640)/800);
      assert.notEqual(sounds[0].node.buffer,sounds[1].node.buffer);
      if (trigger)ends.set(m.asset_id,sounds[1].node.buffer);
    }
  }
  assert.equal(new Set(ends.values()).size,4);
  const grenade=r.duel('enemy_cordon_grenadier');
  grenade.a.x=260;grenade.b.x=597;
  const log=r.run(grenade,92,t=>[t===1?{slot:'special'}:{},{}]);
  const fuse=grenade.events.find(e=>e.type==='explosion');
  assert.equal(grenade.metrics.damage,1);
  assert.equal(log.filter(v=>v.frame===fuse.frame).length,1);
});

test('the returning weight reverses audibly at its own position between its two contacts',()=>{
  const r=rig(),s=r.duel('boss_deadweight_oren','latch');
  r.unlock();
  s.a.x=245;s.b.x=480;
  const log=r.run(s,111,t=>[t===1?{slot:'special'}:{},{}]);
  const turn=s.events.find(e=>e.type==='return');
  const hits=Array.from(s.events).filter(e=>e.type==='damage').map(e=>e.frame);
  assert.equal(hits.length,2);
  assert.ok(hits[0]<turn.frame&&turn.frame<hits[1]);
  const back=log.filter(v=>v.frame===turn.frame);
  assert.equal(back.length,1);
  assert.ok(back[0].node.pan>log.find(v=>v.frame===hits[0]).node.pan);
  assert.notEqual(back[0].node.buffer,log.find(v=>v.frame===28).node.buffer);
});

test('only accepted links get their accents and the mixer leaves the full match untouched',()=>{
  const r=rig(),s=r.duel(),silent=r.duel();
  r.unlock();
  s.a.x=silent.a.x=410;s.b.x=silent.b.x=477;
  const links=[];
  for (let t=1;t<=77;t++) {
    const input=t===1?{slot:'light'}:r.E.linkFramesLeft(s.a,'heavy')?{slot:'heavy'}:
      r.E.linkFramesLeft(s.a,'specialForward')?{slot:'specialForward'}:{};
    const log=r.step(s,input);
    r.E.step(silent,[input,{}]);
    if (s.events.some(e=>e.frame===t&&e.type==='confirmCancel')) {
      assert.equal(log.length,1);
      links.push(log[0].buffer);
    }
  }
  assert.deepEqual(s,silent);
  assert.equal(links.length,2);
  assert.notEqual(links[0],links[1]);
  const whiff=r.run(r.duel(),50,n=>[n===1?{slot:'light'}:n===8?{slot:'heavy'}:{},{}]);
  assert.ok(!whiff.some(w=>links.includes(w.node.buffer)));
});

test('all boss transitions use the controller thresholds, with no opening, restoration or knockout echo',()=>{
  const r=rig(),client=vb('battle');
  r.unlock();
  const hooks=client.slice(client.indexOf('function updateBosses(){'),client.indexOf('function finish(){'));
  Object.assign(r.root,{actorsByUid:new Map(actors.map(f=>[f.uid,f])),bossState:new WeakMap(),sound:r.api,
    allMembers:s=>[s.a,s.b],phaseCue:()=>({}),clone:structuredClone});
  const update=runInContext(hooks+'; updateBosses',r.root);
  const voices=new Set();
  for (const f of data.bosses) {
    const s=r.duel('latch',f.id);
    r.root.state=s;
    for (const [life,index,play] of [
      [10000,0,false],[6701,0,false],[6700,1,true],[3401,1,false],[3400,2,true],
      [10000,0,false],[0,2,false]
    ]) {
      r.step(s);
      s.b.life=life;
      const count=r.played.length;
      update();update();
      assert.equal(r.root.bossState.get(s.b).index,index);
      assert.equal(r.played.length-count,Number(play),f.id);
      if (play) {
        const node=r.played.at(-1);
        assert.ok(node.pan>0);
        voices.add(node.buffer);
      }
    }
  }
  assert.equal(voices.size,4);
});

test('pending rounds remain aligned through mute and a focus loss clears scheduled sources',()=>{
  const r=rig(),s=r.duel('switchback');
  r.events.keydown({isTrusted:false});
  assert.equal(r.device,undefined);
  r.unlock();
  const toggle=()=>r.events.click({isTrusted:true});
  r.run(s,15,t=>[t===1?{slot:'special'}:{},{}]);
  toggle();
  assert.equal(r.run(s,6).length,0);
  toggle();
  const second=r.step(s);
  assert.equal(second.length,1);
  assert.equal(s.frame,22);
  const full=r.duel('switchback');
  r.run(full,15,t=>[t===1?{slot:'special'}:{},{}]);
  const at=r.device.currentTime;
  const voices=[];
  for (let t=16;t<=22;t++)voices.push(...r.step(full,{}, {},at));
  assert.equal(voices.length,2);
  assert.equal(second[0].playbackRate.value,voices[1].playbackRate.value);
  assert.ok(voices[1].at>at);
  r.events.blur();
  assert.equal(r.api.snapshot().active,0);
  assert.ok(voices.every(v=>v.stopped));
  const n=r.played.length;
  r.api.tick(full);
  assert.equal(r.played.length,n);
});

test('a held or interrupted wind-up cannot leak a lock after its live window',()=>{
  const r=rig(),s=r.duel('enemy_precision_collector');
  r.unlock();
  const lock=r.run(s,22,n=>[n===1?{slot:'special'}:{},{}]);
  assert.equal(lock.length,1);
  assert.equal(lock[0].frame,22);
  const n=r.played.length;
  s.frame++;r.device.currentTime+=.1;
  r.api.tick(s);
  assert.equal(r.played.length,n);
  const interrupted=r.duel('enemy_precision_collector');
  interrupted.a.x=470;interrupted.b.x=549;
  const sounds=r.run(interrupted,46,t=>[t===1?{slot:'special'}:{},t===1?{slot:'light'}:{}]);
  assert.equal(interrupted.a.attack,null);
  assert.ok(!interrupted.metrics.projectile);
  assert.ok(!sounds.some(v=>v.node.buffer===lock[0].node.buffer));
});

test('interception, an actual guard break and a support pair stay on the correct side',()=>{
  const r=rig(),s=r.duel('switchback');
  r.unlock();
  s.a.x=230;s.b.x=730;
  const cuts=r.run(s,80,t=>[t===1?{slot:'special'}:{},t===26?{slot:'light'}:{}]);
  const event=s.events.find(e=>e.type==='projectileDestroyed');
  const contact=cuts.filter(w=>w.frame===event.frame);
  assert.equal(contact.length,1);
  assert.ok(Math.abs(contact[0].node.pan)<.01);
  assert.equal(s.metrics.damage,1);

  const guard=r.duel();
  guard.a.x=400;guard.b.x=486;guard.b.guard=.2;
  const block=r.run(guard,40,t=>[t===1?{slot:'light'}:{},{guard:true}]);
  assert.equal(guard.metrics.guardBreak,1);
  assert.equal(block.length,2);
  assert.equal(block[0].frame,block[1].frame);

  const team=r.duel('latch','breakwater',{teams:[
    [byId('latch'),byId('switchback')],[byId('breakwater'),byId('morrow_6')]
  ]});
  team.a.meter=100;
  const voices=r.run(team,112,t=>[t===1?{teamAction:'assist'}:{},{}]);
  const shots=voices.filter(w=>w.node.buffer===cuts[0].node.buffer);
  const start=team.events.find(e=>e.type==='start'&&e.slot==='special');
  assert.deepEqual(shots.map(v=>v.frame),[start.frame+15,start.frame+21]);
  assert.ok(shots.every(v=>v.node.pan<(team.a.x-640)/800));
});

test('eleven machine drives accelerate with the live boss profile and keep one advance warning',()=>{
  const r=rig(),machines=data.bosses.filter(f=>f.visual.kind==='machine');
  r.unlock();
  assert.equal(machines.length,11);
  for (const f of machines) {
    const samples=[];
    for (const index of [0,1,2]) {
      const s=r.duel(f.id);
      s.a.f=structuredClone(s.a.f);
      const m=s.a.f.combat.moves.specialForward;
      for(let i=0;i<=index;i++)Object.assign(m,f.phases[i].combatOverrides.specialForward);
      const log=r.run(s,m.startup,t=>[t===1?{slot:'specialForward'}:{},{}]);
      const lead=Math.max(9,Math.round(m.startup*.32));
      assert.equal(log[0].frame,m.startup-lead);
      assert.equal(log[1].frame,m.startup);
      assert.notEqual(log[0].node.buffer,log[1].node.buffer);
      assert.ok(log[0].node.buffer.duration/log[0].node.playbackRate.value<lead/60);
      samples.push(log[1].frame);
    }
    assert.ok(samples[1]<samples[0]);
    assert.equal(samples[1],samples[2]);
  }
});

test('a guarded grenade has one release and visibility loss cancels its tail',()=>{
  const r=rig(),s=r.duel('enemy_cordon_grenadier','latch');
  s.a.x=260;s.b.x=597;
  r.unlock();
  const log=r.run(s,75,t=>[t===1?{slot:'special'}:{},{guard:t>50}]);
  const blast=s.events.find(e=>e.type==='explosion');
  assert.equal(s.metrics.block,1);
  assert.equal(log.filter(v=>v.frame===blast.frame).length,1);
  r.doc.hidden=true;
  r.events.visibilitychange();
  assert.equal(r.api.snapshot().active,0);
  assert.ok(log.at(-1).node.stopped);
  r.doc.hidden=false;
  assert.equal(r.run(s,20).length,0);
});
