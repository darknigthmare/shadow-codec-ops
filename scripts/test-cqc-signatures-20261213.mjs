import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const context = vm.createContext({console});
for (const name of ['cqc-styles-core','cqc-styles-archives','cqc-styles-renforts','cqc-styles-npc',
  'cqc-styles-extra','cqc-styles','cqc-p74-tag-team','cqc-pass8-combat-engine']) {
  const file=new URL('../public/cqc/src/'+name+'.js',import.meta.url);
  vm.runInContext(readFileSync(file,'utf8'),context,{filename:name+'.js'});
}
const {CQC_STYLES:styles,CQCCombat048Pass8:engine}=context;
const uids=['CORE','ARCHIVES','RENFORTS','NPC','EXTRA'].flatMap(k=>Object.keys(context['CQC_STYLE_'+k]));

function fighter(uid='core__meryl_mgs1') {
  const moves={};
  for (const slot of engine.SLOTS) moves[slot]={
    slot,name:slot,kind:'melee',tag:'strike',level:'mid',startup:4,active:3,recovery:18,
    damage:350,reach:130,cost:0,meter:0
  };
  return {uid,name:uid,ep:'TEST',power:1,speed:1,reach:1,visual:{kind:'human'},
    combat:{resource:{kind:'energy',label:'TEST',max:100,regen:0},passive:{},links:[],moves}};
}

function setup(bonus='jauge'){
  const a=fighter(),b=fighter('other');
  styles.install([a,b]);
  a.combat.signature={...a.combat.signature,bonus};
  const s=engine.create(a,b,{skipIntro:true,seconds:99,rounds:1});
  s.a.x=500;s.b.x=570;
  const frames=(slot,other={})=>{
    for (let i=0;i<4;i++)engine.step(s,[{...engine.empty(),slot:i?null:slot},{...engine.empty(),...other}]);
  };
  const events=type=>s.events.filter(e=>e.type===type);
  return {s,p:s.a,d:s.b,frames,events};
}

test('382 separate incarnations retain their original kit and compatible links',()=>{
  assert.equal(uids.length,382);
  assert.equal(new Set(uids).size,382);
  assert.equal(new Set(uids.map(uid=>styles.signature(uid).name)).size,382);
  assert.equal(styles.signature('unknown'),null);
  for(const uid of uids){
    const f=fighter(uid),base=f.combat;
    base.links=[['light','special'],['super','heavy']];
    base.moves.super.kind='mobility';
    const snapshot=structuredClone(base);
    styles.install([f]);
    const {signature:sig,links,moves}=f.combat;
    assert.deepEqual(base,snapshot);
    assert.equal(sig,styles.signature(uid));
    assert.equal(links[0].join(),[sig.from,sig.to].join());
    assert.equal(links[1].join(),'light,special');
    assert.equal(links.length,2);
    assert.ok(sig.style&&sig.effect&&sig.name&&Object.isFrozen(sig));
    for(const [slot,name] of Object.entries(styles.names(uid))) {
      assert.equal(moves[slot].name,name);
      assert.ok(moves[slot].damage>=0&&moves[slot].startup>0&&moves[slot].recovery>0);
    }
    const installed=f.combat;
    styles.install([f]);
    assert.equal(f.combat,installed);
  }
});

test('A rejected or late continuation cannot consume or invent a confirmation',()=>{
  const {p,s,frames,events}=setup();
  frames('light');
  const current=p.attack;
  assert.equal(current.confirmed,true);
  for(const [obj,field,value] of [[p.cooldowns,'heavy',2],[p.f.combat.moves.heavy,'cost',101],
      [p.f.combat.moves.heavy,'meter',100]]) {
    obj[field]=value;
    assert.equal(engine.start(s,p,'heavy'),false);
    assert.equal(p.attack,current);
    assert.equal(p.chainDepth,0);
    assert.equal(events('confirmCancel').length,0);
    obj[field]=0;
  }
  current.t=current.def.startup+current.def.active+12;
  assert.equal(engine.start(s,p,'heavy'),false);
  assert.equal(events('signature').length,0);
});

test('A signature requires a clean second contact with the same actor',()=>{
  for(const outcome of ['guard','miss','team change','armor','cooldown','defeat']){
    const {p,d,frames,events}=setup();
    if(outcome==='cooldown')p.cooldowns.signature=20;
    frames('light');
    d.hit=0;
    if(outcome==='team change')d.actorId='partner';
    if(outcome==='miss')d.x=960;
    if(outcome==='armor')d.buffs.armor={t:50,hits:1};
    if(outcome==='defeat')d.life=1;
    frames('heavy',{guard:outcome==='guard'});
    assert.equal(events('confirmCancel').length,1,outcome);
    assert.equal(events('signature').length,0,outcome);
    if(outcome==='guard')assert.equal(events('block').length,1);
  }
});

test('The CPU confirms its own contact and a new round clears the timer',()=>{
  const {s,p,d,frames,events}=setup();
  frames('light');
  assert.equal(engine.cpu(s,p,d).slot,'heavy');
  frames('heavy');
  assert.equal(events('signature').length,1);
  assert.equal(p.cooldowns.signature,180);
  assert.equal(d.cooldowns.signature,undefined);
  frames(null);
  assert.equal(p.cooldowns.signature,176);
  engine.reset(s);
  assert.equal(s.a.cooldowns.signature,undefined);
});

const checks={
  elan:(p,d,x)=>assert.equal(p.x,x+24),
  retrait:(p,d,x)=>assert.equal(p.x,x-42),
  garde:p=>assert.ok(p.guard>=58&&p.guard<62),
  jauge:p=>assert.equal(p.meter,22),
  reserve:p=>assert.equal(p.r,60),
  soin:p=>assert.deepEqual([p.life,p.gray],[9910,30]),
  lecture:(p,d)=>assert.equal(d.statuses.marked.t,120),
  pression:(p,d)=>assert.ok(d.guard>=24&&d.guard<28),
  rupture:(p,d)=>assert.equal(d.vx,11),
  ralentir:(p,d)=>assert.equal(d.statuses.slow.t,90),
  rebond:(p,d)=>assert.ok(!d.onGround&&d.vy<0),
  purge:p=>assert.ok(!p.statuses.slow&&!p.statuses.drowsy&&!p.statuses.marked&&!p.drowsy),
  ouverture:p=>assert.deepEqual([p.cooldowns.special,p.attack.def.recovery,p.f.combat.moves.heavy.recovery],[47,12,18]),
  abri:p=>assert.deepEqual([p.buffs.armor.t,p.buffs.armor.hits],[60,1])
};
assert.deepEqual(new Set(uids.map(uid=>styles.signature(uid).bonus)),new Set(Object.keys(checks)));
for(const [bonus,check] of Object.entries(checks)){
  test('Two confirmed hits trigger '+bonus+' exactly once',()=>{
    const {s,p,d,frames,events}=setup(bonus);
    p.guard=d.guard=40;p.r=40;p.cooldowns.special=100;
    p.life=9750;p.gray=190;
    p.statuses={slow:{t:50},drowsy:{t:50},marked:{t:50}};
    p.drowsy=10;
    const x=p.x;
    frames('light');frames('heavy');
    assert.equal(events('signature').length,1);
    check(p,d,x);
    if(bonus==='lecture'){
      const before=d.life;
      engine.damage(s,p,d,p.f.combat.moves.light);
      assert.equal(before-d.life,Math.round(350*1.12*.74));
      assert.equal(d.statuses.marked,undefined);
    }
    frames(null);
    assert.equal(events('signature').length,1);
  });
}
