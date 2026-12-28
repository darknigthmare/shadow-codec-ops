import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const data=JSON.parse(read('data/veilbreak-content.json'));
const machines=[...data.enemies,...data.bosses].filter(f=>f.visual.kind==='machine');
function load(veilbreak=false,install=true){
  const root=vm.createContext({});
  const run=file=>vm.runInContext(read(file),root);
  run(veilbreak?'originals/veilbreak/battle-space.js':'src/cqc-pass19-versus-spatial.js');
  run('src/cqc-p74-tag-team.js');
  run('src/cqc-pass8-combat-engine.js');
  run('src/cqc-machines-degats.js');
  const sys=root.CQC_MACHINES_DEGATS,combat=root.CQCCombat048Pass8;
  const base=root.CQC_PASS19_VERSUS_SPATIAL;
  if(install)sys.install(base);
  const spatial=root.CQC_PASS19_VERSUS_SPATIAL;
  const create=(options={},target=machines.at(-1),source=data.fighters[0])=>
    combat.create({...source,power:1},target,{skipIntro:true,machineDamage:true,...options});
  return {root,sys,combat,base,spatial,create};
}
function hit(combat,s,slot,damage,extra={}){
  s.b.comboHits=0;
  return combat.damage(s,s.a,s.b,{kind:'melee',tag:'strike',level:'mid',slot,damage,...extra});
}
const parts=['weapon','drive','core'];

test('The default round and historical replays are byte-identical to the unmodified solver',()=>{
  function exercise(install,veilbreak){
    const {create,sys,combat}=load(veilbreak,install);
    const s=create({machineDamage:undefined,replay:true});
    for(let i=0;i<130;i++){
      if(i===22)hit(combat,s,'heavy',2600);
      if(i===58)hit(combat,s,'low',2250);
      if(i===93)hit(combat,s,'light',2710);
      sys.prepare(s);
      combat.step(s,[{right:true},{left:true,slot:i%19===0?'special':null}]);
    }
    assert.equal(sys.condition(s.b),null);
    return JSON.stringify(s);
  }
  for(const vb of [true,false])assert.equal(exercise(true,vb),exercise(false,vb));
});

test('Installation preserves the frozen Veilbreak adapter and existing independent plate effects',()=>{
  const {root,sys,combat,base,spatial,create}=load(true);
  assert.ok(Object.isFrozen(base)&&Object.isFrozen(spatial)&&base!==spatial);
  assert.equal(sys.install(base),spatial);
  assert.equal(sys.install(spatial),spatial);
  const receipts=[];
  root.VeilbreakPanels={movementScale:()=>.78,contactScale:()=>1.16,recordDamage:(_,p,m,n)=>receipts.push([p,m.slot,n])};
  const s=create();
  assert.equal(spatial.movementScale(s.b),.78);
  hit(combat,s,'low',2000);
  assert.equal(spatial.movementScale(s.b),.7);
  hit(combat,s,'light',2400);
  assert.equal(spatial.contactScale(s.b,{}),1.28);
  assert.equal(hit(combat,s,'light',100).amount,128);
  assert.deepEqual(receipts,[[s.b,'low',2320],[s.b,'light',2784],[s.b,'light',128]]);
});

test('Only actual lost health wears the selected subsystem and every failure triggers once',()=>{
  const {sys,combat,create}=load();
  const s=create();
  assert.equal(sys.condition(s.a),null);
  s.b.block=true;
  const blocked=hit(combat,s,'heavy',1000);
  assert.equal(blocked.amount,120);
  assert.equal(sys.condition(s.b).weapon.integrity,95);
  s.b.block=false;
  hit(combat,s,'special',2280,{level:'high'});
  hit(combat,s,'heavy',200);
  assert.equal(s.metrics.machineWeaponLost,1);
  assert.deepEqual(parts.map(k=>sys.condition(s.b)[k].integrity),[0,100,100]);
  hit(combat,s,'heavy',2200,{level:'low'});
  assert.deepEqual(parts.map(k=>sys.condition(s.b)[k].integrity),[0,0,100]);
  assert.equal(hit(combat,s,'light',2600).amount,2600);
  assert.equal(hit(combat,s,'light',500).amount,560);
  assert.deepEqual(parts.map(k=>sys.condition(s.b)[k].broken),[true,true,true]);
  assert.equal(s.metrics.machineDriveLost,1);
  assert.equal(s.metrics.machineCoreLost,1);
  assert.ok(Object.isFrozen(sys.condition(s.b).core));
});

