import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=f=>readFileSync(new URL('../public/cqc/'+f,import.meta.url),'utf8');
const lib=n=>read('src/cqc-'+n+'.js');
const source=read('modules/unified-versus-v055.html');
const roster=JSON.parse(source.split('const FIGHTERS=')[1].split('];')[0]+']');

function rig(){
  const profile=new Map(),devices=[],voices=[],live=new Set();
  let time=0,tick=-1,focused=true;
  const links=()=>({connect(n){this.target=n;return n},disconnect(){}});
  class AudioContext {
    constructor(){devices.push(this)}
    state='running';destination={};sampleRate=48000;
    get currentTime(){return time}
    close(){this.state='closed'}
    createGain(){return {gain:{},...links()}}
    createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},...links()}}
    createStereoPanner(){return {pan:{},...links()}}
    createBuffer(c,n,rate){const a=new Float32Array(n);return{duration:n/rate,getChannelData:()=>a}}
    createBufferSource(){
      const ctx=this;
      return {ctx,playbackRate:{},...links(),start(at){
        this.end=at+this.buffer.duration/this.playbackRate.value;
        this.tick=tick;this.at=at;this.pan=this.target.pan?.value;live.add(this);voices.push(this);
      },stop(){live.delete(this)}};
    }
  }
  function target(){
    const listeners={},attrs={};
    return {addEventListener(k,f){(listeners[k]??=[]).push(f)},
      fire(k,e={isTrusted:true}){for(const f of listeners[k]||[])f(e)},
      setAttribute(k,v){attrs[k]=v},getAttribute:k=>attrs[k]};
  }
  const doc=()=>({...target(),hidden:false,createElement:target,hasFocus:()=>focused});
  const view=createContext({...target(),AudioContext,console,URL,document:doc(),
    localStorage:{getItem:k=>profile.get(k),setItem:(k,v)=>profile.set(k,v)}});
  view.window=view;
  for(const name of ['pass7-combat-fidelity','pass8-combat-fidelity','impacts','pass18-vfx-catalog',
    'pass19-new-vfx-catalog','pass18-vfx-bridge','projectile-flight','pass19-smoke-mechanics',
    'pass19-new-vfx-routes','p74-tag-team','pass8-combat-engine','visee','gestes','provocation',
    'sprite-renderer','tranchant','tranchant-reperes','bruitages','codex-visee'])runInContext(lib(name),view,{filename:name});
  const fx=view.CQC_BRUITAGES,engine=view.CQCCombat048Pass8;
  view.CQC_PASS19_NEW_EFFECTS.registerFighters(roster);
  view.CQC_PASS7_COMBAT_FIDELITY.attachEngine(engine);
  fx.mount({classList:{contains:()=>false},after(){}});
  const button=target(),dialog={...target(),open:true},frame={...target(),contentWindow:view};
  const page=createContext({...target(),document:{...doc(),getElementById:()=>frame}});
  runInContext(lib('codex-ecoute'),page);
  const reader=page.CQC_CODEX_ECOUTE.bind(button,dialog);
  function paint(f,p,t,before,max,gait,rate=1,study){
    tick=t;
    time+=Math.max(1,t-before)/60/rate;
    for(const node of live)if(node.end<=time){live.delete(node);node.onended?.()}
    reader.step(view,f,p,t,before,max,gait,study);
  }
  function move(f,slot,face=1,stride=1,rate=1){
    reader.stop();
    const m=f.combat.moves[slot],max=m.startup+m.active+m.recovery-1;
    const start=voices.length;
    for(let i=0;i<=max;i+=stride)paint(f,{face,moveSlot:slot},i,i?i-stride:-1,max,null,rate);
    return voices.slice(start);
  }
  const who=id=>roster.find(f=>f.uid==='core__'+id);
  const is=(v,k)=>assert.ok(Buffer.from(v.buffer.getChannelData(0).buffer).equals(
    Buffer.from(fx.effect(v.ctx,k).getChannelData(0).buffer)),k+' at '+v.tick);
  return {page,view,fx,reader,button,dialog,frame,voices,devices,live,paint,move,is,who,profile,focus:v=>{focused=v}};
}

