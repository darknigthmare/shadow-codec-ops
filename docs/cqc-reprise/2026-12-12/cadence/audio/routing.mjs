/* Pass8 owns round progression. Exercise its real transitions, including a
   double time-out and a victory credited to the computer. */
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFile(new URL(file,root),'utf8');
const mixer=await read('originals/veilbreak/battle-audio.js');
const catalog=JSON.parse(await read('data/veilbreak-content.json'));
const engine=await read('src/cqc-pass8-combat-engine.js');
const sha=node=>createHash('sha256').update(node.buffer.getChannelData(0)).digest('hex');
function setup(mode='local'){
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
    createBuffer(channels,size,rate){
      const samples=Array.from({length:channels},()=>new Float32Array(size));
      return {duration:size/rate,getChannelData:i=>samples[i]};
    }
    createBufferSource(){
      return {...graph(),playbackRate:{},start(){history.push({node:this,pan:this.target.pan.value})},stop(){this.stopped=true}};
    }
  }
  const doc={hidden:false,addEventListener:listen};
  const globals={AudioContext,Math,document:doc,addEventListener:listen,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  runInNewContext(mixer,globals);
  runInNewContext(engine,globals);
  const api=globals.VeilbreakAudio.create({addEventListener:listen,setAttribute(){}});
  const E=globals.CQCCombat048Pass8;
  const state=E.create(catalog.fighters[0],catalog.fighters[0],{mode,rounds:2,seed:10});
  const tick=()=>{
    if(ctx)ctx.currentTime+=1/60;
    E.step(state,[E.empty(),E.empty()]);
    const copy=JSON.stringify(state);
    api.tick(state);api.tick(state);
    assert.equal(JSON.stringify(state),copy);
  };
  const fight=()=>{while(state.phase==='intro')tick();assert.equal(state.phase,'fight')};
  const result=winner=>{
    state.timer=1;
    if(winner>=0)(winner?state.a:state.b).life=8800;
    const before=history.length;
    tick();
    assert.equal(state.phase,'roundEnd');
    assert.equal(state.roundWinner,winner);
    assert.equal(api.cue(winner<0?'draw':'win',winner<0?null:winner?state.b:state.a),false);
    assert.equal(history.length,before+1);
    const voice=history.at(-1);
    assert.ok(voice.node.buffer.duration<55/60);
    return voice;
  };
  const expire=()=>{for(let i=0;i<90;i++)tick()};
  return {api,state,history,tick,fight,result,expire,doc,storage,listeners,get ctx(){return ctx}};
}

test('round events and visual cues share one result, including after a draw, until the next round',()=>{
  const {api,state,history,tick,fight,result,expire}=setup();
  api.unlock();
  tick();
  assert.ok(api.cue('intro',state.a));
  assert.equal(api.cue('intro',state.a),false);
  fight();
  const tie=result(-1);
  assert.equal(tie.pan,0);
  expire();
  assert.ok(api.cue('intro',state.a));
  fight();
  const won=result(0);
  assert.ok(won.pan<0);
  assert.notEqual(sha(won.node),sha(tie.node));
  expire();
  fight();
  const decisive=result(0);
  assert.equal(decisive.node.buffer,won.node.buffer);
  for(let i=0;i<55;i++)tick();
  assert.equal(state.phaseT,35);
  assert.ok(api.cue('outro',state.a));
  assert.ok(history.at(-1).node.buffer.duration<35/60);
  assert.equal(api.cue('outro',state.a),false);
  for(let i=0;i<35;i++)tick();
  assert.ok(state.finished);
  assert.deepEqual({...api.snapshot().cadence},{intro:2,taunt:0,win:2,draw:1,outro:1});
});

test('both local sides get the same victory on their own speaker, the CPU victory falls',()=>{
  const local=setup(),cpu=setup('cpu');
  for(const t of [local,cpu]){t.api.unlock();t.fight()}
  const b=local.result(1),foe=cpu.result(1);
  local.expire();local.fight();
  const a=local.result(0);
  assert.ok(a.pan<0&&b.pan>0&&foe.pan>0);
  assert.equal(sha(a.node),sha(b.node));
  assert.notEqual(sha(b.node),sha(foe.node));
});

test('locked intro starts on a timely gesture only, never on a late gesture or after silence',()=>{
  for(const how of ['early','late','pause','mute']){
    const t=setup();
    t.tick();
    assert.equal(t.api.cue('intro',t.state.a),false);
    assert.equal(t.ctx,undefined);
    if(how==='late')while(t.state.phaseT>40)t.tick();
    if(how==='pause')t.api.silence();
    if(how==='mute'){t.listeners.click();t.listeners.click()}
    t.listeners.keydown();
    t.listeners.keydown();
    assert.equal(t.api.snapshot().cadence.intro,how==='early'?1:0,how);
  }
});

test('mirror taunts, rejected calls, mute, pause, hidden page and disposal respect the bus',()=>{
  const t=setup();
  const {api,state,history,doc,listeners}=t;
  api.unlock();
  t.fight();
  api.silence();
  for(const [kind,p]of [['draw',state.a],['win',null],['taunt',{}],['unknown',state.a]])
    assert.equal(api.cue(kind,p),false);
  for(const p of [state.a,state.b]){
    assert.ok(api.cue('taunt',p));
    assert.equal(api.cue('taunt',p),false);
  }
  assert.equal(history.at(-1).node.buffer,history.at(-2).node.buffer);
  assert.ok(history.at(-2).pan<0&&history.at(-1).pan>0);
  api.silence();
  assert.ok(history.at(-2).node.stopped&&history.at(-1).node.stopped);
  state.paused=true;assert.equal(api.cue('taunt',state.a),false);state.paused=false;
  doc.hidden=true;assert.equal(api.cue('taunt',state.a),false);doc.hidden=false;
  listeners.click();assert.equal(api.cue('taunt',state.a),false);listeners.click();
  const profile=(masterVolume,sfxVolume)=>{
    const key='cqc-v044-profile';
    t.storage.set(key,JSON.stringify({settings:{masterVolume,sfxVolume}}));listeners.storage({key});
  };
  profile(100,0);assert.equal(api.cue('taunt',state.a),false);
  profile(0,100);assert.equal(api.cue('taunt',state.a),false);
  profile(50,40);assert.ok(api.cue('taunt',state.a));
  assert.ok(Math.abs(t.ctx.output.gain.value-.16)<1e-8);
  listeners.pagehide({persisted:false});
  assert.equal(api.cue('taunt',state.b),false);
  assert.equal(api.snapshot().active,0);
  assert.equal(api.snapshot().cadence.taunt,3);
});
