import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function runtime(){
  const r=vm.createContext({});
  for(const name of ['pass19-smoke-mechanics','pass7-combat-fidelity','pass8-combat-engine',
    'projectile-flight','impacts','visee','codex-visee']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),r);
  }
  r.CQC_PASS7_COMBAT_FIDELITY.attachEngine(r.CQCCombat048Pass8);
  return r;
}

function fighter(extra={},uid='test'){
  const special={kind:'projectile',tag:'ballistic',slot:'special',name:'Test',startup:7,active:2,recovery:30,
    damage:160,height:130,reach:92,speed:14,level:'mid',...extra};
  return {uid,costume:'original',power:1,reach:1,visual:{},combat:{
    passive:{},resource:{kind:'ammo',max:100,regen:0},moves:{special}}};
}

test('Delayed rounds appear at their real first step in either direction, including out-of-order seeks',()=>{
  const r=runtime(),v=r.CQC_CODEX_VISEE,E=r.CQCCombat048Pass8;
  const f=fighter({count:4,interval:5,meter:75,telegraph:true,gravity:.25,vy:-2});
  const baseline=JSON.stringify(f);
  for(const face of [-1,1]){
    const state=E.create(f,f,{training:true,freeMeter:true,freeResource:true});
    const p=face===1?state.a:state.b;
    p.meter=100;
    assert.equal(E.start(state,p,'special'),true);
    const at=t=>v.sample(f,'special',t,face);
    const last=at(30),frames=[];
    for(let i=0;i<=30;i++){
      if(i)E.step(state,[E.empty(),E.empty()]);
      const snap=at(i);
      assert.equal(snap.actor.slot,p.slot);
      assert.equal(snap.actor.attack.t,i);
      assert.equal(snap.activation,i===7);
      assert.equal(snap.telegraph,i<7);
      const visible=state.projectiles.filter(q=>q.age>0);
      assert.equal(JSON.stringify(snap.projectiles),JSON.stringify(visible));
      assert.equal(snap.shots.length,visible.filter(q=>q.age===1).length);
      assert.equal(snap.shots.length,snap.events.filter(e=>e.type==='projectile'&&e.frame===i).length);
      if(snap.shots.length)frames.push(i);
    }
    assert.deepEqual(frames,[7,12,17,22]);
    assert.equal(at(30),last);
    assert.equal(at(11).projectiles.length,1);
    assert.equal(at(11).shots.length,0);
    for(const n of [-1,.5,39,Infinity])assert.equal(at(n),null);
  }
  assert.equal(JSON.stringify(f),baseline);
});

test('Chaff, smoke, payload fuses, traps and self effects come only from the isolated action',()=>{
  const r=runtime(),v=r.CQC_CODEX_VISEE;
  const chaff=fighter({kind:'chaff',tag:'chaff',slot:'specialDown',fuse:5},'core__old_snake');
  chaff.combat.moves.specialDown=chaff.combat.moves.special;
  const release=v.sample(chaff,'specialDown',7,1);
  assert.equal(release.shots.length,1);
  assert.ok(release.events.some(e=>e.type==='chaffProjectile'));
  assert.ok(v.sample(chaff,'specialDown',11,1).events.some(e=>e.type==='chaffDispersed'));
  for(const tag of ['explosive','smoke']){
    const f=fighter({tag,fuse:4});
    assert.equal(v.sample(f,'special',9).fx.length,0);
    const snap=v.sample(f,'special',10);
    assert.equal(snap.projectiles.length,0);
    assert.equal(snap.fx[0].kind,tag==='smoke'?'smoke-cloud':'blast');
    assert.equal(snap.events[0].type,tag==='smoke'?'smokeCloud':'explosion');
  }
  const trap=fighter({kind:'trap',tag:'snare',arm:12});
  assert.equal(v.sample(trap,'special',6).traps.length,0);
  assert.equal(v.sample(trap,'special',7).traps[0].age,1);
  assert.equal(v.sample(trap,'special',18).traps[0].age,12);
  const own=fighter({kind:'buff',buff:'cloak'});
  assert.ok(v.sample(own,'special',7).events.some(e=>e.type==='buff:cloak'));
  const other=fighter({kind:'buff',buff:'taunt',target:'enemy',reach:800});
  assert.ok(!v.sample(other,'special',7).events.some(e=>e.type==='buff:taunt'));
});