test('Version 1 keeps the old uniform weapon penalty without changing the catalog or another actor',()=>{
  const {sys,combat,create}=load(true);
  assert.equal(machines.length,19);
  for(const f of machines){
    const before=JSON.stringify(f),s=create({machineDamageVersion:1},f,f);
    const initial=f.combat.moves.special;
    hit(combat,s,'heavy',2400);
    sys.prepare(s);sys.prepare(s);
    assert.equal(s.b.f.combat.moves.special.damage,Math.round(initial.damage*.7),f.id);
    assert.equal(s.b.f.combat.moves.light,f.combat.moves.light);
    assert.equal(s.a.f.combat.moves.special,initial);
    assert.equal(JSON.stringify(f),before);
    const next={...f,combat:{...f.combat,moves:{...f.combat.moves,special:{...initial,damage:1000}}}};
    s.b.f=next;sys.prepare(s);
    assert.equal(s.b.f.combat.moves.special.damage,700,'boss overrides must not restore a broken weapon');
    combat.reset(s);
    assert.equal(s.b.f,next);
    assert.equal(sys.condition(s.b).weapon.integrity,100);
  }
});

test('Actuator loss slows commanded movement but leaves knockback and the stationary sentry intact',()=>{
  const {sys,combat,create}=load();
  const s=create({},machines.find(f=>f.id==='vb_boss_drydock_goliath'));
  function advance(){
    s.b.hit=s.b.cool=s.b.blockstun=0;
    sys.prepare(s);combat.step(s,[{},{left:true}]);
    return s.b.vx;
  }
  const speed=advance();
  hit(combat,s,'specialDown',2200);
  const vx=s.b.vx;
  sys.prepare(s);combat.step(s);
  assert.equal(s.b.vx,vx*.82);
  assert.equal(advance(),speed*.7);
  const f=machines.find(f=>f.id==='vb_enemy_fixed_sentry');
  const sentinel=create({},f);
  hit(combat,sentinel,'low',2200);
  sys.prepare(sentinel);
  assert.equal(sentinel.b.f.combat.moves.special.startup,f.combat.moves.special.startup+6);
  assert.equal(sys.condition(sentinel.b).drive.name,'Servomoteur');
});

test('Training recovery, round resets and tags cannot leak a disabled moveset to other fighters',()=>{
  const {sys,combat,create}=load();
  const target=machines.at(-1);
  const s=create({training:true},target);
  hit(combat,s,'heavy',2400);
  sys.prepare(s);
  assert.notEqual(s.b.f,target);
  s.b.life=s.b.max;
  sys.prepare(s);
  assert.equal(s.b.f,target);
  assert.equal(sys.condition(s.b).weapon.integrity,100);
  const t=create({teams:[[data.fighters[0],data.fighters[1]],[target,machines[1]]]},target);
  const reserve=t.teams[1].members[1];
  combat.damage(t,t.a,reserve,{slot:'heavy',kind:'melee',level:'mid',damage:3000});
  sys.prepare(t);
  assert.ok(sys.condition(reserve).weapon.broken);
  assert.equal(sys.condition(t.b).weapon.integrity,100);
  combat.reset(t);
  assert.equal(sys.condition(t.teams[1].members[1]).weapon.integrity,100);
});

test('Inputs reproduce the same breaks and subsequent attacks without drawing a frame',()=>{
  const {sys,combat,create}=load();
  function replay(enabled,replay,machineDamageVersion=2){
    const s=create({machineDamage:enabled,replay,machineDamageVersion});
    s.b.x=s.a.x+70;
    const timeline=[];
    for(let i=0;i<280;i++){
      sys.prepare(s);
      combat.step(s,[i<220?{right:true,slot:'heavy'}:{},{slot:i>220?'special':null}]);
      timeline.push([s.b.x,s.a.life,s.b.life,sys.condition(s.b)?.weapon.integrity,
        s.b.attack?.def.damage,s.seed]);
    }
    return {timeline,events:JSON.stringify(s.events),broken:s.metrics.machineWeaponLost};
  }
  const live=replay(true,false);
  assert.equal(live.broken,1);
  assert.deepEqual(live,replay(true,true));
  assert.deepEqual(replay(true,true,1),replay(true,true,null));
  assert.notDeepEqual(live.timeline,replay(true,true,1).timeline);
  assert.equal(replay(false,true).broken,undefined);
});

