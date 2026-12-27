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

test('All nineteen Veilbreak machines lose weapon power without changing the catalog or another actor',()=>{
  const {sys,combat,create}=load(true);
  assert.equal(machines.length,19);
  for(const f of machines){
    const before=JSON.stringify(f),s=create({},f,f);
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
  function replay(enabled,replay){
    const s=create({machineDamage:enabled,replay});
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
  assert.equal(replay(false,true).broken,undefined);
});
