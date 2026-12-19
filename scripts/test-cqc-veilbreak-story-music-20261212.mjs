import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const code=read('originals/veilbreak/story-music.js');
const fighters=JSON.parse(read('data/veilbreak-content.json')).fighters;
const profile='cqc-v044-profile';
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function rig({delay=false,blocked=false}={}) {
  const events={}, it=new Set(), devices=[], notes=[];
  const on=(key,fn)=>{ events[key]=fn; };
  const button={hidden:true,addEventListener:on,setAttribute(k,v){this[k]=v;}};
  const dialog={open:true,addEventListener:on}, battle={hidden:true};
  const doc={hidden:false,addEventListener:on,
    getElementById:id=>({storyMusicButton:button,storyDialog:dialog,battleOverlay:battle})[id]};
  const settings={masterVolume:60,musicVolume:45,sfxVolume:0};
  function node() {return {connect(n){this.target=n;},disconnect(){this.target=null;}};}
  class Device {
    state='suspended';
    currentTime=0;
    destination={};
    constructor(){devices.push(this);}
    resume() {
      if(blocked) return Promise.reject(Error('denied'));
      if(delay) return new Promise(resolve=>{this.finish=resolve;});
      this.state='running';
      return Promise.resolve();
    }
    async close(){this.state='closed';}
    createGain(){
      const n={...node(),gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},
        setTargetAtTime(v){this.value=v;}}};
      this.output??=n;
      return n;
    }
    createPeriodicWave(){return {};}
    createDelay(){return {...node(),delayTime:{}};}
    createOscillator(){
      const d=this;
      return {...node(),frequency:{},setPeriodicWave(){},
        start(time){notes.push({time,pitch:this.frequency.value,scheduled:d.currentTime});},stop(){}};
    }
  }
  const context=vm.createContext({
    document:doc,AudioContext:Device,addEventListener:on,
    MutationObserver:class {constructor(fn){on('battle',fn);} observe(){}},
    localStorage:{getItem:key=>key===profile?JSON.stringify({settings}):null},
    setInterval(fn){it.add(fn);return fn;},clearInterval(fn){it.delete(fn);}
  });
  vm.runInContext(code,context);
  function time(t){devices.at(-1).currentTime=t;for(const tick of it)tick();}
  return {api:context.VeilbreakStoryMusic,events,doc,dialog,battle,settings,devices,it,notes,button,time};
}

test('the ten authorised endings share a finite theme and have individual replies',async()=>{
  const answers=new Set();
  for(const fighter of fighters) {
    const r=rig();
    r.events.click();
    assert.equal(r.devices.length,0);
    r.api.open(fighter.id);
    assert.equal(r.button.hidden,false);
    assert.equal(r.button['aria-pressed'],'false');
    assert.equal(r.devices.length,0);
    r.events.click();
    await settle();
    assert.equal(r.devices[0].output.gain.value,.27);
    assert.equal(r.it.size,1);
    assert.equal(r.button['aria-pressed'],'true');
    for(let i=1;i<=340;i++) r.time(i*.18);
    assert.equal(r.it.size,0);
    assert.equal(r.devices[0].state,'closed');
    assert.equal(r.button['aria-pressed'],'false');
    assert.ok(r.notes.length>180 && r.notes.every(n=>n.time>=n.scheduled && n.pitch>0));
    answers.add(r.notes.map(n=>n.pitch).join(','));
  }
  assert.equal(answers.size,10);
});

test('second click, agent change, hidden tab, battle and page exit stop all sound',async()=>{
  const r=rig();
  r.api.open('unknown');
  r.events.click();
  assert.equal(r.devices.length,0);
  r.api.open('vb_latch');
  for(const reason of ['toggle','change','hidden','battle','exit']){
    r.events.click();
    await settle();
    assert.equal(r.it.size,1);
    const device=r.devices.at(-1);
    if(reason==='toggle') r.events.click();
    if(reason==='change')r.api.open('vb_morrow_6');
    if(reason==='hidden'){r.doc.hidden=true;r.events.visibilitychange();r.doc.hidden=false;}
    if(reason==='battle'){r.battle.hidden=false;r.events.battle();r.battle.hidden=true;r.api.open('vb_redline');}
    if(reason==='exit')r.events.pagehide({});
    assert.equal(r.it.size,0);
    assert.equal(device.state,'closed');
    assert.equal(device.output.target,null);
  }
  r.api.open('vb_latch');
  r.events.click();
  assert.equal(r.devices.length,5);
});

test('volume changes and a failed audio device leave the reader usable',async()=>{
  const r=rig();
  r.api.open('vb_redline');
  r.events.click();
  await settle();
  r.settings.musicVolume=20;
  r.events.storage({key:profile});
  assert.equal(r.devices[0].output.gain.value,.12);
  r.settings.masterVolume=0;
  r.events.storage({key:profile});
  assert.equal(r.it.size,0);
  assert.ok(r.button.disabled);
  const s=rig({blocked:true});
  s.api.open('vb_latch');
  s.events.click();
  await settle();
  assert.ok(s.button.disabled);
  assert.equal(s.it.size,0);
  s.api.close();
  assert.ok(s.button.hidden);
});

test('late audio permission cannot restart a closed ending',async()=>{
  const r=rig({delay:true});
  r.api.open('vb_latch');
  r.events.click();
  r.api.close();
  r.devices[0].finish();
  await settle();
  assert.equal(r.it.size,0);
  assert.equal(r.notes.length,0);
  assert.ok(r.button.hidden);
});