test('A denied move, a throw and a shot crossing the training reference never announce a hit',()=>{
  const {CQC_CODEX_VISEE:v}=runtime();
  const denied=fighter({kind:'melee',level:'throw',requiresStagger:true});
  assert.equal(v.sample(denied,'special',7),null);
  assert.equal(v.sample(denied,'idle',0),null);
  const f=fighter({speed:70});
  for(let t=0;t<27;t++){
    const snap=v.sample(f,'special',t);
    assert.ok(!snap.events.some(e=>/hit|damage|guard|mark/i.test(e.type)));
    assert.equal(snap.fx.length,0);
  }
});

test('Zandatsu uses the opening in the isolated Codex only. A duel still requires a real hit',()=>{
  const {CQC_CODEX_VISEE:v,CQCCombat048Pass8:E}=runtime();
  const f=fighter({kind:'melee',level:'mid',tag:'zandatsu',requiresStagger:true,
    startup:12,active:3,recovery:36,reach:112,restoreEnergy:30,heal:240},'core__raiden');
  f.combat.moves.throw={...f.combat.moves.special,slot:'throw'};
  for(const face of [-1,1]){
    const s=E.create(f,f,{training:true,freeMeter:true,freeResource:true});
    const p=face===1?s.a:s.b;
    const before=JSON.stringify(s);
    for(const t of [14,12,11,15,13,12]){
      const q=v.sample(f,'throw',t,face);
      assert.equal(q.actor.attack.t,t);
      assert.equal(!!E.hitbox(q.actor),t>=12&&t<=14);
      assert.ok(!q.events.some(e=>/hit|damage|heal|restore|extract/i.test(e.type)));
      assert.equal(q.projectiles.length,0);
    }
    assert.equal(JSON.stringify(s),before);
    assert.ok(!E.start(s,p,'throw'));
  }
});

function layers(){
  const r=runtime(),v=r.CQC_CODEX_VISEE,draws=[],calls=[];
  const canvas={},ctx={canvas:{},save(){},restore(){},rotate(){},scale(){},translate(...coords){draws.push(coords);}};
  const box={x:0,y:0,width:840,height:780,padding:95},transform={a:.5,e:42,f:37};
  const paint=(f,t,face,more={})=>v.draw(ctx,{fighter:f,slot:'special',tick:t,face,canvas,box,transform,...more});
  r.CQC_COMBAT_SPRITES={previewGeometry:()=>({x:420,y:630,scale:1.12*1.5*2})};
  r.CQC_PASS19_WORLD_SCALE={height:()=>({ratio:1.5})};
  r.CQC_PASS18_VFX={
    whenReady:async f=>{calls.push(['prepare',f[0].uid]);return true;},
    drawMuzzle(c,p,m,age,z,opts){calls.push(['muzzle',age,z,opts.visualOrigin]);return true;},
    drawProjectile(c,q,z,p,opts){calls.push(['projectile',q.age,z,opts.reducedMotion]);return true;}
  };
  r.CQC_PROJECTILE_FLIGHT={...r.CQC_PROJECTILE_FLIGHT,versus(c,q,p,z,opts){calls.push(['flight',q.id,z,opts.noFlash]);}};
  return {r,v,ctx,draws,calls,paint};
}