test('All 19 live Veilbreak profiles isolate mounts, propulsion and protection, including phase replacements',()=>{
  const {sys,spatial,create,combat}=load(true);
  const combinations=new Set(),fields=new Set();
  for(const f of machines){
    const before=JSON.stringify(f),s=create({},f,f),old=f.combat.moves;
    const {weapon,drive,core}=sys.condition(s.b);
    combinations.add([weapon.name,drive.name,core.name].join(','));
    assert.notEqual(weapon.name,'Armement',f.id);
    spatial.recordDamage(s,s.b,{slot:'heavy'},3000);
    sys.prepare(s);
    const broken=s.b.f.combat.moves;
    assert.equal(broken.light,old.light);
    assert.equal(s.a.f.combat.moves.special,old.special);
    assert.equal(spatial.movementScale(s.b),1);
    assert.equal(spatial.contactScale(s.b,{}),1);
    for(const slot of ['special','super']){
      const changed=Object.keys(old[slot]).filter(k=>old[slot][k]!==broken[slot][k]);
      assert.equal(changed.length,1,f.id+' / '+slot);
      const key=changed[0];
      fields.add(key);
      const value=broken[slot][key];
      assert.ok(value>0&&(key==='startup'?value>old[slot][key]:value<old[slot][key]),f.id);
    }
    const next={...f,combat:{...f.combat,moves:{...old,special:{...old.special,active:12}}}};
    s.b.f=next;sys.prepare(s);
    assert.deepEqual({...s.b.f.combat.moves.special},{...broken.special,active:12},f.id);
    spatial.recordDamage(s,s.b,{slot:'low'},3000);
    spatial.recordDamage(s,s.b,{slot:'light'},3000);
    sys.prepare(s);
    const pace=spatial.movementScale(s.b),moves=s.b.f.combat.moves;
    if(f.controllerRequirements?.stationary){
      assert.equal(moves.special.startup,old.special.startup+6);
      assert.equal(moves.special.count,old.special.count-1);
      assert.equal(moves.specialBack,old.specialBack);
    }else{
      assert.ok(pace>0&&pace<1);
      assert.ok(moves.specialBack.travel<0);
      assert.ok(Math.abs(moves.specialBack.travel-old.specialBack.travel*pace)<1e-9);
      if(old.specialForward.travel)assert.equal(moves.specialForward.travel,
        old.specialForward.travel*Math.round(pace*100)/100);
    }
    assert.equal(spatial.contactScale(s.b,{}),(100+Number(core.effect.match(/\d+/)[0]))/100);
    assert.equal(JSON.stringify(f),before);
    combat.reset(s);
    assert.equal(s.b.f,next);
    assert.equal(sys.condition(s.b).weapon.integrity,100);
  }
  assert.equal(combinations.size,19);
  assert.deepEqual([...fields].sort(),['count','damage','reach','speed','startup']);
});

test('Salvo, velocity and ignition changes reach actual launches and leave in-flight rounds alone',()=>{
  const {sys,spatial,create,combat}=load(true);
  function shoot(id,disabled){
    const f=machines.find(m=>m.id===id),s=create({},f);
    if(disabled)spatial.recordDamage(s,s.b,{slot:'heavy'},3000);
    for(let i=0;i<60&&!s.projectiles.length;i++){
      sys.prepare(s);combat.step(s,[{},{slot:'special'}]);
    }
    assert.ok(s.projectiles.length,id);
    const round=s.projectiles[0],def=round.def;
    const result={count:s.projectiles.length,speed:Math.abs(round.vx),frame:s.frame};
    if(!disabled){
      spatial.recordDamage(s,s.b,{slot:'heavy'},3000);sys.prepare(s);
      assert.equal(round.def,def);
      assert.notEqual(def,s.b.f.combat.moves.special);
    }
    return result;
  }
  for(const [id,field] of [['cinder_pump','count'],['custodian_k8','speed'],['drydock_goliath','frame']]){
    const full=shoot('vb_boss_'+id,false),partial=shoot('vb_boss_'+id,true);
    if(field==='count')assert.equal(partial.count,full.count-1);
    if(field==='speed')assert.ok(Math.abs(partial.speed-full.speed*.7)<1e-9);
    if(field==='frame')assert.equal(partial.frame,full.frame+12);
  }
});

