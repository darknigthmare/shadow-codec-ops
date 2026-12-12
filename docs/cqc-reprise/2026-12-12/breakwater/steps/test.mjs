/* Mix and animation contracts. Node plays the real combat clock through a
   recording graph. Neither audio hardware nor display timing affects results. */
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const base=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFileSync(new URL(file,base),'utf8');
const mixer=read('originals/veilbreak/battle-audio.js');
const {fighters,stages}=JSON.parse(read('data/veilbreak-content.json'));
const stage=stages[0].id;
const hash=arr=>createHash('sha256').update(arr).digest('hex');

function rig(real=false){
  const events={},requests=[],values=new Map();
  const node=()=>({connect(n){this.output=n},disconnect(){this.output=null}});
  const listen=(key,f)=>{events[key]=f};
  let device,alloc=0;
  class Context {
    sampleRate=48000;
    state='running';
    destination={};
    currentTime=0;
    constructor(){device=this}
    createGain(){return this.gain={...node(),gain:{}}}
    createStereoPanner(){return {...node(),pan:{}}}
    createDynamicsCompressor(){return {...node(),threshold:{},ratio:{},attack:{},release:{},knee:{}}}
    createBuffer(channels,length,rate){
      alloc++;
      const data=Array.from({length:channels},()=>new Float32Array(length));
      return {rate,length,data,getChannelData:i=>data[i]};
    }
    createBufferSource(){
      return {...node(),playbackRate:{value:1},start(){
        requests.push({node:this,pan:this.output.pan?.value,at:device.currentTime});
      },stop(){this.stopped=true}};
    }
  }
  const doc={hidden:false,addEventListener:listen};
  const globals=vm.createContext({
    document:doc,Math,AudioContext:Context,addEventListener:listen,
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
  });
  vm.runInContext(mixer,globals);
  const api=globals.VeilbreakAudio.create({addEventListener:listen,setAttribute(){}});
  if(real)for(const path of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-walk.js'])
    vm.runInContext(read(path),globals);
  else globals.VeilbreakWalk={motion:p=>p.motion};
  const actor=x=>({x,f:fighters[0],onGround:true,life:100});
  const state={a:actor(200),b:actor(1040),round:1,phase:'fight',frame:0};
  function advance(frame,contact='near',other=null,delta=4){
    state.frame=frame;
    state.a.motion={contact,delta,frame,stride:180};
    state.b.motion={contact:other,delta:-delta,frame,stride:180};
    if(device)device.currentTime=frame/60;
  }
  return {api,get ctx(){return device},get alloc(){return alloc},requests,events,values,doc,state,globals,advance};
}

test('400 dry, declicked mono contacts distinguish 20 floors, 10 agents and both feet',()=>{
  const r=rig();
  const render=r.globals.VeilbreakAudio.stepBuffer;
  r.api.unlock();
  const modes=new Set();
  for(const s of stages)for(const f of fighters)for(const contact of ['near','far']){
    const b=render(r.ctx,f.id,s.id,contact);
    assert.ok(b,f.id+' '+s.id);
    assert.equal(b.data.length,1);
    assert.equal(b.rate,24000);
    assert.ok(b.length/b.rate<.2);
    const a=b.data[0];
    assert.equal(a[0],0);
    assert.equal(a.at(-1),0);
    assert.ok(a.every(Number.isFinite));
    const peak=Math.max(...a.map(Math.abs));
    assert.ok(peak>.06&&peak<.82,peak);
    modes.add(hash(a));
  }
  assert.equal(modes.size,400);
  assert.equal(render(r.ctx,'bad',stage,'near'),null);
  assert.equal(render(r.ctx,fighters[0].id,'bad','far'),null);
  assert.equal(render(r.ctx,fighters[0].id,stage,0),null);
  assert.equal(r.requests.length,0);
});

test('same-frame mirror contacts stay separate, with screen pan and no repeated foot on tiny reversals',()=>{
  const r=rig(),{api,state,advance,requests}=r;
  r.events.keydown();
  advance(1,'near','near');
  assert.equal(api.steps(state,stage),2);
  assert.equal(api.steps(state,stage),0);
  assert.equal(requests[0].node.buffer,requests[1].node.buffer);
  assert.ok(requests[0].pan<0&&requests[1].pan>0);
  assert.equal(r.alloc,1);
  for(let n=2;n<=7;n++){
    advance(n,'far',null,n%2?-1:1);
    assert.equal(api.steps(state,stage),0);
  }
  advance(8,'far');
  assert.equal(api.steps(state,stage),1);
  advance(15);
  r.ctx.currentTime=8/60+.032;
  assert.equal(api.steps(state,stage),0);
  advance(22);
  assert.equal(api.steps(state,stage),1);
  assert.equal(r.alloc,2);
  assert.equal(requests.at(-1).node.buffer,requests[0].node.buffer);
  assert.notEqual(requests.at(-1).node.playbackRate.value,requests[0].node.playbackRate.value);
  const floor2=stages[1].id;
  advance(29);
  assert.equal(api.steps(state,floor2),1);
  assert.notEqual(hash(requests.at(-1).node.buffer.data[0]),hash(requests[0].node.buffer.data[0]));
  assert.equal(r.alloc,3);
  assert.equal(api.snapshot().steps,5);
});

test('no step before interaction, during pause or offscreen, no backlog on resume or after unload',()=>{
  const r=rig(),{api,state,advance,events,doc,values}=r;
  const step=()=>api.steps(state,stage);
  advance(1);
  assert.equal(step(),0);
  assert.equal(r.ctx,undefined);
  events.keydown();
  assert.equal(step(),0);
  advance(14);
  assert.equal(step(),1);
  api.silence();
  assert.equal(api.snapshot().active,0);
  state.paused=true;advance(24);
  assert.equal(step(),0);
  state.paused=false;
  assert.equal(step(),0);
  events.click();
  advance(38);assert.equal(step(),0);
  events.click();
  assert.equal(step(),0);
  const key='cqc-v044-profile';
  for(const [masterVolume,sfxVolume] of [[0,100],[100,0],[50,25]]){
    values.set(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));
    events.storage({key});
    advance(state.frame+12);
    assert.equal(step(),masterVolume&&sfxVolume?1:0);
    assert.equal(r.ctx.gain.gain.value,.8*masterVolume*sfxVolume/10000);
  }
  doc.hidden=true;events.visibilitychange();
  assert.equal(api.snapshot().active,0);
  advance(88);assert.equal(step(),0);
  doc.hidden=false;
  assert.equal(step(),0);
  events.pagehide({persisted:false});
  advance(104);assert.equal(step(),0);
});

