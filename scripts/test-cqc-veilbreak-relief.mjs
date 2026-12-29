import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const data=JSON.parse(read('data/veilbreak-content.json'));
const actors=[...data.fighters,...data.enemies,...data.bosses];
const byId=id=>actors.find(f=>f.id==='vb_'+id);
const host=createContext({});
for(const file of ['src/cqc-p74-tag-team.js','originals/veilbreak/battle-space.js','src/cqc-impacts.js',
  'src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-fx.js','originals/veilbreak/flight-effects.js']){
  runInContext(read(file),host,{filename:file});
}
const flight=host.VeilbreakFlight,E=host.CQCCombat048Pass8,mute=[{reducedMotion:true},{noFlash:true}];
const camera=s=>host.VeilbreakSpace.view(s);
function duel(f,side,target=byId('breakwater')){
  const s=E.create(side?target:f,side?f:target,{training:true,freeMeter:true,freeResource:true});
  return {s,p:side?s.b:s.a,d:side?s.a:s.b,
    step(a={},b={}){E.step(s,side?[b,a]:[a,b]);}};
}
function render(draw){
  const ops=[],stack=[];
  const c={globalAlpha:.85,save(){stack.push(this.globalAlpha);},restore(){
    assert.ok(stack.length);this.globalAlpha=stack.pop();
  }};
  for(const name of ['arc','ellipse','moveTo','lineTo','fill','stroke','translate','rotate','scale',
    'beginPath','closePath','quadraticCurveTo']){
    c[name]=(...args)=>{
      assert.ok(args.every(Number.isFinite),name);
      assert.ok(c.globalAlpha>=0&&c.globalAlpha<=1);
      ops.push([name,...args]);
    };
  }
  draw(c);
  assert.equal(stack.length,0);assert.equal(c.globalAlpha,.85);
  return ops;
}
const drawActor=(s,p,v=camera(s))=>render(c=>flight.actor(c,s,p,E.box(p),v));
const drawTrail=(q,v)=>render(c=>flight.trail(c,q,v));
const muted=fn=>{for(const v of mute)assert.deepEqual(fn(v),[]);};
const first=(ops,op)=>ops.find(row=>row[0]===op);

test('live preparations match the 47 locks and all 93 releases on either side',()=>{
  for(const side of [0,1]){
    let commands=0,shots=0,locks=0;
    const loads=new Map();
    for(const f of actors)for(const m of Object.values(f.combat.moves)){
      if(m.kind!=='projectile')continue;
      commands++;
      const {s,p,step}=duel(f,side),n=m.count||1;
      const lock=m.startup>=24||m.tag==='precision';
      const start=m.startup-Math.min(10,Math.round(m.startup/4));
      for(let t=1;t<=m.startup+(m.interval||0)*(n-1);t++){
        step(t===1?{slot:m.slot}:{});
        const draw=drawActor(s,p);
        if(lock&&t>=start&&t<m.startup){
          if(t===start)locks++;
          const tip=host.CQC_PASS19_VERSUS_SPATIAL.projectilePoint(p,p.attack.def,E.box(p));
          assert.deepEqual(draw[0],['translate',tip.x,tip.y]);
          assert.equal(Math.sign(draw[1][1]),side?-1:1);
          muted(v=>drawActor(s,p,v));
        }else assert.deepEqual(draw,[],m.id);
        for(const q of s.projectiles){
          if(q.age===0||q.delay>0){assert.deepEqual(drawTrail(q,camera(s)),[]);continue;}
          if(q.age!==1)continue;
          shots++;
          const copy=JSON.stringify(q),draw=drawTrail(q,camera(s));
          assert.deepEqual(draw[0],['translate',q.x,q.y],m.id);
          assert.equal(JSON.stringify(q),copy);
          loads.set(m.asset_id,q.def);
        }
      }
    }
    assert.deepEqual([commands,shots,locks,loads.size],[53,93,47,17]);
    // Compare geometry at equal time and velocity, excluding the existing PNGs.
    const distinct=new Set();
    for(const def of loads.values()){
      const q={def,x:20,y:14,age:6,vx:side?-16:16,vy:0};
      distinct.add(JSON.stringify(drawTrail(q,{zoom:1})));
      for(const zoom of [1,.62,.22])for(const option of mute){
        const ops=drawTrail(q,{zoom,...option});
        if(!def.fuse){assert.deepEqual(ops,[]);continue;}
        assert.equal(ops.filter(op=>op[0]==='arc').length,2);
        assert.equal(first(ops,'fill'),undefined);
        const z=1/Math.max(.5,zoom);
        assert.deepEqual(first(ops,'scale'),['scale',z,z]);
        assert.equal(first(ops,'arc')[3],24);
        assert.equal(first(ops,'rotate'),undefined);
      }
    }
    assert.equal(distinct.size,17);
  }
});