test('A damaged seeker leaves the main gun alone and a signal relay shortens teleport range',()=>{
  const {sys,spatial,create}=load();
  const base=machines[0],moves=base.combat.moves;
  function actor(uid){
    const s=create({}, {...base,uid,combat:{...base.combat,moves:{
      ...moves,specialDown:{...moves.special,kind:'projectile',homing:.05},
      specialForward:{kind:'mobility',blink:230}
    }}});
    spatial.recordDamage(s,s.b,{slot:'heavy'},3000);sys.prepare(s);
    return s;
  }
  const rotor=actor('pass19__hammerhead_mgr');
  assert.equal(rotor.b.f.combat.moves.specialDown.homing,0);
  assert.equal(rotor.b.f.combat.moves.special,moves.special);
  const relay=actor('npc53__jd_ai_mgs4');
  spatial.recordDamage(relay,relay.b,{slot:'low'},3000);sys.prepare(relay);
  assert.equal(relay.b.f.combat.moves.specialForward.blink,Math.round(230*.63));
  assert.equal(relay.b.f.combat.moves.specialDown.homing,.05);
});

test('Released armor bounces in world space, follows camera only, and respects reduced motion',()=>{
  const {root,sys,spatial,create}=load(true);
  const s=create({},machines.find(f=>f.id==='vb_boss_drydock_goliath')),actor=s.b;
  actor.x=650;
  for(const file of ['rig-joints','goliath-rig','battle-machines'])
    vm.runInContext(read('originals/veilbreak/'+file+'.js'),root);
  const calls=[],angles=[];
  let last,zone;
  const ctx=new Proxy({
    canvas:{width:1280,height:720},
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h).fill(255)}),
    translate:(x,y)=>{last={x,y};},rotate:a=>angles.push(a),
    drawImage:()=>calls.push(last)
  },{get:(o,k)=>k in o?o[k]:(()=>{})});
  root.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
  spatial.recordDamage(s,actor,{slot:'heavy'},3000);
  function paint(frame,zoom=1,reducedMotion=false){
    s.frame=frame;
    const view={zoom,toX:x=>zoom*x+20,toY:y=>568+(y-568)*zoom,reducedMotion};
    calls.length=angles.length=0;
    const info={actor,state:s,fighter:actor.f,face:actor.face,width:240*zoom,height:160*zoom,
      x:view.toX(actor.x),y:view.toY(actor.y),view};
    sys.draw(ctx,info);
    zone=sys.hull(info)[0];
    return calls[0];
  }
  assert.equal(paint(0,1,true),undefined);
  const launch=paint(0),start=zone.angle;
  assert.ok(Math.abs(start)>.2);
  assert.deepEqual(angles.slice(1,4),[start,-start,start]);
  assert.ok(Math.hypot(launch.x-zone.socket.x,launch.y-zone.socket.y)<1e-8);
  const point=paint(19);
  assert.equal(angles[1],start,'a flying plate keeps its original mounting angle');
  assert.notEqual(zone.angle,start,'the arm continues to pivot after release');
  actor.x+=310;actor.y-=80;actor.face*=-1;
  assert.deepEqual(paint(19),point);
  const scaled=paint(19,.5);
  assert.equal(scaled.x,20+(point.x-20)*.5);
  assert.equal(scaled.y,568+(point.y-568)*.5);
  const ys=Array.from({length:89},(_,i)=>paint(i).y);
  assert.ok(ys.every(y=>y<568));
  assert.ok(ys.slice(21).some((y,i)=>y<ys[20+i]),'the panel should rebound');
  assert.equal(ys[88],ys[81]);
  assert.equal(paint(90),undefined);
});