test('La préécoute attend un geste de confiance et reste indépendante du match',()=>{
  const r=rig(),f=r.who('meryl_mgs1');
  const {button,devices,voices,fx,view}=r;
  const initial=JSON.stringify(fx.status());
  assert.equal(button.getAttribute('aria-pressed'),'false');
  r.move(f,'light');button.fire('click',{isTrusted:false});r.move(f,'light');
  assert.equal(devices.length,0);
  button.fire('click');
  assert.equal(button.getAttribute('aria-pressed'),'true');
  assert.equal(devices.length,1);assert.equal(voices.length,0);
  r.move(f,'light');
  assert.equal(voices.length,1);r.is(voices[0],'swipe');
  assert.equal(JSON.stringify(fx.status()),initial);
  view.fire('pointerdown');
  assert.equal(devices.length,2);
  fx.result();assert.equal(fx.status().active,1);
  button.fire('click');
  assert.equal(devices[0].state,'closed');assert.equal(devices[1].state,'running');
  assert.equal(fx.status().active,1);
  r.move(f,'light');
  assert.equal(voices.length,2);assert.equal(r.profile.size,0);
});

test('Les dix commandes, les six départs retardés et les deux directions suivent la lecture',()=>{
  const r=rig(),f=r.who('meryl_mgs1');
  r.button.fire('click');
  const keep=JSON.stringify(f);
  assert.equal(Object.keys(f.combat.moves).length,10);
  for(const [name,clip] of Object.entries({light:'swipe',heavy:'swing',low:'swipe',throw:'grab',
    special:'pistol',specialDown:'throw',specialForward:'grab',specialBack:'dash',utility:'reload'})){
    const events=r.move(f,name);
    assert.deepEqual(events.map(e=>e.tick),[f.combat.moves[name].startup]);
    r.is(events[0],clip);
  }
  for(const face of [-1,1])for(const rate of [1,.5,.25,.125]){
    const events=r.move(f,'super',face,1,rate);
    assert.deepEqual(events.map(e=>e.tick),[0,35,41,47,53,59,65]);
    r.is(events[0],'charge');
    for(const cue of events.slice(1)){
      r.is(cue,'pistol');assert.ok(cue.pan*face>0);
    }
    assert.ok(Math.abs((events[2].at-events[1].at)*rate-.1)<1e-6);
  }
  assert.equal(JSON.stringify(f),keep);
});

test('Le franchissement d’une image donne une seule impulsion, la pause ne garde aucune voix',()=>{
  const r=rig(),f=r.who('meryl_mgs1'),m=f.combat.moves.super;
  const p={moveSlot:'super',face:1},max=m.startup+m.active+m.recovery-1;
  r.button.fire('click');
  const draw=(t,before)=>r.paint(f,p,t,before,max);
  draw(36,33);draw(36,33);draw(36,36);
  assert.equal(r.voices.length,1);r.is(r.voices[0],'pistol');
  assert.equal(r.live.size,1);r.reader.stop();
  assert.equal(r.live.size,0);
  draw(62,61);assert.equal(r.voices.length,1);
  draw(65,62);assert.equal(r.voices.length,2);
  draw(0,max);assert.equal(r.voices.length,3);r.is(r.voices.at(-1),'charge');
  r.reader.stop();draw(25,1);
  assert.equal(r.voices.length,3);
  assert.equal(r.devices.length,1);
});

test('La protection des volumes et de la mise au repos ferme les sources et le contexte',()=>{
  const start=r=>{
    r.button.fire('click');
    r.paint(r.who('solid'),{face:1,moveSlot:'light'},6,5,21);
  };
  for(const mute of ['masterVolume','sfxVolume','mute']){
    const r=rig(),key=mute==='mute'?'cqc.combat.sfx.v1':'cqc-v044-profile';
    const value=mute==='mute'?'off':JSON.stringify({settings:{[mute]:0}});
    r.profile.set(key,value);r.view.fire('storage',{key,newValue:value});
    start(r);assert.equal(r.voices.length,0);assert.equal(r.devices.length,0);
    r.profile.clear();r.view.fire('storage',{key,newValue:null});
    start(r);assert.equal(r.live.size,1);
    r.profile.set(key,value);r.view.fire('storage',{key,newValue:value});
    r.page.fire('storage',{key,newValue:value});
    assert.equal(r.live.size,0);assert.equal(r.devices[0].state,'closed');
  }
  for(const leave of [r=>r.page.fire('blur'),r=>r.dialog.fire('close'),r=>r.frame.fire('load'),
    r=>r.page.fire('pagehide'),r=>{r.page.document.hidden=true;r.page.document.fire('visibilitychange')}]) {
    const r=rig();start(r);assert.equal(r.live.size,1);
    leave(r);assert.equal(r.live.size,0);assert.equal(r.devices[0].state,'closed');
    r.move(r.who('solid'),'super');assert.equal(r.voices.length,1);
  }
});