test('the 11 chassis use their live drive timing and interrupted locks leave no shot or tail',()=>{
  const machines=data.bosses.filter(f=>f.visual.kind==='machine');
  assert.equal(machines.length,11);
  for(const f of machines)for(const side of [0,1])for(const phase of [0,1,2]){
    const {s,p,step}=duel(f,side);
    p.f=structuredClone(p.f);
    const m=p.f.combat.moves.specialForward;
    for(let i=0;i<=phase;i++)Object.assign(m,f.phases[i].combatOverrides.specialForward);
    const start=m.startup-Math.max(9,Math.round(m.startup*.32));
    for(let t=1;t<=m.startup;t++){
      step(t===1?{slot:m.slot}:{});
      const ops=drawActor(s,p);
      assert.equal(ops.length>0,t>=start&&t<m.startup,m.id);
      if(ops.length)assert.equal(Math.sign(first(ops,'scale')[1]),side?-1:1);
    }
  }
  for(const side of [0,1]){
    const {s,p,step}=duel(byId('enemy_precision_collector'),side);
    s.a.x=470;s.b.x=549;
    let visible=false,cut=false;
    for(let t=1;t<=46;t++){
      step(t===1?{slot:'special'}:{},t===17?{slot:'light'}:{});
      if(!p.attack&&visible)cut=true;
      const ops=drawActor(s,p);
      if(t===22)visible=ops.length>0;
      if(cut)assert.deepEqual(ops,[]);
    }
    assert.ok(visible&&cut&&!s.metrics.projectile);
  }
});

test('the controller shows four phase gestures across all twenty bosses, never on reset or KO',()=>{
  const client=read('originals/veilbreak/battle.js');
  const hooks=client.slice(client.indexOf('function updateBosses(){'),client.indexOf('function finish(){'));
  const calls=[];
  Object.assign(host,{actorsByUid:new Map(actors.map(f=>[f.uid,f])),bossState:new WeakMap(),
    sound:{phaseCue(s,p,i){if(p.life>0)calls.push([s.frame,i]);}},
    allMembers:s=>[s.a,s.b],phaseCue:()=>({}),clone:structuredClone});
  const update=runInContext(hooks+'; updateBosses',host);
  const gestures=new Set();
  for(const f of data.bosses)for(const side of [0,1]){
    const {s,p,step}=duel(f,side);
    const machine=f.visual.kind==='machine'||f.visual.outfit==='cyborg';
    host.state=s;
    for(const [life,index] of [[10000,0],[6701,0],[6700,1],[3400,2],[10000,0],[0,2]]){
      step();p.life=life;
      update();update();
      assert.equal(host.bossState.get(p).index,index);
      if(!index||!life){assert.deepEqual(drawActor(s,p),[]);continue;}
      const duration=machine?(index===1?19:24):(index===1?16:19);
      const serial=JSON.stringify(s),ops=drawActor(s,p);
      assert.equal(Math.sign(first(ops,'scale')[1]),side?-1:1);
      gestures.add(JSON.stringify(ops.filter(op=>!['translate','scale'].includes(op[0]))));
      muted(v=>drawActor(s,p,v));
      assert.deepEqual(drawActor(s,p),ops);
      assert.equal(JSON.stringify(s),serial);
      s.frame+=duration-1;
      assert.ok(drawActor(s,p).length);
      s.frame++;
      assert.deepEqual(drawActor(s,p),[]);
    }
  }
  assert.deepEqual([calls.length,gestures.size],[80,4]);
});

