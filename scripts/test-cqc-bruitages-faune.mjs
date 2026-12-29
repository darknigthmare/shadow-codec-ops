import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const source=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const plays=[],keys={},links=()=>({connect(node){this.target=node;},disconnect(){}});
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
    return {...links(),playbackRate:{},start(){plays.push(this);},stop(){this.stopped=true;}};
  }
}
const listen=(k,f)=>{keys[k]=f;};
const env=createContext({console,URL,AudioContext:Device,addEventListener:listen,
  document:{hidden:false,addEventListener:listen,createElement:()=>({addEventListener:listen,setAttribute(){}})},
  localStorage:{getItem:()=>null,setItem(){}}});
env.window=env;
runInContext(source('src/cqc-bruitages.js'),env);
const sound=env.CQC_BRUITAGES;
sound.mount({classList:{contains:()=>false},after(){}});
keys.keydown({isTrusted:true});

function check(names,where){
  assert.equal(plays.length,names.length,where);
  names.forEach((v,i)=>assert.ok(plays[i].buffer===sound.effect(ctx,v),where+' • '+v));
}

function stroke(id,slot,props={}){
  const {tag='strike',face=1,part,species,kind='human',key,weapon,body,costume,hit,metal,guard,cancel}=props;
  const move={kind:'melee',slot,tag,startup:16};
  const f={id,uid:'test__'+id,costume,visual:{species,kind,weapon,body},combat:{key,moves:{[slot]:move}}};
  env.CQC_FRAPPE=part?{material(w,k,t,d){
    assert.equal(w,f);assert.equal(k,slot);assert.equal(t,tag);assert.equal(d,face);
    return part;
  }}:undefined;
  const p={f,slot:0,x:375,face,life:1000,onGround:true};
  const d={f:{combat:{},visual:{kind:metal?'machine':'human'}},slot:1,x:624,face:-face,life:1000,onGround:true};
  const s={a:p,b:d,frame:16,phase:'fight',events:[],fx:[],projectiles:[]};
  const event=(type,v={})=>s.events.push({frame:s.frame,type,actor:0,...v});
  if(!cancel)event('activate',{kind:'melee',slot});
  if(props.spent)event('selfDamage',{amount:900});
  if(guard)event('block',{target:1});
  if(hit||guard)event('damage',{slot,tag,target:1,blocked:guard,amount:900});
  const old=JSON.stringify(s);
  plays.length=0;ctx.currentTime+=.5;
  sound.versus(s);sound.versus(s);
  assert.equal(JSON.stringify(s),old);
  if(plays.length)assert.equal(Math.round(640+800*plays[0].target.pan.value),p.x);
}

test('Une seule matière par passage, dans le sens et la tenue présentés',()=>{
  for(const face of [-1,1])for(const [part,voice]of [['hand','swipe'],['boot','kick'],['stock','stock'],
    ['gear','actuator'],['box','fold'],['claw','claws'],['tentacle','lash']]){
    stroke('equipier','light',{face,part,costume:'essai'});check([voice],part);
    stroke('equipier','light',{face,part,guard:true});check([voice,'guard'],part+' en garde');
    stroke('equipier','light',{face,part,cancel:true});check([],part+' interrompu');
  }
  stroke('equipier','light');check(['swipe'],'profil sans repère');
  stroke('equipier','heavy',{part:'box'});check(['carton'],'caisse');
});

test('Le bec, l’aile, la mâchoire et les pattes conservent leur geste',()=>{
  for(const [species,slot,expected]of [['dog','throw','jaw'],['dog','light','pounce'],['monkey','heavy','pounce'],
    ['horse','heavy','hoof'],['bird','light','beak'],['bird','heavy','flutter'],['bird','low','claws']]){
    stroke('animal',slot,{species,part:'claw'});check([expected],species+' '+slot);
  }
  stroke('animal','special',{species:'dog',part:'gear'});check(['actuator'],'tenue robotisée');
  stroke('crawler_survive','light',{part:'claw'});check(['jaw'],'morsure basse');
});

