import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const script=await readFile(new URL('originals/veilbreak/battle-audio.js',root),'utf8');
const read=async f=>JSON.parse(await readFile(f,'utf8'));
const roster=await read(new URL('data/veilbreak-content.json',root));
const evidence=await read(new URL('../../cadence/audio/low/audit.json',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function setup(id='vb_switchback'){
  const history=[],listeners={},storage=new Map();
  const listen=(k,f)=>listeners[k]=f;
  const graph=()=>({connect(n){this.target=n},disconnect(){this.target=null}});
  let ctx;
  class AudioContext{
    constructor(){ctx=this}
    sampleRate=48000;
    state='running';
    destination={};
    currentTime=0;
    createGain(){return this.output={...graph(),gain:{}}}
    createStereoPanner(){return {...graph(),pan:{}}}
    createDynamicsCompressor(){return {...graph(),threshold:{},ratio:{},attack:{},release:{},knee:{}}}
    createBuffer(channels,size){
      this.currentTime+=this.renderLag||0;
      const samples=Array.from({length:channels},()=>new Float32Array(size));
      return {getChannelData:i=>samples[i]};
    }
    createBufferSource(){
      return {...graph(),playbackRate:{},start(){history.push({node:this,pan:this.target.pan.value})},stop(){this.stopped=true}};
    }
  }
  const doc={hidden:false,addEventListener:listen};
  const globals={AudioContext,Math,document:doc,addEventListener:listen,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  runInNewContext(script,globals);
  const api=globals.VeilbreakAudio.create({addEventListener:listen,setAttribute(){}});
  const actor=x=>({x,onGround:true,f:roster.fighters.find(f=>f.id===id)||{id}});
  const state={a:actor(110),b:actor(400),phase:'fight',events:[],projectiles:[],fx:[],frame:0};
  const advance=(frame,...events)=>{
    state.frame=frame;
    state.events.push(...events.map(e=>({frame,...e})));
    const copy=JSON.stringify(state);
    if(ctx)ctx.currentTime=frame/60;
    api.tick(state);api.tick(state);
    assert.equal(JSON.stringify(state),copy);
  };
  return {state,advance,doc,api,get ctx(){return ctx},history,listeners,storage};
}
const start=(actor=0,slot='low')=>({type:'start',actor,slot});
const active=(actor=0,slot='low',kind='melee')=>({type:'activate',actor,slot,kind});

test('each catalogue wind-up uses only its own buffer, including across interrupted activations',()=>{
  assert.equal(sha(script),evidence.sourceSHA256);
  const fingerprints=new Set();
  for(const {id,slot,durationMs,sources} of evidence.rows){
    const t=setup(id);
    t.api.unlock();
    t.advance(1,start(0,slot));
    assert.equal(t.history.length,1);
    const sample=t.history[0].node.buffer.getChannelData(0);
    assert.equal(sample.length/48,durationMs);
    assert.ok(sample.every(Number.isFinite));
    fingerprints.add(sha(sample));
    t.advance(18,active(0,slot,slot==='low'?'melee':'mobility'));
    assert.equal(t.history.length,sources);
    t.advance(20);
    t.advance(53,start(0,slot));
    assert.equal(t.api.snapshot().lowCues,2);
    assert.equal(t.history[1].node.buffer,t.history[0].node.buffer);
  }
  assert.equal(fingerprints.size,11);
});

test('simultaneous same-side mirror gestures each get their own position, impacts stay independent',()=>{
  const t=setup();
  t.api.unlock();
  t.advance(1,start(0),start(1));
  assert.equal(t.history.length,2);
  assert.ok(t.history[0].pan<t.history[1].pan&&t.history[1].pan<0);
  assert.equal(t.history[0].node.buffer,t.history[1].node.buffer);
  t.advance(12,active(0),active(1),{type:'damage',actor:1,target:0,amount:0,blocked:true});
  assert.equal(t.history.length,3);
  assert.equal(t.api.snapshot().lowCues,2);
});

test('rejected input, mute, pause, hidden page and shutdown do not restart a gesture',()=>{
  const t=setup();
  t.advance(1,start());
  t.api.unlock();t.advance(13,active());
  assert.equal(t.history.length,0);
  t.advance(30,{type:'denied',actor:0,slot:'specialDown'});
  assert.equal(t.api.snapshot().lowCues,0);
  t.advance(80,start());
  t.api.silence();
  assert.ok(t.history.at(-1).node.stopped);
  t.advance(98,active());
  t.listeners.click();t.advance(125,start());
  t.listeners.click();t.advance(144,active());
  t.doc.hidden=true;t.advance(160,start());
  t.doc.hidden=false;t.advance(174,active());
  t.state.paused=true;t.advance(217,start());
  t.state.paused=false;t.advance(240,active());
  t.listeners.pagehide({persisted:false});t.advance(286,start());
  assert.equal(t.api.snapshot().lowCues,1);
  assert.equal(t.api.snapshot().active,0);
});

test('master and SFX volumes still apply and unregistered moves retain generic activation',()=>{
  const t=setup('vb_latch');t.api.unlock();
  const profile=(masterVolume,sfxVolume)=>{
    const key='cqc-v044-profile';
    t.storage.set(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));t.listeners.storage({key});
  };
  profile(0,100);t.advance(1,start());
  profile(100,0);t.advance(60,start());
  assert.equal(t.history.length,0);
  profile(40,50);t.advance(120,start());
  assert.ok(Math.abs(t.ctx.output.gain.value-.16)<1e-8);
  t.advance(150,start(0,'specialDown'));
  assert.equal(t.history.length,1);
  t.advance(165,active(0,'specialDown','mobility'));
  assert.equal(t.history.length,2);
  const other=setup('unknown');other.api.unlock();
  other.advance(1,start());
  assert.equal(other.history.length,0);
  other.advance(10,active());
  assert.equal(other.history.length,1);
  assert.equal(other.api.snapshot().lowCues,0);
});

test('cold-buffer latency cannot exhaust the debounce window before playback',()=>{
  const t=setup();
  t.api.unlock();
  t.ctx.renderLag=.075;
  assert.ok(t.api.debrisCue('vb_boss_stilt_04',0,false));
  assert.equal(t.api.debrisCue('vb_boss_stilt_04',0,false),false);
  t.ctx.currentTime+=.030;
  assert.ok(t.api.debrisCue('vb_boss_stilt_04',0,false));
  t.advance(23,start(),start());
  assert.equal(t.api.snapshot().lowCues,1);
});