test('A separate layer follows the fitted pivot, camera and recoil without painting into the pose canvas',async()=>{
  for(const face of [-1,1]){
    const {v,ctx,draws,calls,paint}=layers();
    const f=fighter();
    assert.equal(await v.prepare(f),true);
    assert.equal(paint(f,6,face),false);
    assert.equal(paint(f,7,face,{canvas:ctx.canvas}),false);
    assert.equal(paint(f,7,face,{frame:false}),false);
    assert.deepEqual(calls,[['prepare','test']]);
    assert.equal(paint(f,7,face),true);
    assert.deepEqual(draws,[[252+face*66,222]]);
    assert.equal(calls[1][0],'muzzle');
    assert.deepEqual(calls[2],['flight',1,1,false]);
    assert.deepEqual(calls[3],['projectile',1,1,false]);
    const tip={x:252+face*52,y:201,angle:0};
    paint(f,8,face,{pose:{nativeSpriteMotion:{barrel:tip}}});
    const origin=calls[4][3];
    assert.deepEqual([origin.forward,origin.height],[52,151]);
    calls.length=0;
    paint(f,7,face,{noFlash:true});
    paint(f,7,face,{reducedMotion:true});
    assert.equal(calls.filter(([kind])=>kind==='muzzle').length,0);
    assert.ok(calls.some(([kind,,,reduced])=>kind==='projectile'&&reduced));
  }
});

test('A melee whiff uses the active hitbox, never an impact, grab or recovery flash',()=>{
  const {r,paint,calls}=layers();
  r.CQC_IMPACTS={...r.CQC_IMPACTS,melee:(c,m,t,z,opts)=>calls.push([m.reach,t,z,opts.noFlash])};
  const f=fighter({kind:'melee',tag:'strike'});
  assert.equal(paint(f,6,1),false);
  assert.equal(paint(f,7,1,{noFlash:true}),true);
  assert.equal(paint(f,8,1),true);
  assert.equal(paint(f,9,1),false);
  assert.equal(paint(fighter({kind:'melee',level:'throw'}),7,1),false);
  assert.deepEqual(calls,[[92,0,1,true],[92,.5,1,false]]);
});

test('A painted carbine flash anchors the round throughout recovery without a second muzzle',()=>{
  const tips=[
    [1,'eb559c00f6f9fc27fb184178acbbaa313b1c5ccdee471cc5884ca0c3c30cfce1',
      [736,733,406,349],[.3772143446325465,.9856733524355301],[1082,801.5]],
    [-1,'7d0f7eea2f20d605130f0db3d4b221ada75b40cfb2f3add683bdbb296f161339',
      [741,743,368,327],[.6152029948945146,.9847094801223242],[803,810.5]]
  ];
  for(const [face,sha256,rect,pivot,tip] of tips){
    const {r,draws,calls,paint}=layers();
    const f=fighter({slot:'specialForward',active:1},'oc__parallaxe');
    f.combat.moves.specialForward=f.combat.moves.special;
    const frame={sha256,rect,pivot};
    const actions={shoot:{frames:[frame]}};
    r.CQC_COMBAT_SPRITES.selectFrame=()=>({frame});
    r.CQC_COMBAT_SPRITES.getPlayableEntry=()=>({facing:1,actions,oppositeActions:actions,
      phaseMap:{shoot:{active:[0]}},displayHeight:230,baseFrameHeight:360});
    for(const t of [10,7,9]){
      assert.equal(paint(f,t,face,{slot:'specialForward'}),true);
      const [x,y]=draws.at(-1),unit=1.12*1.5*230/360;
      assert.ok(Math.abs(x-252-(tip[0]-rect[0]-pivot[0]*rect[2])*unit-face*(t-6)*14)<1e-8);
      assert.ok(Math.abs(y-352-(tip[1]-rect[1]-pivot[1]*rect[3])*unit)<1e-8);
    }
    assert.ok(!calls.some(([kind])=>kind==='muzzle'));
    frame.sha256='unreviewed';
    paint(f,7,face,{slot:'specialForward'});
    assert.ok(calls.some(([kind])=>kind==='muzzle'));
  }
});