test('Les composants mécaniques ne donnent aucun bruit de rupture à vide',()=>{
  for(const [props,voice]of [[{key:'small_drone'},'micro'],[{body:'machine',weapon:'drone'},'carrier'],
    [{body:'flying'},'rotor'],[{key:'walker'},'hydraulic']]){
    stroke('machine','heavy',{kind:'machine',...props});check([voice],voice);
  }
  stroke('machine','light',{kind:'machine',part:'hand'});check(['swipe'],'tenue souple');
});

test('Une arme explicite garde son identité et le contact appartient à la cible',()=>{
  for(const [tag,voice,contact]of [['electric','induction','discharge'],['hoof','hoof','hoofbeat'],
    ['tentacle','lash','wrap'],['grapple','grab','slam'],['kick','kick','slam']]){
    stroke('essai','special',{part:'gear',tag});check([voice],tag);
    stroke('essai','special',{part:'gear',tag,hit:true});check([voice,contact],tag+' au contact');
    stroke('essai','special',{part:'gear',tag,hit:true,metal:true});check([voice,'plating'],tag+' sur métal');
  }
  stroke('essai','super',{tag:'electric',guard:true});check(['surge','guard'],'impulsion en garde');
});

test('La charge volatile ne fait entendre sa dépense qu’une fois, même sans cible',()=>{
  for(const [id,clip]of [['wanderer_bomber_44','crystalline'],['gekko_suicide_mgs4','detonation']]){
    stroke(id,'super',{tag:'volatile'});check([clip],'aperçu');
    stroke(id,'super',{tag:'volatile',spent:true});check([clip],'dans le vide');
    stroke(id,'super',{tag:'volatile',spent:true,hit:true});check([clip,'slam'],'au contact');
    stroke(id,'super',{tag:'volatile',spent:true,guard:true});check([clip,'guard'],'en garde');
  }
  stroke('gekko_suicide_mgs4','special',{tag:'explosive'});check(['primer'],'percussion');
  stroke('tiers','heavy',{spent:true});check(['swing','hit'],'autre événement conservé');
});

const room=createContext({});
room.window=room;
const text=source('modules/core-v032.html');
runInContext(text.slice(text.indexOf('const CATALOG='),text.indexOf('const CHRONICLES=')),room);

test('Le moteur Core place le soulèvement après la dernière image de déchope et avant l’impact',()=>{
  env.CQC_FRAPPE=undefined;
  for(const side of [0,1])for(const escape of [6,7,Infinity]){
    const s=room.createMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,seed:1964,
      player:'solid',opponent:'solid'});
    s.fighters[0].x=600;s.fighters[1].x=681;
    const dest=s.fighters[1-side],calls=[];
    const hear=()=>sound.observeCore(s,room.getMove,(clip,x)=>calls.push([s.frame,clip,x]));
    let lifted,impact,success;
    for(let i=1;i<=53;i++){
      const inputs=[{press:[]},{press:[]}];
      if(i===1)inputs[side].press=['throw'];
      if(s.grapple?.t===escape)inputs[1-side].press=['throw'];
      const y=dest.y;
      room.stepMatch(s,inputs);
      if(s.events.some(e=>e.type==='throwtech'))success=i;
      if(s.events.some(e=>e.type==='grappleImpact'))impact=i;
      if(dest.y>0&&!y)lifted=[i,'lift',dest.x];
      const saved=JSON.stringify(s);
      s.paused=true;hear();s.paused=false;
      hear();hear();
      assert.equal(JSON.stringify(s),saved);
    }
    const ups=calls.filter(([,v])=>v==='lift'||v==='vault');
    if(escape===6){
      assert.ok(success);assert.equal(impact,undefined);assert.deepEqual(ups,[]);
    }else{
      assert.equal(success,undefined);assert.ok(lifted);
      assert.equal(impact-lifted[0],17);assert.deepEqual(ups,[lifted]);
    }
  }
});