test('All nineteen rigs expose three independent material and contact snapshots, including repaired rounds',()=>{
  const {sys,spatial,create,combat}=load(true);
  for(const f of machines){
    const s=create({},f),a={actor:s.b,state:s,width:420,height:240};
    const original=sys.hull(a);
    assert.deepEqual([...original].map(z=>z.key),parts);
    assert.ok(original.every(z=>z.material&&z.wear===0&&!z.broken&&!z.hit),f.id);
    spatial.recordDamage(s,s.b,{slot:'heavy',tag:'blade'},1200);
    spatial.recordDamage(s,s.b,{slot:'specialDown',tag:'rail'},550);
    const middle=sys.hull(a);
    assert.deepEqual([...middle].map(z=>z.wear),[.5,.25,0]);
    assert.deepEqual([...middle].map(z=>z.hit?.tag),['blade','rail',undefined]);
    middle[0].wear=1;middle[0].hit.amount=0;
    assert.equal(sys.hull(a)[0].hit.amount,1200);
    assert.equal(sys.hull(a)[0].wear,.5);
    spatial.recordDamage(s,s.b,{slot:'heavy',tag:'rail'},1200);
    s.frame=16;
    spatial.recordDamage(s,s.b,{slot:'heavy',tag:'blade'},500);
    assert.equal(sys.hull(a)[0].hit.frame,16);
    assert.equal(s.metrics.machineWeaponLost,1);
    combat.reset(s);
    assert.ok(sys.hull({...a,actor:s.b}).every(z=>z.wear===0&&!z.hit));
    const off=create({machineDamage:false},f);
    spatial.recordDamage(off,off.b,{slot:'heavy'},3000);
    assert.ok(sys.hull({...a,actor:off.b,state:off}).every(z=>z.wear===null&&!z.hit));
  }
});

test('The three articulated boss surfaces inherit actual joint placement and angle during an attack',()=>{
  const {root,sys,create}=load(true);
  for(const file of ['rig-joints','stilt-rig','custodian-rig','goliath-rig','battle-machines'])
    vm.runInContext(read('originals/veilbreak/'+file+'.js'),root);
  for(const id of ['stilt_04','custodian_k8','drydock_goliath']){
    const s=create({},machines.find(f=>f.id==='vb_boss_'+id)),actor=s.b;
    const a={actor,state:s,width:508,height:287};
    const before=sys.hull(a);
    const def=actor.f.combat.moves.special;
    actor.attack={name:'special',def,t:def.startup};
    s.frame+=def.startup;
    const after=sys.hull(a);
    assert.ok(before[0].angle!==after[0].angle,id);
    assert.ok(before[0].u!==after[0].u||before[0].v!==after[0].v,id);
    assert.ok([...before,...after].every(z=>Number.isFinite(z.u+z.v+z.angle)));
    assert.deepEqual(sys.hull(a),after);
  }
});

test('Versus plates use the live matrix relative to their native camera, once per pose',()=>{
  const {root,sys,create}=load();
  const s=create({},{...machines[0],uid:'completion__mk2_mgs4'});
  let reads=0,solves=0;
  root.CQC_PASS18_MACHINES={
    physical:()=> 'camera_rig',bounds:()=>({left:0,top:0,width:100,height:100}),
    inspectPlayablePose:(_f,_face,_scale,pose)=>pose,
    originalRigSnapshot(){reads++;return {cameras:[{sourceRigID:'camera_rig',
      definition:{parts:[{id:'camera'}],order:['camera']}}]};}
  };
  root.CQC_MACHINE_PARTS={pose:(rig,pose)=>{
    assert.equal(rig.order[0].id,'camera');
    solves++;
    return new Map([['camera',{visible:true,opacity:1,
      matrix:pose.live?[0,1,-1,0,66,21]:[1,0,0,1,57,15]}]]);
  }};
  const a={actor:s.b,state:s,width:100,height:100,face:1,nativePose:{live:true}};
  const before=JSON.stringify(s),[weapon]=sys.hull(a);
  assert.ok(Math.abs(weapon.u-.66)<1e-8);
  assert.ok(Math.abs(weapon.v-.79)<1e-8);
  assert.equal(weapon.angle,Math.PI/2);
  assert.deepEqual(sys.hull(a)[0],weapon);
  assert.equal(solves,2,'one reference and one current pose');
  assert.equal(JSON.stringify(s),before);
  s.frame++;a.nativePose={live:false};
  const held=sys.hull(a)[0];
  assert.ok(Math.abs(held.u-.57)<1e-8);
  assert.ok(Math.abs(held.v-.85)<1e-8);
  assert.equal(reads,1);
});

test('Moving silhouettes reject stale anchors, reacquire solid pixels and restore the original seat',()=>{
  const {sys,create,spatial}=load();
  const s=create(),p=s.b;
  spatial.recordDamage(s,p,{slot:'heavy'},3000);
  let edge=0;
  const c=new Proxy({canvas:{width:1280,height:720},
    getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(4*w*h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)data[(j*w+i)*4+3]=x+i>=edge?255:0;
      return {data};
    }},{get:(target,key)=>target[key]||(()=>{})});
  const a={actor:p,state:s,view:{reducedMotion:true},x:630,y:568,width:230,height:177,face:1};
  const seat=()=>{s.frame++;sys.draw(c,a);return sys.hull(a)[0].socket;};
  const home=seat();
  edge=home.x+17;const away=seat();
  assert.ok(away.x>edge);
  edge=2000;assert.equal(seat(),null,'a hidden socket emits nothing in empty space');
  edge=0;assert.deepEqual(seat(),home);
});