test('Le saut libre suit le côté, la trajectoire, les deux appuis et le matériau',()=>{
  const r=rig();r.button.fire('click');
  for(const [id,names] of [['solid',['jump','land']],['khamsin',['spring','tread']]]){
    const f=r.who(id);
    for(const face of [-1,1]){
      r.reader.stop();const prior=r.voices.length;
      for(let t=0;t<=34;t++)r.paint(f,{face,airSpeed:12.6,nativeSpriteMotion:{velocityX:face*4}},t,t-1,34);
      const sounds=r.voices.slice(prior);assert.deepEqual(sounds.map(e=>e.tick),[1,34]);
      sounds.forEach((v,i)=>r.is(v,names[i]));
      assert.ok(sounds[0].pan*face<0&&sounds[1].pan*face>0);
    }
  }
});

test('Les marches distinguent boucle de dessin, appui, châssis et suspension sans jambes',()=>{
  const r=rig();r.button.fire('click');
  const cycle=(f,gait,props=()=>({}))=>{
    r.reader.stop();const start=r.voices.length;
    for(let i=0;i<=gait.ticks*2;i++){
      const n=i%gait.ticks;
      r.paint(f,{walk:true,face:1,...props(n)},n,i?(i-1)%gait.ticks:-1,gait.ticks-1,gait);
    }
    return r.voices.slice(start);
  };
  const sprites=r.view.CQC_COMBAT_SPRITES;
  const clip={loop:true,fps:6,frames:[{},{},{},{}]};
  const entry={facing:1,actions:{walk:clip}};
  r.view.CQC_COMBAT_SPRITES={...sprites,getPlayableEntry:()=>entry};
  const loop=cycle(r.who('solid'),{ticks:40});
  assert.deepEqual(loop.map(v=>v.tick),[20,0,20,0]);r.is(loop[0],'step');
  const walk=cycle(r.who('solid'),{ticks:36,articulated:true});
  assert.deepEqual(walk.map(v=>v.tick),[18,0,18,0]);
  runInContext(lib('pass34-light-articulation'),r.view);
  const travel=r.view.CQC_PASS34_LIGHT_ARTICULATION.gait(0,0,12,0).cycle;
  const shoe=cycle(r.who('khamsin'),{ticks:84,machine:true,travel,stride:12});
  assert.deepEqual(shoe.map(v=>v.tick),[42,0,42,0]);r.is(shoe[0],'shoe');
  const hover=cycle(r.who('cunningham'),{ticks:126,machine:true});
  assert.equal(hover.length,0);
  const wolf=cycle({...r.who('solid'),uid:'pass19__fenrir_mgr'},{ticks:54,machine:true},n=>({
    codexPaws:[{name:'front_near',contact:n<=33},{name:'front_far',contact:n<7||n>=27}]
  }));
  assert.deepEqual(wolf.map(v=>v.tick),[27,0,27,0]);r.is(wolf[0],'bearing');
});

test('Le viseur, la capsule et le camouflage suivent les événements de la technique',()=>{
  const r=rig();r.button.fire('click');
  const corrected=[r.who('quiet'),r.who('old_snake')];
  r.view.CQC_PASS7_COMBAT_FIDELITY.apply(corrected);
  const scope=r.move(corrected[0],'special');
  assert.deepEqual(scope.map(v=>v.tick),[15,37,46]);
  ['sight','sear','sniper'].forEach((clip,i)=>r.is(scope[i],clip));
  const chaff=r.move(corrected[1],'specialDown');
  assert.equal(chaff.length,1);assert.equal(chaff[0].tick,24);r.is(chaff[0],'throw');
  const cloak=r.move(corrected[1],'specialBack');
  assert.equal(cloak.length,1);assert.equal(cloak[0].tick,27);r.is(cloak[0],'mist');
  // The isolated target now provides the opening for Zandatsu. The
  // extraction remains silent in the absence of a confirmed contact.
  for(const face of [-1,1]){
    const cut=r.move(r.who('raiden'),'throw',face);
    assert.deepEqual(cut.map(v=>v.tick),[12]);r.is(cut[0],face===1?'hf':'swipe');
  }
  const search=r.move(r.who('crying_wolf'),'specialForward');
  assert.equal(search.length,1);r.is(search[0],'dial');
});

test('Le curseur privé ne modifie aucun événement projeté et respecte le mode de mouvement réduit',()=>{
  const r=rig(),f=r.who('meryl_mgs1');
  const sample=()=>r.view.CQC_CODEX_VISEE.sample(f,'super',35,1);
  const before=JSON.stringify(sample());
  r.button.fire('click');
  r.move(f,'super',1,5);
  assert.equal(JSON.stringify(sample()),before);
  assert.equal(r.voices.length,7);
  r.reader.stop();r.view.matchMedia=()=>({matches:true});
  for(let n=0;n<36;n++)r.paint(f,{walk:true,face:1},n,n-1,35,{articulated:true,ticks:36});
  assert.equal(r.voices.length,7);
  r.focus(false);r.move(f,'super');
  assert.equal(r.voices.length,7);
  assert.equal(r.devices[0].state,'closed');
});

