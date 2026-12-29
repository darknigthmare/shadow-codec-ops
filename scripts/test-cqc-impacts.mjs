import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function load(draw=true){
  const host=vm.createContext({});
  const files=['cqc-original-fighters-reprise','cqc-pass8-combat-engine',
    'cqc-optique-lumieres','cqc-optique-particules'];
  if(draw)files.push('cqc-impacts');
  for(const name of files){
    const src=readFileSync(new URL('../public/cqc/src/'+name+'.js',import.meta.url),'utf8');
    vm.runInContext(src,host,{filename:name});
  }
  const engine=host.CQCCombat048Pass8,kit=host.CQC_ORIGINAL_FIGHTERS;
  const s=engine.create(kit.clone()[0],kit.clone()[0],{training:true});
  s.a.x=570;s.b.x=662;
  return {host,s,engine,fx:host.CQC_IMPACTS,lights:host.CQC_OPTIQUE_LUMIERES,spray:host.CQC_OPTIQUE_PARTICULES};
}
function execute({engine,s},slot,defend={},side=0){
  const m=(side?s.b:s.a).f.combat.moves[slot];
  const frames=m.startup+(m.kind==='projectile'?60:0);
  for(let i=0;i<frames;i++){
    const attack={...engine.empty(),slot:i===0?slot:null},defence={...engine.empty(),...defend};
    engine.step(s,side?[defence,attack]:[attack,defence]);
    if(s.fx.length)return s.fx.at(-1);
  }
  assert.fail('No contact for '+slot);
}

test('Both hands, shins and guards meet the active volume without modifying replay state',()=>{
  for(const slot of ['light','low','heavy'])for(const side of [0,1])for(const guard of [true,false]){
    const a=load(),b=load(false),input={guard,down:slot==='low'};
    const f=execute(a,slot,input,side);
    execute(b,slot,input,side);
    assert.equal(JSON.stringify(a.s),JSON.stringify(b.s));
    const mark=a.fx.point(f),source=side?a.s.b:a.s.a,target=side?a.s.a:a.s.b;
    assert.equal(mark.face,side?-1:1);
    assert.equal(mark.kind,guard?'guard':slot==='heavy'?'heavy':'strike');
    for(const box of [a.engine.box(target),a.engine.hitbox(source)]){
      assert.ok(mark.x>=box.x&&mark.x<=box.x+box.w);
      assert.ok(mark.y>=box.y&&mark.y<=box.y+box.h);
    }
    assert.equal(mark.y>500,slot==='low');
    const before={...mark};
    for(let i=0;i<7;i++)a.engine.step(a.s);
    assert.deepEqual({...a.fx.point(f)},before);
  }
});

test('A reflected or stopped round retains its entry side and height, including shared lighting',()=>{
  for(const outcome of ['shot','guard','reflect','barrier','armour','reactive'])for(const side of [0,1]){
    const {s,engine,fx,lights}=load(),a=side?s.b:s.a,d=side?s.a:s.b;
    const m=a.f.combat.moves.specialForward,b=engine.box(d),front=side?b.x+b.w:b.x;
    const q={x:front+a.face*4,y:415,vx:a.face*20,vy:5,reflections:0,owner:a.slot,damageScale:1,hitTargets:{}};
    if(outcome==='reflect')d.attack={def:{kind:'parry',startup:2,active:5,parryMode:'projectile'},t:3};
    if(['barrier','armour','reactive'].includes(outcome))d.buffs[outcome==='armour'?'armor':outcome]={t:30,hits:1};
    d.block=outcome==='guard';
    engine.damage(s,a,d,m,{projectile:q});
    const f=s.fx.at(-1),mark=fx.point(f);
    assert.equal(mark.kind,outcome);
    assert.equal(mark.x,front);assert.equal(mark.y,414);
    assert.equal(mark.face,a.face);
    if(outcome==='reflect'){
      assert.equal(q.owner,d.slot);assert.equal(q.vx,d.face*20);
      assert.notEqual(mark.x,q.x);
    }
    if(outcome==='shot'){
      const view={toX:x=>x*.7-5,toY:y=>y*.7+40,zoom:.7};
      const [spark]=lights.collect(s,view);
      assert.equal(spark.x,view.toX(mark.x));assert.equal(spark.y,view.toY(mark.y));
    }
  }
});

test('Guard break, counter, throw release and an ordinary throw are separate signals',()=>{
  for(const outcome of ['break','escape','parry','throw']){
    const ctx=load(),{s,fx}=ctx;
    const grab=outcome==='escape'||outcome==='throw';
    if(outcome==='break')s.b.guard=1;
    if(outcome==='parry')s.b.attack={def:{kind:'parry',parryMode:'melee',startup:1,active:25,recovery:15,damage:250},t:2};
    const f=execute(ctx,grab?'throw':'light',{tech:outcome==='escape',guard:outcome==='break'});
    assert.equal(fx.point(f).kind,outcome);
    if(outcome==='parry')assert.equal(fx.point(s.fx[0]).kind,'counter');
    if(outcome==='throw')assert.ok(fx.point(f).x<f.x-48);
  }
});