test('Signal projections fade in scan lines, without physical bounce or extension by a second hit',()=>{
  const {root,sys,spatial,create}=load();
  const s=create({},{...machines[0],uid:'npc53__jd_ai_mgs4'}),actor=s.b;
  spatial.recordDamage(s,actor,{slot:'low'},3000);
  const a={actor,state:s,x:650,y:568,height:200,width:260,face:actor.face,view:{zoom:1,toX:x=>x,toY:y=>y}};
  const slices=[],copies=[];
  const c=new Proxy({canvas:{width:1280,height:720},
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)}),
    rect(...points){slices.push(points);},drawImage(){copies.push(this.globalAlpha);}
  },{get:(o,k)=>k in o?o[k]:(()=>{})});
  root.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
  sys.draw(c,a);
  const start=sys.hull(a)[1].loss;
  assert.equal(slices.length,8);
  s.frame=18;actor.x+=87;
  spatial.recordDamage(s,actor,{slot:'low'},200);
  sys.draw(c,a);
  assert.equal(slices.length,16);
  assert.ok(copies[1]<copies[0]);
  assert.deepEqual(sys.hull(a)[1].loss,start);
  s.frame=30;
  sys.draw(c,a);assert.equal(copies.length,2);
});

test('An archived drawing inherits the bare chassis height without resizing a contact or replay',()=>{
  const uid='sample',chassis='rig',costume='zombie-archive',f={uid,costume};
  const calls=[];
  const root=vm.createContext({
    CQC_PASS19_SPATIAL_SCALE_READY:true,
    CQC_PASS18_MACHINE_DATA:{playable:{[uid]:[chassis]},states:{[chassis]:{kind:'heavy_biped'}}},
    CQC_PASS19_COSTUMES:{optionFor:(_,key)=>key===costume?{sprite:{displayHeight:230,review:{status:'archive'}}}:null},
    CQC_COMBAT_SPRITES:{draw:(c,f,x,y,side,scale)=>calls.push(scale)},
    CQC_PASS18_MACHINES:{physical:()=>chassis,drawPlayable:(c,f,x,y,side,scale)=>calls.push(scale)}
  });
  vm.runInContext(read('src/cqc-pass19-world-scale.js'),root);
  const api=root.CQC_PASS19_WORLD_SCALE;
  assert.equal(api.height(f).pixels,420);
  assert.equal(api.height(f).pixels,api.height(uid).pixels);
  assert.equal(api.simulationRatio(f),230/420);
  root.CQC_COMBAT_SPRITES.draw(null,f,0,0,-1,.5);
  assert.equal(calls.pop(),.5*420/230);
  root.CQC_PASS19_COSTUME_HEIGHTS={[uid]:{[costume]:{metres:1.82}}};
  assert.equal(api.height(f).pixels,220,'an explicit costume measurement still wins');
  root.CQC_PASS18_MACHINES.drawPlayable(null,f,0,0,1,.5);
  assert.equal(calls.pop(),.5*220/420);
  root.CQC_PASS40_FENRIR_CANDIDATE={uid};
  root.CQC_PASS18_MACHINES.drawPlayable(null,f,0,0,1,.5);
  assert.equal(calls.pop(),.5,'a private calibrated bridge already owns its world scale');
  root.CQC_PASS18_MACHINES.drawPlayable(null,uid,0,0,-1,.5);
  assert.equal(calls.pop(),.5);
});