test('Une boucle native à sept images par seconde garde ses appuis au-delà du soixantième tour',()=>{
  const r=rig(),f=r.who('solid'),entry={facing:1,actions:{walk:{loop:true,fps:7,frames:[{},{}]}}};
  r.view.CQC_COMBAT_SPRITES={...r.view.CQC_COMBAT_SPRITES,getPlayableEntry:()=>entry};
  r.button.fire('click');
  for(let i=0;i<18*65;i++){
    r.paint(f,{walk:true,face:1},i%18,i?(i-1)%18:-1,17,{ticks:18});
  }
  assert.equal(r.voices.length,65);
  assert.ok(r.voices.every(v=>v.tick===9));
});

test('Le changement de tenue remplace le tir par le couteau de gala sur les deux faces',()=>{
  const r=rig(),m=roster.find(f=>f.uid==='roster50__miller_mg2');
  r.button.fire('click');
  for(const face of [-1,1]){
    const outfit={...m,costume:'tuxedo'};
    const blade=r.move(outfit,'specialDown',face);
    assert.ok(blade.length>0);
    for(const v of blade)r.is(v,'blade');
    const standard=r.move({...m,costume:'original'},'specialDown',face);
    assert.deepEqual(standard.map(v=>v.tick),blade.map(v=>v.tick));
    assert.notEqual(standard[0].buffer.duration,blade[0].buffer.duration);
  }
});

test('La préécoute suit le geste de recherche, le soin et le fourreau sans confirmer leur résultat',()=>{
  const r=rig();r.button.fire('click');
  for(const [id,slot,clip] of [
    ['crying_wolf','specialForward','dial'],['snake_acid','specialForward','cardSlip'],
    ['vamp','specialBack','cloth'],['sam','specialForward','scabbard']
  ])for(const face of [-1,1]){
    const f=r.who(id),frame=f.combat.moves[slot].startup;
    const out=r.move(f,slot,face);
    assert.deepEqual(out.map(v=>v.tick),[frame]);
    r.is(out[0],clip);
  }
});

test('La pression de la vanne vient du même opérateur que la technique isolée',()=>{
  const r=rig();r.button.fire('click');
  for(const id of ['raven','khamsin','python_mpo'])for(const face of [-1,1]){
    const f=r.who(id),m=f.combat.moves.utility,t=m.startup;
    const shot=r.view.CQC_CODEX_VISEE.sample(f,'utility',t-1,face);
    assert.equal(shot.actor.r,0);
    const out=r.move(f,'utility',face);
    assert.deepEqual(out.map(v=>v.tick),[t]);
    r.is(out[0],'latch');
    r.reader.stop();
    const start=r.voices.length;
    r.paint(f,{moveSlot:'utility',face},t,t-1,t+m.active+m.recovery-1);
    assert.equal(r.voices.length,start+1);
    r.is(r.voices[start],'latch');
  }
});

function studyRoom(){
  const r=rig();r.button.fire('click');
  for(const module of ['garde','choc'])runInContext(lib(module),r.view);
  return {...r,study:key=>r.view.CQC_CHOC.study(key).frames};
}
function studyTick(r,f,a,t,before,face=1,rate=1,options={}){
  r.paint(f,{...a[t],face,...options},t,before,a.length-1,null,rate,a);
}

test('Les douze réactions du Codex suivent l’impulsion montrée, dans les deux sens et aux quatre vitesses',()=>{
  const r=studyRoom(),f=r.who('solid');
  for(const [id,clips] of Object.entries({
    cover:[[4,'strap'],[15,'guard']],brace:[[4,'kneel'],[15,'guard']],duck:[[5,'hem']],
    break:[[0,'breach']],power:[[0,'slam']],high:[[0,'hit']],low:[[0,'shin']],
    shock:[[0,'discharge']],round:[[0,'snap']],blade:[[0,'cut']],throw:[[0,'lift']],lift:[[0,'vault']]
  })){
    const a=r.study(id),snapshot=JSON.stringify(a);
    for(const face of [1,-1])for(const rate of [1,.5,.25,.125]){
      r.reader.stop();
      const start=r.voices.length;
      for(let i=0;i<a.length;i++)studyTick(r,f,a,i,i-1,face,rate);
      const heard=r.voices.slice(start);
      assert.deepEqual(heard.map(v=>v.tick),clips.map(c=>c[0]),id);
      heard.forEach((v,i)=>{r.is(v,clips[i][1]);assert.equal(v.pan,0);});
      if(heard.length>1)assert.ok(Math.abs((heard[1].at-heard[0].at)*60*rate-11)<1e-6);
    }
    assert.equal(JSON.stringify(a),snapshot);
  }
  assert.equal(r.devices.length,1);
});