test('all thirteen unfused loads stay on the swept edge after recoil, including both orientations',()=>{
  const keys=new Set(),marks=new Set();
  for(const f of actors)for(const m of Object.values(f.combat.moves)){
    if(m.kind!=='projectile'||m.fuse||keys.has(m.asset_id))continue;
    keys.add(m.asset_id);
    for(const side of [0,1]){
      const {s,p,d,step}=duel(f,side,byId('latch'));
      d.x=p.x+p.face*(E.box(p).w/2+205);
      let fx;
      for(let t=1;t<=m.startup+46&&!fx;t++){
        step(t===1?{slot:m.slot}:{});
        host.VeilbreakFX.recordContacts(s,[s.a,s.b]);
        fx=s.fx.find(e=>e.t===e.max&&e.kind==='hit'&&host.CQC_IMPACTS.point(e)?.projectile);
      }
      assert.ok(fx,m.id);
      const hit=host.CQC_IMPACTS.point(fx),b=E.box(d);
      assert.equal(hit.face,side?-1:1);
      assert.equal(hit.x,b.x+(side?b.w:0));
      assert.ok(hit.y>=b.y&&hit.y<=b.y+b.h);
      const draw=(v=camera(s))=>render(c=>flight.impacts(c,{...s,fx:[fx]},v));
      const ops=draw();
      assert.deepEqual(ops[0],['translate',hit.x,hit.y]);
      assert.equal(Math.sign(ops[1][1]),-hit.face);
      marks.add(JSON.stringify(ops.slice(2)));
      d.x+=80;d.face*=-1;
      assert.deepEqual(draw(),ops);
      muted(draw);
      fx.t-=8;
      assert.deepEqual(draw(),[]);
    }
  }
  assert.deepEqual([keys.size,marks.size],[13,6]);
});

test('the returning head leaves a fixed loop at the turn and a cut splits at the intercepted round',()=>{
  for(const side of [0,1]){
    const {s,step}=duel(byId('boss_deadweight_oren'),side,byId('latch'));
    const marks=[];
    for(let t=1;t<=70;t++){
      step(t===1?{slot:'special'}:{});
      const q=s.projectiles.find(q=>q.returned);
      if(!q)continue;
      const ops=drawTrail(q,camera(s)),arc=first(ops,'arc');
      if(!arc)continue;
      marks.push(q.x+first(ops,'scale')[1]*arc[1]);
    }
    assert.equal(marks.length,10);
    assert.ok(marks.every(x=>Math.abs(x-marks[0])<1e-6));
    const game=duel(byId('switchback'),side);
    game.s.a.x=230;game.s.b.x=730;
    let cuts=0;
    for(let t=1;t<=80;t++){
      game.step(t===1?{slot:'special'}:{},t===26?{slot:'light'}:{});
      if(!game.s.events.some(e=>e.frame===t&&e.type==='projectileDestroyed'))continue;
      const f=game.s.fx.find(e=>e.t===e.max&&e.kind==='ring');
      const draw=(v,fx=[f])=>render(c=>flight.impacts(c,{...game.s,fx},v));
      const ops=draw();
      assert.deepEqual(ops[0],['translate',f.x,f.y]);
      assert.deepEqual(draw({},[{...f,text:'PARADE'}]),[]);
      assert.equal(draw({},Array(19).fill(f)).length,ops.length*6);
      muted(draw);
      cuts++;
    }
    assert.equal(cuts,1);
  }
});

test('a dart on a steel hull uses plate fragments, never the soft-target mist',()=>{
  for(const side of [0,1]){
    const {s,d,step}=duel(byId('stillwell'),side,byId('boss_umbra_r1'));
    let f;
    for(let t=1;t<=72&&!f;t++){
      step(t===1?{slot:'special'}:{});
      f=s.fx.find(x=>x.t===x.max&&x.kind==='hit'&&x.tag==='tranq');
    }
    assert.ok(f);
    const hit=host.CQC_IMPACTS.point(f),v=camera(s),span=1/Math.max(.5,v.zoom);
    assert.ok(hit.projectile&&hit.metal);
    const draw=(mode=v)=>render(c=>flight.impacts(c,{...s,fx:[f]},mode));
    const ops=draw();
    assert.deepEqual(ops,render(c=>flight.paint(c,'vb_vfx_metal_impact',0,hit.x,hit.y,v,-hit.face,span)));
    d.x+=53;
    assert.deepEqual(draw(),ops);
    muted(draw);
  }
});

test('only a present boss may signal, and replacing its live profile clears the old signal',()=>{
  const {s,p}=duel(byId('boss_drydock_goliath'),1);
  const reserve={...p};
  for(const [scene,actor,index] of [[s,reserve,1],[s,p,0],[{...s,paused:true},p,1],[{...s,finished:true},p,1]]){
    flight.phaseCue(scene,actor,index);
    assert.deepEqual(drawActor(s,actor),[]);
  }
  flight.phaseCue(s,p,1);
  const locked=drawActor(s,p);
  assert.ok(locked.length);
  flight.phaseCue(s,p,1);
  assert.deepEqual(drawActor(s,p),locked);
  p.f=structuredClone(p.f);
  assert.deepEqual(drawActor(s,p),[]);
  s.frame++;flight.phaseCue(s,p,2);
  assert.ok(drawActor(s,p).length);
  s.round++;
  assert.deepEqual(drawActor(s,p),[]);
});