test('A painted boss reserves both facings, full reach and the jump apex without changing the combat frame',()=>{
  const {root,spatial:sp}=load();
  const cell=(w,h,x)=>({file:'sample',rect:[0,0,w,h],pivot:[x,1]});
  const idle=cell(47,100,.5),reach=cell(210,160,.12);
  const base={facing:1,displayHeight:100,baseFrameHeight:100,actions:{idle:{frames:[idle]}}};
  const play={...base,actions:{...base.actions,attack:{frames:[reach]}}};
  root.CQC_PASS19_MACHINE_COSTUME_ROUTING={native:()=>true};
  root.CQC_COMBAT_SPRITES={
    getEntry:()=>base,getPlayableEntry:()=>play,selectFrame:(entry,pose)=>({frame:entry===play&&pose.attack?reach:idle})
  };
  root.CQC_PASS19_WORLD_SCALE={simulationRatio:()=>1,height:(f,o)=>({pixels:o?.simulation?100:430})};
  const f={uid:'sample',costume:'dite-archive',visual:{kind:'machine'}};
  const p={x:65,y:568,face:1,f,life:100},other={...p,x:1215,face:-1};
  const s={a:p,b:other,frame:20};
  const first=sp.camera(s);
  assert.equal(first.cameraPolicy,'fixed-giant-arena');
  for(const face of [-1,1]){
    p.x=face===1?1215:65;p.face=face;p.y=463.96;
    p.attack={name:'special',def:{startup:4,active:3,recovery:7},t:4};
    const view=sp.camera(s,.74,105);
    assert.equal(view.zoom,first.zoom);assert.equal(view.worldCenter,first.worldCenter);
    const drawn=sp.frameBounds(p,20),body=sp.frameBounds(p,20,1.12,false);
    assert.ok(view.toX(drawn.left)>=21.99&&view.toX(drawn.right)<=1258.01);
    assert.ok(view.toY(drawn.top)>=112);
    assert.ok(Math.abs(body.right-body.left-47*1.12)<1e-6);
    assert.deepEqual({...sp.actorLimits(s,p)},{left:65,right:1215});
  }
});

test('A separately painted axe rides its actual attack cell, including opposite pivots and transitions',()=>{
  const {root,sys,create}=load(),uid='core__khamsin';
  const s=create({},{...machines[0],uid,costume:'zombie-archive'}),actor=s.b;
  root.CQC_PASS19_MACHINE_COSTUME_ROUTING={native:()=>true};
  root.CQC_PASS18_MACHINES={inspectPlayablePose:()=>assert.fail('an alternate drawing has no native armature')};
  const frame={rect:[0,0,500,370],pivot:[.35,.96]},before=JSON.stringify(s);
  for(const face of [1,-1]){
    const nativeSpriteMotion={};
    const a={actor,state:s,width:420,height:340,face,nativePose:{nativeSpriteMotion}};
    sys.captureFrame(nativeSpriteMotion,{uid},{frame,action:'attack',index:0},face<0,.8);
    const [weapon]=sys.hull(a);
    assert.ok(Math.abs((weapon.u-.5)*a.width-(.79-.35)*400)<1e-6);
    assert.ok(Math.abs(weapon.v*a.height-(.23-.04)*296)<1e-6);
    const key=sys.poseKey(a);
    const next={};
    sys.captureFrame(next,{uid},{frame,action:'guard',index:0},face<0,.8);
    a.nativePose={nativeSpriteMotion:next};
    assert.notEqual(sys.poseKey(a),key);
    assert.ok(sys.hull(a)[0].v>weapon.v+.5);
  }
  assert.equal(JSON.stringify(s),before);
});

test('A shared tripod camera follows the raised third forearm on both sides',()=>{
  const {root,sys,create}=load(),uid='completion__dwarf_gekko_mgs4';
  const s=create({},{...machines[0],uid}),actor=s.b;
  root.CQC_PASS18_MACHINES={
    physical:()=> 'single',bounds:()=>({left:0,top:0,width:100,height:100}),
    inspectPlayablePose:()=>({live:true}),
    originalRigSnapshot:()=>({cameras:[{sourceRigID:'single',definition:{parts:[],order:[]}}]})
  };
  root.CQC_MACHINE_PARTS={pose:(_,pose)=>new Map(['arm0_forearm','arm1_forearm','arm2_forearm'].map((name,i)=>
    [name,{visible:true,opacity:1,matrix:[1,0,0,1,pose.live?(i===2?10:-10):0,0]}]))};
  for(const face of [1,-1]){
    const [weapon,drive]=sys.hull({actor,state:s,width:100,height:100,face,nativePose:{}});
    assert.ok(Math.abs(face*(weapon.u-.5)-.27)<1e-6);
    assert.ok(Math.abs(face*(drive.u-.5)-.14)<1e-6);
  }
});