test('Une pression traversée entre deux dessins sonne une fois, sans écho après une pause',()=>{
  const r=studyRoom(),f=r.who('raiden'),a=r.study('cover');
  for(const [t,before]of [[3,0],[9,3],[14,9],[20,14],[20,14],[20,20]])studyTick(r,f,a,t,before);
  assert.deepEqual(r.voices.map(v=>v.tick),[9,20]);
  r.is(r.voices[1],'guardPlate');
  r.reader.stop();
  assert.equal(r.live.size,0);
  studyTick(r,f,a,21,20);
  studyTick(r,f,a,40,39);
  assert.equal(r.voices.length,2);
  const blade=r.study('blade');
  studyTick(r,f,blade,1,0);
  assert.equal(r.voices.length,2);
  studyTick(r,f,blade,0,blade.length-1);
  assert.equal(r.voices.length,3);r.is(r.voices.at(-1),'clash');
  r.page.fire('blur');
  studyTick(r,f,blade,0,blade.length-1);
  assert.equal(r.voices.length,3);
  assert.equal(r.live.size,0);
});

test('Aucun contact à partir d’un dessin masqué ou retiré par le mouvement réduit',()=>{
  const r=studyRoom(),f=r.who('solid'),a=r.study('round');
  studyTick(r,f,a,0,-1,1,1,{reducedMotion:true});
  r.paint(f,{...a[0],face:1},0,-1,a.length-1);
  assert.equal(r.voices.length,0);
  const js=lib('codex-tenues');
  assert.match(js,/sound\?\.step\(runtime,fighter,p,t,before,\+timeline.max,gait,studyAction\)/);
  assert.match(js,/sound\?\.step\(runtime,fighter,pose\(0\),0,-1,\+timeline.max,gait,studyAction\)/);
});

test('Le rappel à vide garde son poussoir et la mine attend réellement une immobilité en démonstration',()=>{
  const r=rig();r.button.fire('click');
  for(const name of ['original-fighters-reprise','canonical-combat-reprise'])runInContext(lib(name),r.view);
  const [pilot]=r.view.CQC_ORIGINAL_FIGHTERS.clone();
  const fixture=[r.who('viper')];
  r.view.CQC_CANONICAL_COMBAT_REPRISE.apply(fixture);
  const viper=fixture[0],slot='specialDown';
  for(const face of [-1,1]){
    const heard=r.move(pilot,slot,face);
    assert.deepEqual(heard.map(v=>v.tick),[pilot.combat.moves[slot].startup]);
    r.is(heard[0],'plunger');
    const {startup,requiresStillFrames}=viper.combat.moves[slot];
    assert.ok(requiresStillFrames>startup);
    const pose=r.view.CQC_CODEX_VISEE.sample(viper,slot,startup,face);
    assert.ok(pose.activation);
    const before=r.view.CQC_CODEX_VISEE.sample(viper,slot,startup-1,face);
    assert.equal(before.traps.length,0);
    assert.equal(pose.tick,startup);
    assert.equal(pose.traps.length,1);
    assert.equal(pose.traps[0].x,pose.actor.x+face*148);
    const markers=pose.events.filter(e=>e.type==='trapPlaced');
    assert.equal(markers.length,1);
    assert.equal(markers[0].frame,startup);
    assert.equal(markers[0].targetPosition,pose.traps[0].x);
    const mine=r.move(viper,slot,face);
    assert.deepEqual(mine.map(s=>s.tick),[startup]);
    r.is(mine[0],'latch');
    // Without a stationary target the ordinary duel still refuses the mine.
    const engine=r.view.CQCCombat048Pass8;
    const state=engine.create(viper,viper,{training:true,freeMeter:true,freeResource:true});
    const owner=face>0?state.a:state.b;
    assert.ok(engine.start(state,owner,slot));
    for(let i=0;i<startup;i++)engine.step(state,[engine.empty(),engine.empty()]);
    assert.equal(state.traps.length,0);
    assert.equal(state.events.some(e=>e.type==='trapPlaced'),false);
  }
});