test('foreign profiles, stale poses, teleports, air, hit reactions and inactive rounds stay silent',()=>{
  const r=rig(),{api,state,advance}=r;
  api.unlock();
  for(const patch of [{onGround:false},{life:0},{hit:3},{blockstun:1},{crouch:true},{attack:{}},
    {f:{id:'vb_enemy_tripod_tug'}}]){
    const a=state.a;
    state.a={...a,...patch};advance(state.frame+12);
    assert.equal(api.steps(state,stage),0);
    state.a=a;
  }
  for(const delta of [0,NaN,340,-210]){
    advance(state.frame+12,'near',null,delta);
    assert.equal(api.steps(state,stage),0);
  }
  advance(151);state.a.motion.frame--;
  assert.equal(api.steps(state,stage),0);
  advance(166,'unknown');assert.equal(api.steps(state,stage),0);
  advance(181);assert.equal(api.steps(state,'unknown'),0);
  for(const phase of ['intro','roundEnd']){
    state.phase=phase;advance(state.frame+12);
    assert.equal(api.steps(state,stage),0);
  }
  state.phase='fight';state.finished=true;
  advance(220);assert.equal(api.steps(state,stage),0);
  assert.equal(r.alloc,0);
});

test('walking preserves three available combat voices and never displaces a victory cue',()=>{
  const r=rig();
  r.api.unlock();
  for(let n=1;n<=12;n++){
    r.advance(n*12);
    r.api.steps(r.state,stage);
  }
  assert.equal(r.api.snapshot().active,9);
  assert.ok(r.api.panelCue('vb_boss_stilt_04',0,'land'));
  assert.ok(r.api.panelCue('vb_boss_stilt_04',1,'land'));
  assert.ok(r.api.finalCue(fighters[0].id,2,true,'contact'));
  assert.equal(r.api.snapshot().active,12);
  r.api.silence();
  assert.ok(r.requests.every(r=>r.node.stopped));
});

test('Pass8 motion and sound use the same touchdown ticks in both directions for every agent',()=>{
  const r=rig(true),E=r.globals.CQCCombat048Pass8,W=r.globals.VeilbreakWalk;
  r.api.unlock();
  let elapsed=0;
  for(const [i,f] of fighters.entries()){
    const s=E.create(f,fighters[(i+1)%fighters.length],{training:true,skipIntro:true});
    const contacts=new Set();
    W.advance(s,E.onField(s));
    for(let n=0;n<200;n++){
      const left=n>=80&&n<180;
      E.step(s,[{...E.empty(),left,right:n<70},E.empty()]);
      W.advance(s,E.onField(s));
      r.ctx.currentTime=(elapsed++)/60;
      const m=W.motion(s.a);
      const old=JSON.stringify([s.a.x,s.a.y,s.a.vx,s.frame,s.a.life,m]);
      const count=r.api.steps(s,stage);
      if(m?.contact){
        contacts.add((left?'back/':'front/')+m.contact);
        assert.equal(count,1,f.id+' '+n);
      }else assert.equal(count,0);
      assert.equal(r.api.steps(s,stage),0);
      assert.equal(JSON.stringify([s.a.x,s.a.y,s.a.vx,s.frame,s.a.life,m]),old);
      if(count)r.requests.at(-1).node.onended();
    }
    assert.equal(contacts.size,4,f.id);
  }
});
