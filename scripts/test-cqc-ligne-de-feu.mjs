import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function scene(){
  const r=vm.createContext({});
  for(const name of ['pass19-smoke-mechanics','pass7-combat-fidelity','pass8-combat-engine',
    'projectile-flight','optique-lumieres','codex-visee']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),r);
  }
  r.CQC_PASS7_COMBAT_FIDELITY.attachEngine(r.CQCCombat048Pass8);
  return r;
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} versus ${b}`);
const gun={kind:'projectile',slot:'special',tag:'ballistic',startup:7,active:1,recovery:30,
  damage:120,height:130,reach:92,speed:14,level:'mid',name:'Gun'};
const pilot={uid:'pass19__hammerhead_mgr',costume:'oc-metalgear-archive'};
const frame={sha256:'7c0b41eb9f40ba74d602ffaf9b5e6377d7b1f3fa0e98995c12245b5e0c64fd7a',
  rect:[38,607,463,338],pivot:[.5,1]};
function install(r,cell){
  r.CQC_COMBAT_SPRITES={getPlayableEntry:()=>({displayHeight:200,baseFrameHeight:400,facing:1}),
    selectFrame:()=>({frame:cell})};
}

test('The same archive drawing has independent cannon and launcher positions on both sides',()=>{
  const r=scene(),F=r.CQC_PROJECTILE_FLIGHT;
  install(r,frame);
  for(const face of [-1,1]){
    const bore=F.rack(pilot,gun,face),rack=F.rack(pilot,{...gun,tag:'rocket'},face);
    close(bore.dx,face*111);close(bore.dy,-15);
    close(rack.dx,face*58.5);close(rack.dy,-121.75);
    for(const f of [{...pilot,uid:'other'},{...pilot,costume:'original'},{...pilot,costume:'other'}])
      assert.equal(F.rack(f,gun,face),null);
    for(const tag of ['precision','rail','knife'])assert.equal(F.rack(pilot,{...gun,tag},face),null);
  }
  install(r,{...frame,sha256:frame.sha256.slice(1)});
  assert.equal(F.rack(pilot,gun,1),null);
  install(r,{...frame,rect:[39,607,463,338]});
  assert.equal(F.rack(pilot,gun,1),null);
});

test('Ignition and the local lamp coincide, and an existing painted flash is never doubled',()=>{
  const r=scene(),F=r.CQC_PROJECTILE_FLIGHT,L=r.CQC_OPTIQUE_LUMIERES;
  install(r,frame);
  const view={toX:u=>u*.8+15,toY:v=>v*.8-9,zoom:.8};
  r.CQC_PASS19_WORLD_SCALE={height:()=>({ratio:1.6})};
  for(const face of [-1,1]){
    const p={f:pilot,x:460,y:568,life:1000,face,attack:{def:gun,t:7}};
    const state={a:p,frame:7,fx:[],projectiles:[]};
    const point=F.displayMuzzle(p,gun,0,7);
    const lights=L.collect(state,view);
    assert.equal(lights.length,1);
    close(lights[0].x,view.toX(p.x+face*point.forward));
    close(lights[0].y,view.toY(p.y-point.height));
    assert.equal(L.collect(state,{...view,noFlash:true}).length,0);
    assert.equal(L.collect(state,{...view,reducedMotion:true}).length,0);
    p.attack.t++;
    assert.equal(L.collect(state,view).length,0);
  }
  const baked={f:{uid:'archive__walker_gear',costume:'zombie-archive'},face:1};
  install(r,{sha256:'cc26c9141050ebce1e3be8e74bf792577dc5595b10dddee21f870d2206225c1d',
    rect:[11,574,504,399],pivot:[.5,1]});
  assert.equal(F.displayMuzzle(baked,gun,0,7).dark,true);
});

test('A machine projects the posed socket without editing the attack or implying a dart tube',()=>{
  const r=scene(),F=r.CQC_PROJECTILE_FLIGHT;
  const owner=Object.freeze({f:{uid:'archive__dwalker',costume:'original'},face:-1,attack:Object.freeze({def:gun,t:7})});
  const socket={forward:94,height:211};
  r.CQC_PASS19_VERSUS_SPATIAL={machineOrigin(p,m,o){
    assert.equal(p,owner);assert.equal(m,gun);assert.equal(o.frame,51);
    assert.equal(o.pose.versusMove,m);assert.equal(o.pose.versusAttack,p.attack);assert.equal(o.pose.face,-1);
    return socket;
  }};
  assert.equal(F.displayMuzzle(owner,gun,0,51),socket);
  assert.equal(F.displayMuzzle(owner,{...gun,tag:'tranq'},0,51).dark,true);
  assert.equal(F.displayMuzzle(owner,gun,9,51),undefined);
  assert.equal(F.displayMuzzle({...owner,f:{uid:'other'}},gun,0,51),undefined);
  delete r.CQC_PASS19_VERSUS_SPATIAL;
  assert.equal(F.displayMuzzle(owner,gun,0,51),undefined);
});

function machine(r,move){
  r.CQC_PASS18_MACHINES={hasComposite:()=>true,physical:()=>'test',
    bounds:()=>({left:0,top:0,width:712,height:652}),motionContext:()=>({nativeWorldScale:1}),
    rigSourcePoint(uid,tag,face,pose){
      const t=pose.attackTime*60;
      return {x:356+face*(30+t),y:80+t,pinsVerified:true,visible:true};
    }
  };
  return {uid:'test',costume:'original',power:1,reach:1,visual:{},combat:{
    passive:{},resource:{kind:'ammo',max:100,regen:0},moves:{special:move}}};
}

test('Each round keeps its own rack across a direct seek into a burst and a camera transform',()=>{
  const r=scene(),A=r.CQC_CODEX_VISEE,f=machine(r,{...gun,count:3,interval:5});
  const box={x:0,y:0,width:840,height:780,padding:64},transform={a:.75,e:20,f:-12};
  const ink=[],c={save(){},restore(){},translate(x,y){ink.push([x,y]);},rotate(){}};
  r.CQC_PASS18_VFX={drawProjectile:()=>true};
  r.CQC_PROJECTILE_FLIGHT={...r.CQC_PROJECTILE_FLIGHT,versus(){}};
  for(const face of [-1,1])for(const tick of [19,12,7,18,19]){
    ink.length=0;
    const state=A.sample(f,'special',tick,face),snapshot=JSON.stringify(state.projectiles);
    assert.ok(A.draw(c,{fighter:f,slot:'special',tick,face,pose:{attackTime:tick/60},box,transform,noFlash:true}));
    assert.equal(ink.length,state.projectiles.length);
    for(const [i,q]of state.projectiles.entries()){
      const at=tick-q.age+1;
      close(ink[i][0],20+.75*(420+face*(30+at+q.age*14)));
      close(ink[i][1],-12+.75*(64+80+at));
    }
    assert.equal(JSON.stringify(state.projectiles),snapshot);
  }
});

test('Only an original mounted sight borrows an existing training lock',()=>{
  const r=scene(),A=r.CQC_CODEX_VISEE,f=machine(r,{...gun,aimAtBody:true});
  const lock=Object.freeze({targetRig:[210,165],kind:'shot',locked:true});
  const attack=A.sample(f,'special',4,1).actor.attack;
  r.CQC_PASS19_NATIVE_AIM={solve(actor){
    assert.equal(actor.attack,attack);
    return {valid:true,weaponAim:6,target:{x:790,y:314},machineAim:lock};
  }};
  const stance=A.orient(f,'special',4,1);
  assert.equal(stance.versusAttack,attack);assert.equal(stance.machineAim,lock);assert.equal(stance.weaponAim,6);
  assert.equal(A.orient({...f,costume:'archive'},'special',4,1),undefined);
  assert.equal(A.orient(f,'idle',4,1),undefined);
  r.CQC_PASS19_NATIVE_AIM.solve=()=>({valid:true,weaponAim:6});
  assert.equal(A.orient(f,'special',4,1),undefined);
});
