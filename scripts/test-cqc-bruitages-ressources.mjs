import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const fighters=JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const fighter=id=>fighters.find(f=>f.uid==='core__'+id);
const graph=()=>({connect(to){this.to=to;},disconnect(){}});
const log=[],listeners={};
let device;
class AudioContext {
  constructor(){device=this;}
  state='running';destination={};currentTime=0;sampleRate=48000;
  createGain(){return {...graph(),gain:{}};}
  createDynamicsCompressor(){return {...graph(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
  createStereoPanner(){return {...graph(),pan:{}};}
  createBuffer(channels,n,rate){
    assert.equal(channels,1);assert.equal(rate,32000);
    const data=new Float32Array(n);
    return {duration:n/rate,getChannelData:()=>data};
  }
  createBufferSource(){
    return {...graph(),playbackRate:{},start(){log.push(this);},stop(){this.stopped=true;}};
  }
}
const listen=(type,fn)=>{listeners[type]=fn;};
const localStorage={getItem(){},setItem(){}};
const document={hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})};
const root=createContext({document,AudioContext,localStorage,addEventListener:listen});
root.window=root;
function catalog(){
  const raw=read('src/cqc-sprite-catalog.js');
  return JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
}
root.CQC_COMBAT_SPRITE_CATALOG=catalog();
// A few techniques are replaced on boot, notably the stars and the second
// card gesture. Read the actual command tables after the combat passes.
runInContext(read('src/cqc-canonical-combat-reprise.js'),root);
root.CQC_CANONICAL_COMBAT_REPRISE.apply(fighters);
for(let pass=3;pass<=10;pass++){
  if(pass>3&&pass<10)runInContext(read('src/cqc-pass'+pass+'-native-origins.js'),root);
  if(pass===10)for(const kind of ['origins','contracts'])runInContext(read('src/cqc-pass10-source-'+kind+'.js'),root);
  runInContext(read('src/cqc-pass'+pass+'-combat-fidelity.js'),root);
  root['CQC_PASS'+pass+'_COMBAT_FIDELITY'].apply(fighters);
}
delete root.CQC_COMBAT_SPRITE_CATALOG;
for(const file of ['pass8-combat-engine','bruitages'])runInContext(read('src/cqc-'+file+'.js'),root);
const sound=root.CQC_BRUITAGES,E=root.CQCCombat048Pass8;
sound.mount({classList:{contains:()=>false},after(){}});
listeners.keydown({isTrusted:true});

function duel(id,side,resource,slot='utility',offset) {
  const who=fighter(id),other=fighter('solid');
  const s=E.create(side?other:who,side?who:other,{training:true,freeMeter:true});
  const p=side?s.b:s.a,d=side?s.a:s.b,action=p.f.combat.moves[slot];
  const target=action.startup,hit=target+offset-d.f.combat.moves.light.startup+1;
  p.r=resource;
  if(Number.isFinite(offset)){s.a.x=604;s.b.x=676;}
  assert.ok(E.start(s,p,slot),id);
  device.currentTime+=.8;log.length=0;
  const played=[];
  for(let i=1;i<=target+3;i++){
    if(i===hit)assert.ok(E.start(s,d,'light'));
    E.step(s,[E.empty(),E.empty()]);device.currentTime+=1/60;
    const before=log.length,old=p.r;
    sound.versus(s);sound.versus(s);
    assert.equal(p.r,old);
    for(const src of log.slice(before))played.push({t:s.frame,node:src});
  }
  return {p,target,played};
}
function at(move,name,n=1){
  const events=move.played.filter(v=>v.node.buffer===sound.effect(device,name));
  assert.equal(events.length,n,name);
  for(const event of events){
    assert.equal(event.t,move.target);
    assert.equal(Math.sign(event.node.to.pan.value),move.p.slot?1:-1);
  }
}

test('Versus distingue le soin des mécanismes et place chacun au vrai pas d’activation',()=>{
  for(const [id,n,want]of [
    ['meryl_mgs1',0,'reload'],['machinegun_kid',1,'belt'],['shotmaker',2,'rack'],['ocelot',2,'drum'],
    ['quiet',0,'chamber'],['redblaster_mg2',1,'canister'],['ninja_mg2',0,'stars'],
    ['khamsin',99,'purge'],['python_mpo',74,'coolant'],['raven',90,'vent'],['raven',17,'bleed'],['raven',0,'latch'],
    ['olga_ninja',10,'coupler'],['runner_mg2',5,'breath'],['mantis',10,'focus'],['pain',10,'hive'],
    ['teliko',70,'discard'],['venus',98,'discard']
  ])for(const side of [0,1]){
    const move=duel(id,side,n);
    assert.equal(move.played.length,1,id);at(move,want);at(move,'heal',0);
  }
});

test('Les deux gestes de Vénus, la dernière interruption et la frappe simultanée sont distincts',()=>{
  for(const side of [0,1]){
    for(const [id,slot,n,sample]of [
      ['venus','specialForward',82,'card'],['venus','utility',82,'discard'],
      ['raven','utility',17,'bleed'],['raven','utility',0,'latch'],['quiet','utility',1,'chamber']
    ])for(const offset of [-1,0,1]){
      const move=duel(id,side,n,slot,offset);
      at(move,sample,offset<0?0:1);
      if(offset<=0)assert.equal(move.p.attack,null);
      at(move,'heal',0);
    }
  }
});

test('Le silence, la perte de visibilité et le retour ne font pas rejouer le chargement',()=>{
  listeners.click({isTrusted:true});
  assert.equal(duel('quiet',0,1).played.length,0);
  listeners.click({isTrusted:true});
  document.hidden=true;
  assert.equal(duel('raven',0,99).played.length,0);
  document.hidden=false;
  const next=duel('raven',1,99);
  at(next,'vent');assert.equal(next.played.length,1);
});

const core=createContext({});
core.window=core;
const html=read('modules/core-v032.html');
runInContext(html.slice(html.indexOf('const CATALOG='),html.indexOf('const CHRONICLES=')),core);
const manifest=JSON.parse(html.split('const AUDIO_EVENTS=')[1].split(';')[0].replaceAll("'",'"'));

function replay(id,name,side,resource){
  const scene=core.createMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,seed:1975,
    player:side?'solid':id,opponent:side?id:'solid'});
  const p=scene.fighters[side],m=core.getMove(p,name);
  p.resource=resource;
  assert.ok(core.beginMove(scene,p,name));
  const signals=[];
  for(let i=1;i<=m.startup+m.active+m.recovery+2;i++){
    core.stepMatch(scene,[{press:[]},{press:[]}]);
    const old=JSON.stringify(scene.events);
    for(const e of scene.events)if(manifest.includes(e.type)){
      const sample=sound.core(device,e.type,e,scene,core.getMove);
      signals.push({frame:scene.frame,sample});
    }
    const emit=(clip,x)=>{
      assert.equal(x,p.x);
      signals.push({frame:scene.frame,sample:sound.effect(device,clip)});
    };
    scene.paused=true;sound.observeCore(scene,core.getMove,emit);
    scene.paused=false;sound.observeCore(scene,core.getMove,emit);sound.observeCore(scene,core.getMove,emit);
    assert.equal(JSON.stringify(scene.events),old);
  }
  return signals;
}
function expect(signals,frames,name){
  assert.deepEqual(signals.map(k=>k.frame),frames,name);
  for(const k of signals)assert.ok(k.sample&&k.sample===sound.effect(device,name),name);
}

