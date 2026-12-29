import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const base=new URL('../public/cqc/',import.meta.url);
const file=name=>readFileSync(new URL(name,base),'utf8');

function lab(){
  const o=vm.createContext({});
  for(const name of ['gestes','cadence','choc','pass8-combat-engine']){
    vm.runInContext(file('src/cqc-'+name+'.js'),o);
  }
  return o;
}
const cast=(slot,extra)=>({uid:'test',speed:1,power:1,reach:1,defense:1,visual:{},combat:{
  passive:{},resource:{kind:'ammo',max:100,regen:0},moves:{
    [slot]:{kind:'melee',slot,name:'Test',startup:4,active:3,recovery:35,
      tag:'strike',damage:760,height:130,reach:133,level:'mid',...extra}
  }}});
const trials=[
  ['light',{},'high'],['low',{level:'low'},'low'],['heavy',{damage:1450},'power'],
  ['special',{kind:'projectile',tag:'ballistic',speed:15},'round'],
  ['throw',{level:'throw',tag:'grapple'},'throw'],
  ['special',{tag:'electric'},'shock'],['special',{tag:'blade'},'blade'],
  ['heavy',{launch:-10},'lift'],['special',{},'break']
];
test('Each real contact uses the struck actor and move, even when both sides turn around',()=>{
  const {CQC_CHOC:C,CQCCombat048Pass8:E,CQC_CADENCE:D}=lab();
  const curves=new Set();
  for(const [slot,extra,key] of trials)for(const d of [0,1]){
    const f=cast(slot,extra),s=E.create(f,f,{training:true,dummy:key==='break'?'guard':'idle'});
    const [a,p]=d?[s.b,s.a]:[s.a,s.b];
    s.a.x=580;s.b.x=656;
    if(key==='break')p.guard=1;
    assert.equal(E.start(s,a,slot),true);
    const profile=[];
    for(let i=0;i<48;i++){
      const commands=[E.empty(),E.empty()];
      if(key==='break')commands[p.slot].guard=true;
      E.step(s,commands);
      const old=JSON.stringify(s);
      C.versusStep(s,E);C.versusStep(s,E);
      const pose={hit:p.hit>0};
      C.versus(s,p,pose);
      if(!p.hit)assert.ok(!pose.impact);
      else{
        const w=pose.impact;
        assert.equal(w.key,key,key+' / '+d);
        assert.equal(w.age,profile.length);
        assert.equal(w.side,-1);
        assert.equal(w.span,w.age+p.hit);
        const load=D.score('test',pose);
        assert.deepEqual(load,C.score(D.actor('test'),w));
        assert.deepEqual(load,D.score('test',pose));
        assert.ok(!w.age?!load:load&&load.drop>=0);
        profile.push(JSON.stringify(load));
        const quiet={hit:true};
        C.versus(s,p,quiet,true);
        assert.ok(!quiet.impact);
      }
      assert.equal(JSON.stringify(s),old);
    }
    assert.ok(new Set(profile).size>=9,key+' / '+d+' / '+profile.length);
    curves.add(profile[3]);
  }
  assert.equal(curves.size,trials.length);
});

test('Frozen Core frames and multiple draws do not repeat or advance an impulse',()=>{
  const {CQC_CHOC:C}=lab();
  const f={slot:0,id:'acteur',animKey:'hurt',animFrame:0,x:430,y:0,health:8000,stunKind:'hit',vx:-4,facing:1,hitstun:20};
  const s={phase:'fight',frame:100,round:1,fighters:[f],events:[{type:'hit',target:0,damage:980,counter:true}]};
  const view=(extra={})=>{
    const pose={hit:true,...extra};C.core(s,f,pose);return pose.impact;
  };
  C.coreStep(s);
  const a=view();
  assert.equal(a.key,'power');assert.equal(a.age,0);
  for(let i=0;i<15;i++){
    s.frame++;s.events=[];C.coreStep(s,false);
    assert.deepEqual(view(),a);
    assert.deepEqual(view(),a);
  }
  s.frame++;f.hitstun--;C.coreStep(s);
  assert.equal(view().age,1);
  const copy={hit:true};
  C.core(s,{...f,health:1},copy);
  assert.deepEqual(copy.impact,view());
  for(const other of [{id:'autre'},{slot:1},{animKey:'idle'},{hitstun:1},{animFrame:3}]){
    const stale={hit:true};
    C.core(s,{...f,...other},stale);
    assert.equal(stale.impact,undefined);
  }
  assert.equal(view({ko:true}),undefined);
  assert.equal(view({getup:true}),undefined);
  assert.equal(view({reducedMotion:true}),undefined);
  f.facing=-1;
  assert.equal(view().side,1);
  s.frame++;f.hitstun=10;f.stunKind='low';
  s.events=[{type:'hit',target:0,damage:300}];C.coreStep(s);
  assert.equal(view().key,'low');
  assert.equal(view().age,0);
  s.frame++;s.events=[];f.stunKind='recovery';C.coreStep(s);
  assert.equal(view(),undefined);
});
test('Controlled releases are bounded on long breaks and short hits across the roster',()=>{
  const {CQC_CHOC:C,CQC_CADENCE:D,CQC_GESTES:G}=lab();
  assert.equal(Object.keys(G).length,382);
  const patterns=new Set();
  for(const uid in G){
    const actor=D.actor(uid);
    for(const [,,key] of trials){
      const span=key==='break'?62:key==='throw'?32:18;
      let last=null,held=0;
      const loads=[];
      for(let age=0;age<span;age++){
        const w={age,span,key,force:1.04,side:-1};
        const v=C.score(actor,w,'human');
        if(!age){assert.equal(v,null);continue;}
        for(const [k,max] of [['arm',12],['nod',5],['tilt',7],['drop',4.5]])assert.ok(Math.abs(v[k])<=max);
        assert.ok(v.drop>=0);
        const value=JSON.stringify(v);
        held=value===last?held+1:1;
        assert.ok(held<=3,uid+' / '+key);
        loads.push(value);last=value;
      }
      if(key==='high')patterns.add(loads.join('/'));
    }
  }
  assert.ok(patterns.size>=50);
});
test('The render hooks follow the owners in both games',()=>{
  for(const [name,step,render] of [['unified-versus-v055','versusStep','versus'],['core-v032','coreStep','core']]){
    const html=file('modules/'+name+'.html');
    assert.equal(html.split('../src/cqc-choc.js').length,2);
    assert.equal(html.split('CQC_CHOC?.'+step+'(').length,2);
    const draw=render==='core'?file('src/cqc-pass16-core-sprites.js'):html;
    assert.ok(draw.includes('CQC_CHOC?.'+render+'('));
  }
});
