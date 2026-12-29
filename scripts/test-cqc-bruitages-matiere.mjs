import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const source=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const lib=name=>source('src/cqc-'+name+'.js');
const taps=[],keys={},links=()=>({connect(node){this.target=node;},disconnect(){}});
let ctx;
class Device {
  constructor(){ctx=this;}
  state='running';destination={};currentTime=0;sampleRate=48000;
  createGain(){return {...links(),gain:{}};}
  createStereoPanner(){return {...links(),pan:{}};}
  createDynamicsCompressor(){return {...links(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
  createBuffer(_,n,rate){
    const data=new Float32Array(n);
    return {duration:n/rate,getChannelData:()=>data};
  }
  createBufferSource(){
    return {...links(),playbackRate:{},start(){taps.push(this);},stop(){this.stopped=true;}};
  }
}
const listen=(k,f)=>{keys[k]=f;};
const env=createContext({console,URL,AudioContext:Device,addEventListener:listen,
  document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
  localStorage:{getItem:()=>null,setItem(){}}});
env.window=env;
const run=name=>runInContext(lib(name),env,{filename:name});
run('tranchant');
const edge=env.CQC_TRANCHANT;
let art;
env.CQC_TRANCHANT={register(data){art=data;edge.register(data);}};
run('tranchant-reperes');
env.CQC_TRANCHANT=edge;
run('bruitages');
const sound=env.CQC_BRUITAGES;
sound.mount({classList:{contains:()=>false},after(){}});
keys.keydown({isTrusted:true});

function check(names,where){
  assert.equal(taps.length,names.length,where);
  names.forEach((v,i)=>assert.ok(taps[i].buffer===sound.effect(ctx,v),where+' • '+v));
}

function versus(uid,slot,tag,face=1,options={}){
  const startup=options.startup??12;
  const move={kind:'melee',slot,tag,startup};
  const f={uid,id:uid.split('__')[1],costume:options.costume,combat:{moves:{[slot]:move}}};
  const a={slot:0,x:360,face,f,onGround:true,attack:{name:slot,def:move,t:startup}};
  const b={slot:1,x:490,face:-face,f:{combat:{moves:{}},visual:{kind:options.metal?'machine':'human'}},onGround:true};
  const s={a,b,frame:startup,phase:'fight',events:[],fx:[],projectiles:[]};
  const push=(type,props)=>s.events.push({frame:startup,type,slot,actor:0,...props});
  if(!options.cancel)push('activate',{kind:'melee'});
  if(options.hit)push('damage',{tag,target:1,amount:500,blocked:options.guard});
  const old=JSON.stringify(s);
  taps.length=0;ctx.currentTime+=.5;
  sound.versus(s);sound.versus(s);
  assert.equal(JSON.stringify(s),old);
}

test('Les deux vues de chaque geste équipé reprennent la première matière inscrite',()=>{
  const seen=new Set(),total=new Set();
  const allowed={hf:['hf','hfArc'],red:['crimson','cleaver'],steel:['foil','blade','shaft','twin'],
    knife:['point','slice'],saw:['chain','saw'],fist:['swipe','swing'],stock:['stock'],claw:['claws'],kick:['kick']};
  for(const [uid,,...cells] of art)for(const [,,,,face,group,moves,,...ink] of cells)for(const [slot,tag] of moves){
    const key=[uid,slot,face].join('/');
    if(seen.has(key))continue;
    seen.add(key);total.add(uid+'/'+slot);
    assert.equal(edge.material({uid},slot,tag,face),group,key);
    assert.equal(edge.material({uid},slot,'grapple',face),undefined,key);
    versus(uid,slot,tag,face);
    const candidates=group==='steel'&&ink.length>6?['twin']:allowed[group];
    assert.equal(taps.length,1,key);
    assert.ok(candidates.some(n=>taps[0].buffer===sound.effect(ctx,n)),key+' • '+group);
  }
  assert.equal(total.size,130);assert.equal(seen.size,260);
});

test('Les deux caméras changent le contact au corps mais préservent garde et métal',()=>{
  for(const [face,stroke,body,metal] of [[1,'hf','cut','clash'],[-1,'swipe','hit','plating']]){
    for(const [steel,blocked,contact] of [[false,false,body],[true,false,metal],[true,true,'guard']]){
      versus('core__raiden','throw','zandatsu',face,{hit:true,metal:steel,guard:blocked});
      check([stroke,contact],'Zandatsu '+face);
    }
  }
  versus('core__raiden_mgs4','low','blade',1,{hit:true});check(['kick','heel'],'talon avant');
  versus('core__raiden_mgs4','low','blade',-1,{hit:true});check(['hf','cut'],'lame avant');
  versus('completion44__parasite_camo_44','heavy','blade',1,{hit:true});check(['stock','knock'],'crosse');
});

test('Une tenue distincte peut changer de pièce en cours de geste',()=>{
  const cell=(x,part)=>[x,20,20,20,1,part,[['heavy','blade']],'TTT',0,0,1,1,2,2];
  edge.register([['core__sam','essai',cell(0,'stock'),cell(20,'fist')]],'essai');
  for(const [costume,face,stroke,body] of [['essai',1,'stock','knock'],['original',1,'cleaver','cut'],
      ['essai',-1,'cleaver','cut'],['absente',1,'cleaver','cut']]){
    versus('core__sam','heavy','blade',face,{hit:true,costume});
    check([stroke,body],costume+' '+face);
  }
});

test('La hache de Khamsin suit les cinq arcs réels et épargne la poussée et la saisie',()=>{
  for(const [slot,tag,voice] of [['light','spear','haft'],['heavy','spear','axe'],['low','strike','haft'],
    ['special','blade','axe'],['super','strike','axe'],['specialForward','strike','swipe'],['throw','grapple','grab']]){
    for(const face of [-1,1]){
      versus('core__khamsin',slot,tag,face,{startup:slot==='special'?35:12});
      check([voice],slot);
    }
  }
});

test('L’impulsion de proximité et les gestes souples ne confirment aucun contact dans le vide',()=>{
  for(const [tag,voice] of [['electric','induction'],['tentacle','lash'],['hoof','hoof'],['kick','kick']]){
    versus('essai__neutre','special',tag);check([voice],tag);
  }
  versus('essai__neutre','special','electric',1,{hit:true});check(['induction','discharge'],'décharge');
});

test('Sans bibliothèque visuelle, le geste reste disponible et une interruption reste silencieuse',()=>{
  const saved=env.CQC_TRANCHANT;
  try{
    env.CQC_TRANCHANT=undefined;
    for(const [id,tag,voice] of [['blade_wolf','blade','saw'],['raiden','blade','hfArc'],['vamp','knife','slice'],['khamsin','spear','axe']]){
      versus('core__'+id,'heavy',tag);check([voice],id);
      versus('core__'+id,'heavy',tag,1,{cancel:true});check([],id);
    }
  }finally{env.CQC_TRANCHANT=saved;}
});

function core(id,name,m,options={}){
  const calls=[],send=(clip,x)=>calls.push([clip,x]);
  const a={t:m.startup-1,name,touched:options.touched};
  const player={slot:0,id,x:320,y:0,facing:1,attack:a,costume:options.costume};
  const state={events:[],projectiles:[],frame:4,fighters:[player],phase:'fight'};
  const step=()=>sound.observeCore(state,()=>m,send);
  step();state.frame++;a.t++;
  state.paused=true;step();
  assert.equal(calls.length,0);
  state.paused=false;step();step();
  state.frame++;step();
  return calls;
}

test('Core joue un seul passage à la reprise et laisse la priorité au contact résolu',()=>{
  const blade={startup:20,rank:3,blade:true};
  for(const [id,name,m,voice] of [['raiden_mgs2','heavy',blade,'hfArc'],
    ['raiden_mgs2','heavy',{...blade,blade:false},'swing'],['khamsin','sweep',{startup:14,rank:3},'axe'],
    ['blade_wolf','medium',{...blade,rank:2},'chain'],['sam','heavy',blade,'cleaver']]){
    assert.deepEqual(core(id,name,m),[[voice,320]]);
    assert.deepEqual(core(id,name,m,{touched:true}),[]);
    assert.deepEqual(core(id,name,{...m,projectile:{kind:'bullet'}}),[]);
  }
});

test('Une seule cellule retournée fournit la même matière aux deux caméras',()=>{
  const uid='core__raiden';
  const single=[0,0,20,20,-1,'claw',[['heavy','blade']],'TTT',0,0,1,1,2,2];
  edge.register([[uid,'retour',single]],'retour',true);
  for(const face of [-1,1]){
    assert.equal(edge.material({uid,costume:'retour'},'heavy','blade',face),'claw');
    versus(uid,'heavy','blade',face,{costume:'retour'});check(['claws'],'retour '+face);
    versus(uid,'heavy','blade',face);check(['hfArc'],'original '+face);
  }
  assert.equal(edge.material({uid,costume:'retour'},'heavy','blade',0),undefined);
});

test('Les deux équipiers libèrent la même commande au même pas depuis leurs deux positions',()=>{
  for(const name of ['pass7-combat-fidelity','pass8-combat-fidelity','impacts','p74-tag-team','pass8-combat-engine'])run(name);
  const E=env.CQCCombat048Pass8;
  env.CQC_PASS7_COMBAT_FIDELITY.attachEngine(E);
  const list=JSON.parse(source('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
  const get=id=>list.find(f=>f.id===id);
  for(const distance of [120,760]){
    const teams=[[get('parasite_camo_44'),get('raiden')],[get('solid'),get('sam')]];
    const s=E.create(teams[0][0],teams[1][0],{skipIntro:true,freeMeter:true,freeResource:true,teams});
    s.a.x=640-distance/2;s.b.x=640+distance/2;s.a.meter=100;
    for(let i=1;i<=30;i++){
      const cmd={...E.empty(),teamAction:i===1?'assist':undefined,slot:i===18?'special':null};
      E.step(s,[cmd,E.empty()]);
      taps.length=0;ctx.currentTime+=1/60;
      const before=JSON.stringify(s);
      sound.versus(s);sound.versus(s);
      assert.equal(JSON.stringify(s),before);
    }
    const x=t=>Math.round(t.target.pan.value*800+640);
    assert.deepEqual(taps.slice(0,2).map(x),[s.a.x,s.teams[0].assist.actor.x]);
    if(distance===120)check(['stock','hf','butt','cut'],'deux matières au contact');
    else check(['stock','hf'],'deux gestes dans le vide');
  }
  for(const timeUp of [false,true]){
    const teams=[[get('olga_ninja'),get('raiden')],[get('solid'),get('sam')]];
    const s=E.create(teams[0][0],teams[1][0],{skipIntro:true,freeMeter:true,freeResource:true,teams});
    s.a.x=timeUp?280:600;s.b.x=1280-s.a.x;s.a.meter=100;s.b.life=1;
    if(timeUp){s.timerStart=6000;s.timer=30;}
    else s.teams[1].members[1].life=0;
    for(let i=1;i<=30;i++){
      E.step(s,[{...E.empty(),teamAction:i===1?'assist':undefined},E.empty()]);
      taps.length=0;ctx.currentTime+=1/60;
      sound.versus(s);sound.versus(s);
    }
    assert.equal(s.phase,'roundEnd');
    assert.equal(s.teams[0].assist,null);
    check(timeUp?['hf','timeout']:['hf','cut','knockout'],'dernière image');
    assert.equal(Math.round(taps[0].target.pan.value*800+640),s.teams[0].members[1].x);
  }
  for(const [lead,aid,clip] of [['coldman','jennifer_sr','swipe'],['drebin','nastasha_mgs1','induction'],['raiden','wolf','sniper']]){
    for(const side of [0,1]){
      const teams=[[get(lead),get(aid)],[get('solid'),get('sam')]];
      if(side)teams.reverse();
      const s=E.create(teams[0][0],teams[1][0],{skipIntro:true,teams});
      s.a.x=300;s.b.x=980;s.a.meter=s.b.meter=100;s.b.life=100;
      const ally=s.teams[side].members[1],api=env.CQC_P74_TEAMS;
      const last=api.RULES.assistEntry+ally.f.combat.moves[api.assistSlot(ally)].startup-1;
      s.timer=last;
      for(let i=1;i<=last;i++){
        const inputs=[E.empty(),E.empty()];
        if(i===1)inputs[side].teamAction='assist';
        E.step(s,inputs);
        taps.length=0;ctx.currentTime+=1/60;
        sound.versus(s);sound.versus(s);
      }
      assert.equal(s.phase,'roundEnd');
      assert.equal(s.teams[side].assist,null);assert.equal(s.projectiles.length,0);
      check([clip,'timeout'],aid+' J'+(side+1));
      assert.equal(Math.round(taps[0].target.pan.value*800+640),Math.round(ally.x));
    }
  }
  // The engine collects concurrent contacts before applying damage.
  // An assist hit on its first active frame still released the gesture.
  const teams=[[get('olga_ninja'),get('raiden')],[get('khamsin'),get('solid')]];
  const s=E.create(teams[0][0],teams[1][0],{skipIntro:true,freeMeter:true,freeResource:true,teams});
  s.a.x=592.5;s.b.x=687.5;s.a.meter=s.b.meter=100;
  for(let i=1;i<=30;i++){
    E.step(s,[{...E.empty(),teamAction:i===1?'assist':undefined},{...E.empty(),slot:i===13?'heavy':null}]);
    taps.length=0;ctx.currentTime+=1/60;
    sound.versus(s);
  }
  assert.ok(s.events.some(e=>e.frame===30&&e.type==='assistInterrupted'));
  const partner=s.teams[0].assist.actor;
  assert.equal(partner.attack,null);
  for(const name of ['hf','breach']){
    const played=taps.filter(t=>t.buffer===sound.effect(ctx,name));
    assert.equal(played.length,1);
    assert.ok(Math.abs(played[0].target.pan.value*800+640-partner.x)<.01);
  }
});

test('Les nouvelles voix restent finies, distinctes et réutilisées sur un appareil mobile',()=>{
  const hashes=new Set(),device={sampleRate:16000,createBuffer:Device.prototype.createBuffer};
  for(const name of ['foil','twin','shears','prongs','shaft','hf','hfArc','crimson','cleaver','point','slice','stock','claws','chain',
      'saw','haft','axe','kick','hoof','lash','induction']){
    const b=sound.effect(device,name),pcm=b.getChannelData(0);
    assert.ok(b===sound.effect(device,name));
    assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
    assert.ok(pcm.some(x=>Math.abs(x)>.2));assert.ok(b.duration<=.25);
    hashes.add(Buffer.from(pcm.buffer).toString('base64'));
  }
  assert.equal(hashes.size,21);
});

test('Une pince double ou deux pointes partagent une seule source avec leur second passage',()=>{
  const uid='core__sundowner';
  for(const [part,voice] of [['red','shears'],['steel','twin'],['knife','prongs'],['claw','claws']]){
    const cell=[0,0,20,20,1,part,[['light','machete']],'TTTAAA',0,0,1,1,2,2,3,3,4,4,5,5];
    edge.register([[uid,part,cell]],part,true);
    for(const face of [-1,1]){
      const f={uid,costume:part};
      assert.equal(edge.material(f,'light','machete',face),part);
      const detail=edge.material(f,'light','machete',face,true);
      assert.ok(Object.isFrozen(detail)&&detail.twin);
      versus(uid,'light','machete',face,{costume:part});check([voice],part);
    }
  }
});

test('Les deux repères de préparation de Sam suivent la pièce de sa tenue',()=>{
  const uid='core__sam',slot='special';
  for(const [part,first,lock,end] of [['red','draw','steel','cleaver'],['fist','cloth','strap','swing'],['claw','cloth','skid','claws']]){
    edge.register([[uid,'prep-'+part,[0,0,20,20,1,part,[[slot,'blade']],'TTT',0,0,1,1,2,2]]],part);
    const move={kind:'melee',slot,tag:'blade',telegraph:true,startup:34};
    const a={slot:0,x:342,onGround:true,life:5000,face:1,f:{uid,id:'sam',costume:part,combat:{moves:{special:move}}},
      attack:{def:move,t:0,name:slot}};
    const s={a,b:{...a,attack:null,slot:1},events:[],fx:[],projectiles:[],phase:'fight'};
    for(let i=1;i<=35;i++){
      taps.length=0;ctx.currentTime+=1/60;s.frame=a.attack.t=i;
      if(i===34)s.events.push({frame:34,type:'activate',slot,actor:0,kind:'melee'});
      sound.versus(s);sound.versus(s);
      check(i===11?[first]:i===27?[lock]:i===34?[end]:[],part+' '+i);
    }
  }
});

test('Core emploie la matière de la tenue y compris lors de la résolution directe',()=>{
  const costume='poignet',uid='core__sam',m={startup:23,rank:3,blade:true};
  edge.register([[uid,costume,[0,0,20,20,1,'fist',[['heavy','blade']],'TTT',0,0,1,1,2,2]]],costume);
  assert.deepEqual(core('sam','heavy',m,{costume}),[['swing',320]]);
  const s={fighters:[{id:'sam',costume,facing:1},{id:'solid'}]};
  const e={slot:0,target:1,damage:1200,move:'heavy'};
  assert.ok(sound.core(ctx,'hit',e,s,()=>m)===sound.effect(ctx,'slam'));
  s.fighters[0].costume='original';
  assert.ok(sound.core(ctx,'hit',e,s,()=>m)===sound.effect(ctx,'cut'));
});

test('Une main ou une pièce non coupante de la tenue remplace le fil au contact direct',()=>{
  const uid='core__sam',m={startup:23,rank:3,blade:true};
  for(const [part,light,heavy] of [['stock','knock','butt'],['kick','heel','heelDrop'],['fist','hit','slam']]){
    const costume='outil-'+part;
    edge.register([[uid,costume,[0,0,20,20,1,part,[['heavy','blade']],'TTT',0,0,1,1,2,2]]],costume,true);
    for(const face of [-1,1]){
      const stroke=part==='fist'?'swing':part;
      versus(uid,'heavy','blade',face,{costume,hit:true});check([stroke,light],part);
      versus(uid,'heavy','blade',face,{costume,hit:true,metal:true});check([stroke,'plating'],part);
      versus(uid,'heavy','blade',face,{costume,hit:true,guard:true});check([stroke,'guard'],part);
      const s={fighters:[{id:'sam',costume,facing:face},{id:'solid'}]};
      for(const [damage,voice] of [[420,light],[1000,heavy]]){
        const e={slot:0,target:1,damage,move:'heavy'};
        assert.equal(sound.core(ctx,'hit',e,s,()=>m)===sound.effect(ctx,voice),true,part);
      }
    }
  }
});