test('Collapsed painted walkers keep their different weapons over the hull, away from the extended feet',()=>{
  const {root,sys,create}=load();
  root.CQC_PASS19_MACHINE_COSTUME_ROUTING={native:()=>true};
  const frame={rect:[0,0,180,100],pivot:[.5,1]};
  for(const face of [-1,1]){
    const weapons=new Set();
    for(const uid of ['pass19__gekko_suicide_mgs4','pass19__gekko_missile_mgs4','pass19__gekko_mgr']){
      const state=create({},{...machines[0],uid,costume:'oc-furry-archive'}),actor=state.b;
      const nativeSpriteMotion={};
      actor.life=0;
      sys.captureFrame(nativeSpriteMotion,{uid},{frame,action:'ko',index:0},face<0,1);
      const [weapon,drive,core]=sys.hull({actor,state,width:180,height:100,face,nativePose:{nativeSpriteMotion}});
      assert.ok(core.u<weapon.u&&weapon.u<drive.u,uid+' launcher projects past the hull');
      assert.ok(drive.v<core.v&&core.v<weapon.v,uid+' leg above the hull');
      weapons.add(weapon.u);
    }
    assert.equal(weapons.size,3);
  }
});

test('A calibrated quadruped reads its own draw, including weapon tilt on a left-facing camera',()=>{
  const {sys,create}=load(),uid='pass19__fenrir_mgr';
  const s=create({},{...machines[0],uid}),actor=s.b;
  const nativeSpriteMotion={};
  sys.capture(nativeSpriteMotion,120,[[44,-103,.3],[-37,-31],[0,-50]]);
  const a={actor,state:s,width:480,height:240,face:-1,nativePose:{nativeSpriteMotion}};
  const hull=sys.hull(a);
  assert.ok(Math.abs((.5-hull[0].u)*a.width-88)<1e-6);
  assert.ok(Math.abs(hull[0].v*a.height-206)<1e-6);
  assert.equal(hull[0].angle,-.3);
});

test('Painted leaps follow the back below the saw and the next rigged frame regains priority',()=>{
  const {sys,create}=load(),uid='core__blade_wolf';
  const state=create({},{...machines[0],uid}),actor=state.b;
  const frame={rect:[0,0,200,140],pivot:[.5,1]};
  for(const face of [-1,1]){
    const poses=new Set();
    for(let index=0;index<3;index++){
      const nativeSpriteMotion={};
      const a={actor,state,width:200,height:140,face,nativePose:{nativeSpriteMotion}};
      sys.captureFrame(nativeSpriteMotion,{uid},{frame,action:'jump',index},false,1);
      const [weapon,drive,core]=sys.hull(a);
      assert.ok(drive.v<core.v&&core.v<weapon.v,face+'/'+index+' spine must stay on the torso');
      assert.ok(Number.isFinite(weapon.angle));
      poses.add([core.u,core.v,weapon.angle].join('/'));
    }
    assert.equal(poses.size,3);
    const nativeSpriteMotion={};
    sys.captureFrame(nativeSpriteMotion,{uid},{frame,action:'jump',index:0},false,1);
    sys.capture(nativeSpriteMotion,140,[[31,-84,.21],[-50,-42],[0,-68]]);
    const [weapon]=sys.hull({actor,state,width:200,height:140,face,nativePose:{nativeSpriteMotion}});
    assert.equal(weapon.angle,face*.21);
  }
});

test('A low kick keeps the damaged piston on the raised fist in both of Brad’s native sheets',()=>{
  const {sys,create}=load(),uid='core__bloody_brad';
  const frame={rect:[0,0,220,100],pivot:[.5,1]};
  for(const costume of ['original','tuxedo'])for(const face of [-1,1]){
    const state=create({},{...machines[0],uid,costume}),actor=state.b;
    const nativeSpriteMotion={};
    sys.captureFrame(nativeSpriteMotion,{uid},{frame,action:'low',index:1},false,1);
    const [weapon,drive]=sys.hull({actor,state,width:220,height:100,face,nativePose:{nativeSpriteMotion}});
    assert.ok(weapon.u>.4&&weapon.u<.6);
    assert.ok(weapon.v>.5&&drive.v<.4);
  }
});

test('A projection fitted with a physical shell sheds metal only in its armored outfit',()=>{
  const {sys,create}=load(),uid='npc53__jd_ai_mgs4';
  const s=create({},{...machines[0],uid,costume:'oc-metalgear-archive'}),actor=s.b;
  const a={actor,state:s,width:480,height:240,face:-1};
  assert.deepEqual([...sys.hull(a)].map(v=>v.material),['lens','alloy','steel']);
  actor.f.costume='original';
  assert.ok(sys.hull(a).every(v=>v.material==='projection'));
});