test('Un saut de lecture pendant la levée ne déclenche aucun rattrapage',()=>{
  for(const kind of ['super','counter']){
    for(const skip of [false,true]){
      const g={target:1,owner:0,kind,t:8,impact:kind==='super'?38:30};
      const s={phase:'fight',frame:50,events:[],grapple:g,projectiles:[],
        fighters:[{slot:0,id:'solid',x:410,y:0},{slot:1,id:'boss',x:468,y:0}]};
      const cues=[],hear=()=>sound.observeCore(s,()=>{},(...args)=>cues.push(args));
      hear();s.frame+=skip?2:1;g.t+=skip?2:1;s.fighters[1].y=15;
      hear();hear();s.frame++;g.t++;s.fighters[1].y=35;hear();
      assert.deepEqual(cues,skip?[]:[[kind==='super'?'vault':'lift',468]]);
    }
  }
});

test('Le Core lit la commande active et sa face en plus de la tenue',()=>{
  for(const [id,name,want]of [
    ['meryl_mgs1','lg_meryl_mgs1_Down','stock'],
    ['khamsin','lg_khamsin_Down','hydraulic'],
    ['laughing_octopus','lg_laughing_octopus_Down','scuff'],
    ['solidus','snakeArm','lash'],
    ['volgin','electric','induction'],
    ['volgin','super','surge'],
    ['cunningham','light','rotor'],
    ['solid','light','fold']
  ])for(const face of [-1,1]){
    const s=room.createMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,seed:1975,
      player:id,opponent:'solid'});
    const p=s.fighters[0],d=s.fighters[1];
    p.x=face===1?260:972;d.x=face===1?972:260;p.facing=face;d.facing=-face;
    p.meter=100;p.costume='essai';
    const calls=[],hear=()=>sound.observeCore(s,room.getMove,(clip,x)=>calls.push([s.frame,clip,x]));
    env.CQC_FRAPPE=id==='solid'?{material(f,slot,tag,side){
      assert.equal(f,p);assert.equal(f.costume,'essai');assert.equal(slot,'light');
      assert.equal(tag,undefined);assert.equal(side,face);return 'box';
    }}:undefined;
    const m=room.getMove(p,name);
    assert.ok(room.beginMove(s,p,name),name);hear();
    let first;
    for(let i=0;i<m.startup+16;i++){
      room.stepMatch(s,[{press:[]},{press:[]}]);
      if(p.attack?.t===m.startup)first??=s.frame;
      hear();hear();
    }
    assert.ok(first,name);
    assert.deepEqual(calls.filter(([,v])=>v===want).map(([t])=>t),[first],name);
  }
  env.CQC_FRAPPE=undefined;
});

test('Un contact Core direct conserve la force du coup et la matière de la cible',()=>{
  const body=(damage,material,options={})=>{
    const f={id:'solid',costume:'essai',facing:options.face??1};
    const target={id:options.metal?'raiden':'solid'};
    const move={rank:1,...options.move};
    const e={slot:0,target:1,damage,move:'light'};
    let calls=0;
    env.CQC_FRAPPE={material(owner,slot,tag,face){
      assert.equal(owner,f);assert.equal(face,f.facing);
      calls++;return material;
    }};
    const buffer=sound.core(ctx,'hit',e,{fighters:[f,target]},()=>move);
    assert.ok(calls<=1);
    return buffer;
  };
  const expected=(buffer,voice)=>assert.ok(buffer===sound.effect(ctx,voice),voice);
  for(const [part,small,large]of [['boot','heel','heelDrop'],['stock','knock','butt'],['claw','scratch','rake'],
    ['tentacle','grip','wrap'],['gear','ram','press'],['hand','hit','slam'],[undefined,'hit','slam']]){
    for(const face of [-1,1]){
      expected(body(799,part,{face}),small);
      expected(body(800,part,{face}),large);
      expected(body(980,part,{face,metal:true}),'plating');
      expected(body(700,part,{face,move:{electric:true}}),'discharge');
      expected(body(900,part,{face,move:{blade:true}}),'cut');
      expected(body(900,part,{face,move:{projectile:{kind:'bullet'}}}),'snap');
    }
  }
  env.CQC_FRAPPE=undefined;
});