test('Guns retain the collision height in both directions after removal from the live list',()=>{
  for(const side of [0,1]){
    const ctx=load();
    ctx.s.a.x=390;ctx.s.b.x=890;
    const hit=execute(ctx,'specialForward',{},side),point=ctx.fx.point(hit);
    assert.equal(ctx.s.projectiles.length,0);
    assert.equal(point.kind,'shot');assert.equal(point.face,side?-1:1);
    assert.equal(point.y,568-138);
    assert.notEqual(point.y,hit.y);
    assert.equal(ctx.fx.point({kind:'text'}),undefined);
  }
});

test('Impact drawings obey the simulation clock, reduced motion and the native fallback policy',async()=>{
  const {host,s,fx}=load();
  host.setTimeout=setTimeout;host.clearTimeout=clearTimeout;
  for(const name of ['cqc-pass18-vfx-catalog','cqc-pass18-vfx-bridge']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/'+name+'.js',import.meta.url),'utf8'),host);
  }
  class Sheet{
    set src(url){
      const entry=Object.values(host.CQC_PASS18_VFX_CATALOG.effects).find(e=>e.file===url);
      this.naturalWidth=entry.width;this.naturalHeight=entry.height;
      this.onload();
    }
  }
  const renderer=host.CQC_PASS18_VFX.createRenderer({Image:Sheet});
  assert.ok(await renderer.whenReady([],{engine:'core',boss:true}));
  const stack=[],calls=[];
  const c={globalAlpha:.9,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();}};
  for(const name of ['drawImage','translate','scale','rotate','beginPath','moveTo','lineTo',
    'quadraticCurveTo','fill','stroke','closePath','clip','rect','fillRect']){
    c[name]=(...args)=>calls.push([name,...args]);
  }
  c.createRadialGradient=()=>{calls.push(['glow']);return {addColorStop(){}};};
  const frame=(f,age,opts={noFlash:false})=>{
    calls.length=0;f.t=f.max-age;
    assert.ok(renderer.drawFX(c,f,300,280,1,opts));
    assert.equal(stack.length,0);assert.equal(c.globalAlpha,.9);
    return calls.map(([op,...args])=>[op,...args]);
  };
  const f={kind:'guard',max:40,t:40,x:245,y:470};
  fx.capture(s.b,s.a,{tag:'strike',level:'low'},null,{x:220,y:445,w:90,h:110})(f,'break');
  const duration=fx.point(f).duration;
  const full=frame(f,0);
  assert.ok(full.some(([op])=>op==='glow')&&full.some(([op])=>op==='clip'));
  assert.ok(full.some(([op,x])=>op==='scale'&&x===-1));
  assert.deepEqual(frame(f,0),full);
  assert.ok(!frame(f,0,{noFlash:true}).some(([op])=>op==='glow'));
  const opts={reducedMotion:true};
  assert.deepEqual(frame(f,1,opts),frame(f,8,opts));
  for(let i=0;i<duration;i++)frame(f,i);
  assert.equal(renderer.diagnostics().selectedFrames['guard-impact'].join(','),'0,1,2,3');
  assert.deepEqual(frame(f,duration),[]);
  // A local trap creates one burst on the target and one dust cel at its foot.
  const trap={kind:'blast',tag:'snare',max:26,t:26,x:300,y:522};
  const dust=frame(trap,0);
  assert.equal(renderer.diagnostics().lastSelection.effect,'dust-plume');
  assert.ok(dust.some(([op])=>op==='drawImage')&&!dust.some(([op])=>op==='fill'));
});

test('Core classifies material, orientation and guards without changing combat events',()=>{
  const {fx}=load();
  for(const [type,move,kind,side] of [
    ['hit',{projectile:{kind:'bullet'}},'shot',1],
    ['hit',{projectile:{kind:'coldField'}},'cold',1],
    ['hit',{blade:true},'blade',1],
    ['hit',null,'heavy',1],
    ['deflect',null,'reflect',-1],
    ['block',null,'barrier',-1],
    ['justguard',null,'parry',-1],
    ['guardbreak',null,'break',-1]
  ]){
    const e=Object.freeze({type,x:460,y:112,damage:980,barrier:type==='block'});
    fx.core(e,{facing:-1},move);
    const mark=fx.point(e);
    assert.deepEqual([mark.kind,mark.face,mark.x,mark.y],[kind,-side,460,-112]);
  }
});