test('Le Core insère une cartouche par compartiment disponible, sans cycle supplémentaire',()=>{
  for(const side of [0,1]){
    for(const n of [0,1,5,6]){
      expect(replay('ocelot_mgs1','cylinder',side,n),Array.from({length:6-n},(_,i)=>14*(i+1)),'cartridge');
    }
    expect(replay('shotmaker','ohShells',side,0),[22,44,66,88],'shell');
    expect(replay('shotmaker','ohShells',side,3),[22],'shell');
  }
});

test('Le Core traite les défausses, la pression, la reprise de souffle et le carburant sur leurs évènements',()=>{
  for(const side of [0,1])for(const [id,move,n,clip]of [
    ['runner_mg2','zgRecover',8,'breath'],['teliko','acReplan',70,'discard'],['fury','refuel',6,'fuel'],
    ['python_mpo','poCoolant',12,'coolant'],['raven','vent',0,'latch'],['raven','vent',28,'bleed'],
    ['raven','vent',99,'vent'],['pyro','gbPyroVent',24,'bleed'],['pyro','gbPyroVent',97,'vent']
  ]){
    const signals=replay(id,move,side,n);
    const scene=core.createMatch({mode:'training',player:id,opponent:'solid'}),m=core.getMove(scene.fighters[0],move);
    expect(signals,[m.startup+m.active+m.recovery+1],clip);
  }
});