test('The machine projection uses the same fitted chassis and native travel scale in both views',()=>{
  const {r,draws,paint}=layers();
  r.CQC_PASS18_MACHINES={hasComposite:()=>true,physical:()=>1,
    bounds:()=>({width:200,height:100}),motionContext:()=>({nativeWorldScale:1.625})};
  const f=fighter();
  for(const face of [-1,1]){
    assert.equal(paint(f,7,face),true);
    const [x,y]=draws.at(-1);
    assert.deepEqual([x,y],[252+face*66,183.25]);
  }
});

test('A telegraph follows both bearings, stops on release and never spawns a projectile during aiming',()=>{
  for(const face of [-1,1]){
    const {ctx,calls,draws,paint}=layers();
    const f=fighter({kind:'projectile',tag:'precision',telegraph:true,vy:-2});
    const angles=[],dashes=[];
    Object.assign(ctx,{
      globalAlpha:1,beginPath(){},stroke(){},moveTo(){},lineTo(){},arc(){},
      rotate(a){angles.push(a);},setLineDash(v){if(v.length)dashes.push(v.join(','));}
    });
    for(const t of [6,0,6]){
      assert.equal(paint(f,t,face,{reducedMotion:true}),true);
      assert.equal(ctx.lineDashOffset,0);
      assert.deepEqual(draws.at(-2),[252+face*52,222]);
      assert.ok(Math.abs(angles.at(-1)-Math.atan2(-2,face*14))<1e-8);
    }
    assert.equal(calls.length,0);
    assert.deepEqual(dashes,['14,8','14,8','14,8']);
    assert.equal(paint(f,7,face),true);
    assert.equal(dashes.length,3);
    assert.equal(calls.filter(([kind])=>kind==='projectile').length,1);
  }
});

test('A measured sidearm requires the original costume, exact source cell, direction and shot family',()=>{
  const {r,v,ctx,draws,paint,calls}=layers();
  const f=fighter({telegraph:true,active:1,count:3,interval:6});
  const right={sha256:'4846c12997ba1fc253a7a11b6881bb030c2814c176f1fb89d027dcfab532af24',
    rect:[1002,627,205,293],pivot:[.5,292/293]};
  const left={sha256:'de91f83139902e5eddac2df517382195f91e66867f199032a9fb2491784f8333',
    rect:[984,635,234,301],pivot:[.5,300/301]};
  const entry={facing:1,actions:{frame:right},oppositeActions:{frame:left},displayHeight:200,baseFrameHeight:336};
  r.CQC_COMBAT_SPRITES.getPlayableEntry=()=>entry;
  r.CQC_COMBAT_SPRITES.selectFrame=(e,p)=>{
    assert.equal(p.attackPhase,'active');
    assert.equal(p.phaseProgress,0);
    return {frame:e.actions.frame};
  };
  Object.assign(ctx,{globalAlpha:1,beginPath(){},stroke(){},moveTo(){},lineTo(){},arc(){},setLineDash(){}});
  for(const [face,cell,point,x,y] of [[1,right,[1204.5,672,0],352,105],[-1,left,[986.5,678,0],137.5,95]]){
    const mount=v.motion(f,'special',face);
    assert.equal(mount.source,'codex');
    assert.deepEqual(Array.from(mount.codexMuzzle(cell)),point);
    assert.equal(mount.codexMuzzle({...cell}),null);
    calls.length=draws.length=0;
    assert.equal(paint(f,6,face),true);
    const [dx,dy]=draws[0],[originX,originY]=draws[1];
    assert.ok(Math.abs(dx+originX-x)<1e-8&&Math.abs(dy+originY-y)<1e-8);
    draws.length=0;
    for(const t of [13,7]){
      assert.equal(paint(f,t,face),true);
      const [u,w]=draws.at(-1);
      assert.ok(Math.abs(u-x-face*14)<1e-8&&Math.abs(w-y)<1e-8);
    }
    const age3={x:x-face*7,y:y-6,angle:-.13};
    assert.equal(paint(f,10,face,{pose:{nativeSpriteMotion:{barrel:age3}}}),true);
    const muzzle=calls.filter(([kind])=>kind==='muzzle').at(-1);
    assert.equal(muzzle[1],3);
    assert.ok(Math.abs(252+face*muzzle[3].forward-age3.x)<1e-8);
    assert.ok(Math.abs(352-muzzle[3].height-age3.y)<1e-8);
  }
  for(const costume of ['edition','original-2']){
    const alt={...f,costume};
    assert.equal(v.motion(alt,'special',1).codexMuzzle,undefined);
    assert.equal(paint(alt,7,1),true);
    assert.deepEqual(draws.at(-1),[318,222]);
  }
  right.rect[0]++;
  assert.equal(v.motion(f,'special',1).codexMuzzle,undefined);
  right.rect[0]--;
  assert.equal(v.motion(fighter({tag:'explosive'}),'special',1).codexMuzzle,undefined);
  assert.equal(v.motion(fighter({projectileOrigin:{1:{forward:35,height:150}}}),'special',1).codexMuzzle,undefined);
});

