import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read = f => readFileSync(new URL('../public/cqc/'+f,import.meta.url),'utf8');
const lib = name => read('src/cqc-'+name+'.js');
const vb = name => read('originals/veilbreak/battle-'+name+'.js');
const vs = JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const data = JSON.parse(read('data/veilbreak-content.json'));
const crew = [...data.fighters,...data.enemies,...data.bosses];

// A silent output device, with the two live game dispatchers and no timers.
function room(isVB=false) {
  const values=new Map(), listeners={}, active=new Set(), shots=[];
  let now=0, ctx, reduced=false;
  const listen=(k,f)=>{listeners[k]=f;};
  const link=()=>({connect(n){this.next=n;},disconnect(){}});
  class AudioContext {
    constructor(){ctx=this;}
    state='running';destination={};sampleRate=48000;
    get currentTime(){return now;}
    createGain(){return {...link(),gain:{}};}
    createStereoPanner(){return {...link(),pan:{}};}
    createDynamicsCompressor(){return {...link(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createBuffer(ch,n,rate){
      const samples=Array.from({length:ch},()=>new Float32Array(n));
      return {duration:n/rate,getChannelData:i=>samples[i]};
    }
    createBufferSource(){
      return {...link(),playbackRate:{value:1},start(at=now){
        this.end=at+this.buffer.duration/this.playbackRate.value;
        active.add(this);
        shots.push({buffer:this.buffer,pan:this.next.pan.value,at});
      },stop(){active.delete(this);}};
    }
  }
  const button={addEventListener:listen,setAttribute(){}};
  const doc={hidden:false,addEventListener:listen,createElement:()=>button};
  const root=createContext({AudioContext,document:doc,addEventListener:listen,
    localStorage:{getItem:key=>values.get(key),setItem:(k,v)=>values.set(k,v)},
    CQC_COMBAT_SPRITES:{strideEnabled:()=>!reduced},VeilbreakFX:{reducedMotion:()=>reduced}});
  root.window=root;
  if(isVB)for(const name of ['space','machines'])runInContext(vb(name),root);
  for(const name of ['pass8-combat-engine','garde','tranchant','tranchant-reperes'])runInContext(lib(name),root);
  runInContext(isVB?vb('audio'):lib('bruitages'),root);
  const api=isVB?root.VeilbreakAudio.create(button):root.CQC_BRUITAGES;
  if(!isVB)api.mount({classList:{contains:()=>false},after(){}});
  listeners.keydown({isTrusted:true});
  const engine=root.CQCCombat048Pass8;
  const get=id=>isVB?crew.find(f=>f.id==='vb_'+id):vs.find(f=>f.uid==='core__'+id);
  const duel=(id,side=0)=>engine.create(get(side?(isVB?'latch':'solid'):id),get(side?id:(isVB?'latch':'solid')),{training:true});
  function step(s,a={},b={}){
    engine.step(s,[a,b]);now+=1/60;
    for(const node of active)if(node.end<=now){active.delete(node);node.onended();}
    const first=shots.length;
    if(isVB){
      api.tick(s);api.tick(s);
      root.VeilbreakMachinery.advance(s,[s.a,s.b]);
      const packs=new Map([[s.a.f.id,{}],[s.b.f.id,{}]]);
      for(let i=0;i<2;i++)api.machineSteps(s,'vb_stage_customs_causeway',packs,reduced);
    }else{
      root.CQC_GARDE.versusStep(s,engine);
      api.versus(s);api.versus(s);
    }
    return shots.slice(first);
  }
  function run(s,frames,input,side=0) {
    const list=[];
    for(let i=1;i<=frames;i++){
      const [a,b]=input(i,s);
      for(const node of step(s,side?b:a,side?a:b))list.push({...node,t:i});
    }
    return list;
  }
  return {api,root,duel,step,run,listeners,doc,active,reduce:v=>{reduced=v;},clip:id=>api.effect(ctx,id)};
}
const vsRoom=room(), dock=room(true);
const stances=i=>[i<4||i>59?{}:i<23?{guard:true}:i<42?{guard:true,down:true}:{down:true},{}];

test('La pose libre atteint son appui réel une fois par changement dans les deux sens',()=>{
  for(const [r,id] of [[vsRoom,'solid'],[dock,'latch']])for(const side of [0,1]){
    const s=r.duel(id,side),list=r.run(s,90,stances,side);
    assert.deepEqual(list.map(n=>n.t),[8,27,47]);
    assert.equal(new Set(list.map(n=>n.buffer)).size,3);
    assert.ok(list.every(n=>Math.sign(n.pan)===(side?1:-1)));
    assert.equal(r.run(s,60,t=>[{guard:!!(t%2),down:!(t%2)},{}],side).length,0);
    r.reduce(true);
    assert.equal(r.run(r.duel(id,side),65,stances,side).length,0);
    r.reduce(false);
  }
});

test('Le vérin du châssis atteint la butée réelle. Une direction basse ne modifie pas sa charge',()=>{
  for(const id of ['boss_drydock_goliath','enemy_tripod_tug'])for(const side of [0,1]){
    const s=dock.duel(id,side),p=side?s.b:s.a;
    const list=dock.run(s,65,stances,side);
    assert.deepEqual(list.map(n=>n.t),[9]);
    const pos=p.x*dock.root.VeilbreakSpace.view(s).zoom;
    assert.equal(list[0].pan,Math.max(-.72,Math.min(.72,(pos-640)/800)));
    dock.reduce(true);
    assert.equal(dock.run(dock.duel(id,side),65,stances,side).length,0);
    dock.reduce(false);
  }
});

test('Pause, sourdine, onglet masqué, remise en jeu et posture interrompue ne rappellent aucun geste',()=>{
  for(const [r,id]of [[vsRoom,'solid'],[dock,'latch']])for(const mode of ['silence','pause','mute','hidden','skip','cut']){
    const s=r.duel(id);
    const list=r.run(s,42,i=>{
      if(i===6){
        if(mode==='silence')r.api.silence();
        if(mode==='mute')r.listeners.click({isTrusted:true});
        if(mode==='hidden'){r.doc.hidden=true;r.listeners.visibilitychange();}
        if(mode==='pause')s.paused=true;
        if(mode==='skip')s.frame+=7;
      }
      if(i===12){
        if(mode==='mute')r.listeners.click({isTrusted:true});
        r.doc.hidden=false;s.paused=false;
      }
      return [i>=3&&i<21&&(mode!=='cut'||i<6)?{guard:true}:i>=25?{down:true}:{},{}];
    });
    assert.deepEqual(list.map(n=>n.t),[30],mode);
  }
});

test('La garde juste, sa rupture et la tentative tardive laissent toute la place au contact',()=>{
  for(const [r,id]of [[vsRoom,'solid'],[dock,'latch']])for(const side of [0,1])for(const timing of [0,1])for(const hp of [1,100]){
    const s=r.duel(id,side),p=side?s.b:s.a,q=side?s.a:s.b;
    p.guard=hp;s.a.x=570;s.b.x=643;
    const frame=q.f.combat.moves.light.startup;
    const list=r.run(s,frame+24,i=>[{guard:i>=frame+timing},i===1?{slot:'light'}:{}],side);
    assert.equal(s.metrics.block||0,timing?0:1);
    assert.equal(s.metrics.guardBreak||0,!timing&&hp===1?1:0);
    assert.deepEqual(list.map(n=>n.t),[frame,frame]);
  }
});

test('Les parades distinguent les matériaux à vide et cèdent le pas au premier contact',()=>{
  const sets=[
    [vsRoom,['volgin','raiden','ocelot','monsoon','liquid','sam'],['inductionGuard','hfTurn','stockGuard','segments','wrist','scabbard']],
    [dock,['breakwater','pale_current','redline','lockstep','morrow_6','boss_switch_queen']]
  ];
  for(const [r,ids,names] of sets)for(const side of [0,1]){
    const buffers=new Set();
    for(const [idx,id] of ids.entries()){
      const idle=r.duel(id,side),p=side?idle.b:idle.a;
      const [slot,m]=Object.entries(p.f.combat.moves).find(([k,m])=>m.kind==='parry');
      const waiting=r.run(idle,m.startup+m.active+m.recovery,i=>[i===1?{slot}:{},{}],side);
      assert.deepEqual(waiting.map(v=>v.t),[m.startup],id);
      if(names)assert.equal(waiting[0].buffer,r.clip(names[idx]));
      buffers.add(waiting[0].buffer);
      const s=r.duel(id,side),q=side?s.a:s.b;
      s.a.x=550;s.b.x=628;
      const contact=q.f.combat.moves.heavy.startup;
      const sounds=r.run(s,contact+2,i=>[i===contact-m.startup+1?{slot}:{},i===1?{slot:'heavy'}:{}],side);
      assert.equal(s.metrics.parry,1,id);
      assert.equal(sounds.filter(v=>v.buffer===waiting[0].buffer).length,0,id);
      assert.deepEqual(sounds.map(v=>v.t),[contact,contact,contact],id);
      if(names)assert.equal(sounds.at(-1).buffer,r.clip('parry'));
    }
    assert.equal(buffers.size,ids.length);
  }
});

test('Une interception à la première image conserve le renvoi puis le véritable contact de retour',()=>{
  for(const side of [0,1]){
    const s=vsRoom.duel('olga_ninja',side),p=side?s.b:s.a;
    s.a.x=560;s.b.x=720;
    const m=p.f.combat.moves.specialBack,stamp=17;
    const out=vsRoom.run(s,27,i=>[i===stamp-m.startup+1?{slot:'specialBack'}:{},i===1?{slot:'special'}:{}],side);
    assert.equal(s.metrics.reflect,1);
    assert.deepEqual(out.filter(n=>n.t===stamp).map(n=>n.buffer),[vsRoom.clip('redirect')]);
    assert.equal(out.at(-1).buffer,vsRoom.clip('snap'));
    assert.equal(out.at(-1).t,s.events.find(e=>e.type==='damage').frame);
  }
});

test('Le Core met chaque mécanisme en place une seule fois avant une éventuelle interception',()=>{
  const h=createContext({});h.window=h;
  const html=read('modules/core-v032.html');
  runInContext(html.slice(html.indexOf('const CATALOG='),html.indexOf('const CHRONICLES=')),h);
  for(const [id,name,voice]of [['raiden','bladeParry','hfTurn'],['monsoon','magneticSplit','segments'],
    ['armstrong','nanoHarden','harden'],['pain','hornetGuard','swarmRise'],['fortune','magneticField','screenRise'],
    ['sundowner','reactiveShield','splint'],['old_snake','veteranCatch','wrist']]){
    for(const side of [0,1]){
      const s=h.createMatch({mode:'training',externalDummy:true,player:side?'solid':id,opponent:side?id:'solid'});
      const p=s.fighters[side],m=h.getMove(p,name);p.resource=100;
      assert.ok(h.beginMove(s,p,name));
      const heard=[];
      for(let i=1;i<=m.startup+m.active+2;i++){
        h.stepMatch(s,[{press:[]},{press:[]}]);
        const out=(key,x)=>heard.push([s.frame,key,x]);
        vsRoom.api.observeCore(s,h.getMove,out);vsRoom.api.observeCore(s,h.getMove,out);
      }
      assert.deepEqual(heard,[[m.startup,voice,p.x]],id);
    }
  }
});

test('Le blindage déployé sans coup diffère du choc absorbé dès la pose',()=>{
  for(const [r,id,slot]of [[vsRoom,'armstrong','specialDown'],[dock,'breakwater','special']]){
    for(const side of [0,1]){
      const quiet=r.duel(id,side),def=(side?quiet.b:quiet.a).f.combat.moves[slot];
      const wait=r.run(quiet,def.startup+10,i=>[i===1?{slot}:{},{}],side);
      assert.deepEqual(wait.map(v=>v.t),[def.startup]);
      for(const dt of [-1,0,2]){
        const s=r.duel(id,side),q=side?s.a:s.b,when=def.startup+dt;
        s.a.x=570;s.b.x=651;
        const log=r.run(s,when+3,i=>[i===1?{slot}:{},i===when-q.f.combat.moves.heavy.startup+1?{slot:'heavy'}:{}],side);
        assert.equal(s.metrics.armor||0,dt<0?0:1);
        assert.deepEqual(log.filter(v=>v.buffer===wait[0].buffer).map(v=>v.t),dt>0?[def.startup]:[]);
        assert.equal(log.filter(v=>v.t===when).length,2);
      }
    }
  }
});

test('Le désarmement reste à la main adverse quand la parade a lieu dès son ouverture',()=>{
  for(const side of [0,1]){
    const s=vsRoom.duel('boss',side),p=side?s.b:s.a,q=side?s.a:s.b;
    s.a.x=555;s.b.x=638;
    const when=q.f.combat.moves.heavy.startup;
    const log=vsRoom.run(s,when,i=>[
      i===when-p.f.combat.moves.specialBack.startup+1?{slot:'specialBack'}:{},i===1?{slot:'heavy'}:{}
    ],side);
    assert.equal(s.metrics.disarm,1);
    const clicks=log.filter(n=>n.buffer===vsRoom.clip('latch'));
    assert.equal(clicks.length,1);
    assert.equal(clicks[0].t,when);
    assert.equal(clicks[0].pan,(q.x-640)/800);
  }
});
