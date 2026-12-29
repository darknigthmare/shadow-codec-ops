import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const h=createContext({});
for(const name of ['original-fighters-reprise','pass8-combat-engine','impacts','optique-meteo','degats-decor','projectile-flight']){
  runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),h);
}
const E=h.CQCCombat048Pass8,kit=h.CQC_ORIGINAL_FIGHTERS,F=h.CQC_PROJECTILE_FLIGHT,D=h.CQC_DEGATS_DECOR;
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' ≠ '+b);
function duel(face,tag='swarm',speed=7){
  const s=E.create(kit.clone()[0],kit.clone()[0],{training:true});
  s.stage={id:'tanker_deck'};s.a.x=150;s.b.x=1130;
  const a=face>0?s.a:s.b,b=face>0?s.b:s.a;
  const q={x:a.x+face*48,y:420,vx:speed*face,vy:0,def:{...a.f.combat.moves.specialForward,tag,homing:.12},
    age:0,life:110,owner:a.slot,id:1,hitTargets:{},reflections:0,damageScale:1};
  s.projectiles.push(q);
  const input=[E.empty(),E.empty()];
  function step(){
    input[b.slot].jump=q.age===4||q.age===41;
    E.step(s,input);
    const before=JSON.stringify(s);
    D.record(s);D.record(s);
    assert.equal(JSON.stringify(s),before);
  }
  return {q,step};
}
function draw(q,id,opts={},zoom=1){
  const curves=[],points=[],c=new Proxy({globalAlpha:1,beginPath(){this.path=[];},
    moveTo(x,y){this.path.push([x,y]);},lineTo(x,y){this.path.push([x,y]);},
    fill(){if(this.path.length===4)points.push(this.path[2]);},
    quadraticCurveTo(a,b,x,y){curves.push([x,y]);},
    createLinearGradient(){return this;},createRadialGradient(){return this;}
  },{get:(o,k)=>o[k]??(()=>{})});
  F.draw(c,id,q,q.age,zoom,opts);
  return {curves,points};
}
function tip(q,id,opts,zoom){
  const {curves,points}=draw(q,id,opts,zoom);
  if(id==='hornet-swarm'){
    assert.equal(curves.length,3);
    return [curves[0][0],curves.reduce((n,[x,y])=>n+y/3,0)];
  }
  if(id==='hawk-dive'){
    const [x,y]=curves.at(-1);
    return [x,y-16-Math.sin(q.age*.25+1)*8];
  }
  const [x,y]=points[0];
  return [x,y-Math.sin(q.age*.34)*3];
}

test('Versus — la queue des cinq traces guidées reprend les hauteurs de vol des deux côtés',()=>{
  const types=[['hornet-swarm',112,7,'swarm'],['hawk-dive',71,7,'hawk'],
    ['stinger-missile',98,11,'rocket'],['rpg-rocket',98,9,'rocket'],['rocket-arm',67,11,'rocket']];
  for(const [id,length,rate,tag] of types)for(const face of [-1,1]){
    const {q,step}=duel(face,tag,rate),positions=[];
    for(let i=1;i<=68;i++){
      step();positions[i]=[q.x,q.y];
      if(i<21)continue;
      const before=JSON.stringify(q),speed=Math.hypot(q.vx,q.vy),cos=q.vx/speed,sin=q.vy/speed;
      const tick=q.age-length/speed,from=Math.floor(tick),t=tick-from;
      const [x,y]=tip(q,id,{quality:2},.8);
      assert.deepEqual(tip(q,id,{},1.35),[x,y]);
      assert.deepEqual(tip(q,id,{noFlash:true},1),[x,y]);
      assert.deepEqual(draw(q,id,{reducedMotion:true}),{curves:[],points:[]});
      const [u,v]=positions[from],[w,z]=positions[from+1];
      close(q.x+x*cos-y*sin,u+t*(w-u));close(q.y+x*sin+y*cos,v+t*(z-v));
      assert.equal(JSON.stringify(q),before);
    }
  }
});

test('Versus — pause, saut de temps et renvoi ne créent aucun raccord avec le trajet précédent',()=>{
  const id='hornet-swarm';
  for(const mode of ['seek','rewind','reflect']){
    const {q,step}=duel(1);
    for(let i=0;i<30;i++)step();
    const before=draw(q,id);
    F.guided(q);F.guided(q);
    assert.deepEqual(draw(q,id),before);
    q.age+=mode==='seek'?8:mode==='rewind'?-5:1;
    q.x+=47;q.y+=28;
    if(mode==='reflect')q.vx*=-1;
    F.guided(q);
    assert.deepEqual(draw(q,id),draw({...q},id));
  }
});

test('Versus — le décor accepte un tir guidé même sans le script de vol',()=>{
  const {step}=duel(1);
  try{
    h.CQC_PROJECTILE_FLIGHT=undefined;
    step();
    h.CQC_PROJECTILE_FLIGHT={};
    step();
  }finally{h.CQC_PROJECTILE_FLIGHT=F;}
});

test('Core — le renvoi du shuriken rencontre la posture de la carte engagée, avant sa remplaçante',()=>{
  h.window=h;
  const core=readFileSync(new URL('../public/cqc/modules/core-v032.html',import.meta.url),'utf8');
  runInContext(core.match(/const PW_AI_IDS=.*$/m)[0]+'\n'+
    core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('/** Large encounters'))+
    ';globalThis.C={createDuelMatch,getMove,hurtbox,stepMatch,beginMove};',h);
  const C=h.C;
  for(const gap of [84,140]){
    const s=C.createDuelMatch({mode:'training',externalDummy:true,trainingHealthRecovery:false,
      seed:1964,player:'venus',opponent:'fox'});
    const [a,d]=s.fighters;
    a.x=640-gap*.5;d.x=640+gap*.5;a.resource=0;a.meter=d.meter=100;
    const m=C.getMove(a,'acPlay');
    assert.equal(m.acidCard,'shuriken2');
    F.coreFrame(s,[],C.hurtbox);
    assert(C.beginMove(s,a,'acPlay'));
    let launched=false,arrived=false,previous;
    for(let n=1;n<22;n++){
      if(!launched&&a.attack?.t>=m.startup-5){launched=true;assert(C.beginMove(s,d,'deflect'));}
      C.stepMatch(s,[{press:[]},{press:[]}]);
      const before=JSON.stringify(s);
      const marks=F.coreFrame(s,s.events,C.hurtbox);
      assert.equal(JSON.stringify(s),before);
      for(const e of s.events){
        if(e.type==='deflect'){
          assert(marks.get(e)?.reflected);
          previous={...s.projectiles[0]};
        }else if(e.type==='hit'){
          assert.equal(n,19);
          assert.equal(e.interruptedMove,'acPlay');
          assert.equal(C.getMove(a,'acPlay').acidCard,'roll');
          const mark=marks?.get(e),b=C.hurtbox(a);
          assert.equal(mark?.kind,'shuriken');
          assert.equal(mark.face,-1);
          close(mark.x,Math.min(previous.x+previous.size,b.x+b.w));
          close(mark.y,previous.y);arrived=true;
        }
      }
    }
    assert(arrived);
  }
});