test('A ballistic move with no visible gun keeps the round but adds no muzzle',()=>{
  const {r,paint,calls}=layers();
  const frame={sha256:'5906a011525f20ff40f11d86c7b5fa53d45984c803870148551f405964cdb67f',rect:[706,368,278,250]};
  r.CQC_COMBAT_SPRITES.getPlayableEntry=()=>({facing:-1});
  r.CQC_COMBAT_SPRITES.selectFrame=()=>({frame});
  assert.equal(paint(fighter(),7,-1),true);
  assert.deepEqual(calls.map(c=>c[0]),['flight','projectile']);
});

test('A long launcher clears the front of the training reference in both directions',()=>{
  const r=runtime(),v=r.CQC_CODEX_VISEE;
  const f=fighter({speed:520});
  assert.equal(v.sample(f,'special',7,1).shots.length,0);
  vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-pass19-versus-spatial.js',import.meta.url),'utf8'),r);
  for(const face of [-1,1]){
    const s=v.sample({...f},'special',7,face);
    assert.equal(s.actor.x,face===1?380:900);
    assert.equal(s.shots.length,1);
    assert.equal(s.shots[0].x,s.actor.x+face*572);
    assert.deepEqual(Array.from(s.events,e=>e.type),['activate','projectile']);
  }
});

test('A native aim lock survives the snapshot without advancing or mutating the training actor',()=>{
  const r=runtime(),v=r.CQC_CODEX_VISEE,locks=new WeakMap();
  const f=fighter({telegraph:true,aimAtBody:true}),m=f.combat.moves.special;
  let real;
  r.CQC_PASS19_NATIVE_AIM={
    prepare(p,move,box){
      real=p;
      if(!locks.has(p.attack))locks.set(p.attack,box);
    },
    releaseActor(p,move){
      const attack={...p.attack,t:move.startup};
      locks.set(attack,locks.get(p.attack));
      return {...p,attack};
    },
    solve(p){
      assert.ok(locks.get(p.attack));
      return {valid:true,velocity:{vx:15,vy:-2}};
    }
  };
  const at=t=>v.sample(f,'special',t);
  const a=at(2),box=locks.get(real.attack);
  assert.notEqual(a.actor.attack,real.attack);
  assert.equal(locks.get(a.actor.attack),box);
  assert.equal(a.actor.attack.t,2);
  assert.equal(real.attack.t,2);
  assert.ok(r.CQC_VISEE.path({frame:2},a.actor,r.CQCCombat048Pass8));
  const b=at(m.startup);
  assert.equal(b.actor.attack.t,m.startup);
  assert.equal(locks.get(b.actor.attack),box);
  assert.equal(at(2).actor.attack.t,2);
});
