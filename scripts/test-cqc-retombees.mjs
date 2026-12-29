import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function load(visuels=true){
  const host=vm.createContext({});
  const files=['original-fighters-reprise','pass8-combat-engine'];
  if(visuels)files.push('impacts','degats-decor','optique-lumieres','optique-particules','optique-meteo');
  for(const name of files){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),host);
  }
  const engine=host.CQCCombat048Pass8,kit=host.CQC_ORIGINAL_FIGHTERS;
  const state=engine.create(kit.clone()[0],kit.clone()[0],{training:true});
  state.stage={id:'tanker_deck',wet:true};
  state.a.x=570;state.b.x=635;
  return {state,engine,impacts:host.CQC_IMPACTS,decor:host.CQC_DEGATS_DECOR,
    lights:host.CQC_OPTIQUE_LUMIERES,spray:host.CQC_OPTIQUE_PARTICULES,weather:host.CQC_OPTIQUE_METEO};
}
const camera=(zoom=1,pan=0)=>({toX:x=>640+(x-640-pan)*zoom,toY:y=>568+(y-568)*zoom,zoom});
function geometry(api,view=camera()){
  const paths=[];
  const push=(x,y)=>paths.at(-1).push([x,y]);
  const c={globalAlpha:1,canvas:{width:1280,height:720},save(){},restore(){},beginPath(){paths.push([]);},
    moveTo:push,lineTo:push,closePath(){},fill(){}};
  assert.equal(api.spray.draw(c,api.state,view),paths.length);
  return paths;
}
function waves(api,view=camera()){
  const c=new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  return api.weather.puddles(c,{wet:true},{state:api.state,view},{weather:true,spray:true}).rings.filter(r=>r.kind==='impacts');
}
function round(api,side,tag,tip,height,speed=40){
  const {state:s,engine:E}=api,a=side?s.b:s.a,d=side?s.a:s.b,sign=side?-1:1;
  d.x=tip+sign*E.box(d).w/2;a.x=tip-sign*220;
  const def={...a.f.combat.moves.specialForward,tag};
  const q={x:tip-sign*(speed-3),y:height,vx:sign*speed,vy:0,def,owner:a.slot,
    face:sign,damageScale:1,hitTargets:{},life:80,age:1,delay:0,reflections:0};
  s.projectiles.push(q);
  E.step(s);api.decor?.record(s);
  assert.equal(s.projectiles.length,0);
  return s.fx.at(-1);
}

test('A direct rocket lights the contact once, leaves a plume and propagates pressure on both sides',()=>{
  for(const side of [0,1]){
    const a=load(),b=load(false),s=a.state,view=camera(.85,32);
    const f=round(a,side,'rocket',853,510);
    round(b,side,'rocket',853,510);
    assert.equal(JSON.stringify(s),JSON.stringify(b.state));
    const mark=a.impacts.point(f),[light]=a.lights.collect(s,view);
    assert.equal(f.kind,'hit');assert.equal(mark.kind,'blast');
    assert.equal(mark.x,853);assert.notEqual(f.x,mark.x);
    assert.deepEqual([light.x,light.y,light.radius],[view.toX(853),view.toY(510),175*.85]);
    assert.equal(waves(a,view).length,0);
    assert.equal(geometry(a,view).length,24);
    for(const mode of ['noFlash','reducedMotion'])assert.equal(a.lights.collect(s,{...view,[mode]:true}).length,0);
    a.decor.record(s);
    const d=a.decor.status(s);
    assert.deepEqual([d.clouds,d.broken,d.pending],[1,1,1]);
    for(let i=1;i<=26;i++){
      a.engine.step(s);a.decor.record(s);
      if(i<3)assert.equal(waves(a,view).length,0);
      if(i===3){
        assert.equal(a.decor.landings(s)[0].time,s.frame);
        assert.equal(waves(a,view)[0].x,light.x);
      }
    }
    assert.ok(f.t>0);assert.equal(a.lights.collect(s,view).length,0);
    assert.equal(a.decor.status(s).clouds,1);
  }
});

test('The last round segment can cross a fitting, stops before the torso and cannot hit the same fitting twice',()=>{
  const front=load();
  round(front,0,'ballistic',310,430,160);
  assert.equal(front.decor.status(front.state).props[0].hp,1);
  const behind=load();
  round(behind,0,'ballistic',190,430);
  assert.equal(behind.decor.status(behind.state).props[0].hp,2);
  const inside=load(),{engine:E,state:s,decor:D}=inside;
  s.a.x=75;s.b.x=288;
  s.projectiles.push({x:193,y:418,vx:20,vy:0,def:s.a.f.combat.moves.specialForward,
    owner:s.a.slot,damageScale:1,hitTargets:{},life:80,age:1,delay:0});
  E.step(s);D.record(s);assert.equal(D.status(s).props[0].hp,1);
  for(let i=0;i<4;i++){E.step(s);D.record(s);}
  assert.ok(s.fx.some(f=>f.kind==='hit'));
  assert.equal(D.status(s).props[0].hp,1);
});

test('Cold pulses, trap accessories and grenades in transit cannot ignite an entire cargo deck',()=>{
  for(const tag of ['smoke','tranq','emp','cold','electric','psychic','puppet','wire','barricade','snare','decoy','drone']){
    const {decor,state:s}=load(),f={kind:'blast',x:873,y:510,max:26,t:26,tag};
    s.fx=[f];
    decor.record(s);const d=decor.status(s);
    assert.deepEqual([d.marks,d.clouds,d.broken,d.pending],[0,0,0,0],tag);
  }
  const {decor,state:s}=load();
  s.projectiles.push({x:890,y:510,vx:60,vy:0,age:19,life:41,def:{tag:'explosive',fuse:24}});
  decor.record(s);assert.equal(decor.status(s).broken,0);
  s.fx=[{kind:'blast',x:890,y:510,max:26,t:26,tag:'explosive'}];
  decor.record(s);assert.equal(decor.status(s).broken,1);
});

test('Throws skid under the displaced feet, air hits use the real landing step and ordinary jumps stay quiet',()=>{
  for(const kind of ['throw','drop','jump','tech'])for(const side of [0,1]){
    const a=load(),b=load(false),s=a.state,target=side?s.a:s.b,view=camera(.71,27);
    const slot=kind==='drop'?'heavy':'throw';
    if(kind==='drop')for(const v of [s,b.state]){
      Object.assign((side?v.b:v.a).f.combat.moves.heavy,{tag:'blade',launch:-9});
    }
    let takeoff=0,landed=0;
    for(let i=0;i<80;i++){
      const input=kind==='jump'?{jump:i===0}:{slot:i===0?slot:null};
      const defence=kind==='tech'?{tech:true}:{};
      const pair=side?[defence,input]:[input,defence];
      a.engine.step(s,pair);b.engine.step(b.state,pair);
      a.decor.record(s);a.decor.record(s);
      if(!target.onGround)takeoff++;
      const list=a.decor.landings(s);
      if(!list){assert.ok(!takeoff||!target.onGround||landed);continue;}
      assert.equal(list.length,1);
      const e=list[0];assert.ok(['throw','drop'].includes(kind));
      if(!landed){
        const f=s.fx.at(-1),point=a.impacts.point(f);
        assert.equal(e.kind,kind==='drop'?'drop':'skid');
        assert.equal(target.onGround,true);
        assert.equal(e.x,target.x);assert.equal(e.time,s.frame);
        assert.equal(e.face,side?-1:1);
        assert.equal(kind==='drop',takeoff>0);
        if(kind==='throw')assert.notEqual(e.x,point.x);
        assert.equal(waves(a,view)[0].x,view.toX(e.x));
        assert.equal(waves(a,{...view,reducedMotion:true}).length,0);
        assert.deepEqual(geometry(a,{...view,reducedMotion:true}),[]);
        landed=s.frame;
      }
      assert.equal(e.time,landed);
    }
    assert.equal(!!landed,kind==='throw'||kind==='drop');
    assert.equal(a.decor.landings(s),undefined);
    assert.equal(JSON.stringify(s),JSON.stringify(b.state));
  }
});

test('All four vertices stay above the floor through bounces, camera changes, cold starts and replay seeks',()=>{
  const a=load(),s=a.state,blast={kind:'blast',x:640,y:558,tag:'explosive',max:26,t:26};
  s.fx=[blast];s.frame=70;a.decor.record(s);
  for(const zoom of [.18,.75,1,1.08]){
    const view=camera(zoom);
    for(let age=0;age<24;age++){
      s.frame=70+age;blast.t=26-age;a.decor.record(s);
      const paths=geometry(a,view),points=paths.flat();
      assert.ok(paths.length&&paths.length<=128);
      assert.ok(points.every(([x,y])=>Number.isFinite(x+y)&&y<=568));
      assert.deepEqual(geometry(a,view),paths);
      const quiet=geometry(a,{...view,noFlash:true});
      assert.ok(quiet.length<paths.length);
      assert.deepEqual(geometry(a,{...view,reducedMotion:true}),[]);
      const shifted=geometry(a,camera(zoom,10));
      assert.ok(shifted.flat().every(([x,y],i)=>Math.abs(x-points[i][0]+10*zoom)<.001&&y===points[i][1]));
    }
    s.frame=1;s.fx=[];a.decor.record(s);assert.equal(a.decor.landings(s),undefined);
    s.frame=70;blast.t=26;s.fx=[blast];a.decor.record(s);
  }
  s.fx=Array(20).fill(blast);
  assert.equal(geometry(a).length,128);
});

test('Direct explosive strikes share the pressure front. A timed body hit does not duplicate its fuse',()=>{
  for(const fuse of [false,true]){
    const a=load(),s=a.state;
    const def={...s.a.f.combat.moves.heavy,tag:'explosive',fuse};
    a.engine.damage(s,s.a,s.b,def);
    if(fuse)s.fx.push({x:616,y:550,kind:'blast',tag:'explosive',max:26,t:26});
    a.decor.record(s);
    const point=a.impacts.point(s.fx[0]);
    assert.equal(point.kind,fuse?'heavy':'blast');
    assert.equal(a.decor.status(s).clouds,1);
    const lights=a.lights.collect(s,camera());
    assert.equal(lights.length,1);
    assert.deepEqual([lights[0].x,lights[0].y],fuse?[616,550]:[point.x,point.y]);
  }
});

test('Versus impact crops recover cut rows without moving the source anchor or changing other callers',async()=>{
  const host=vm.createContext({setTimeout,clearTimeout});
  for(const name of ['pass18-vfx-catalog','pass18-vfx-bridge','projectile-flight']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),host);
  }
  const effects=host.CQC_PASS18_VFX_CATALOG.effects,flight=host.CQC_PROJECTILE_FLIGHT;
  const ids=['explosion','ground-bullet-impact','electrical-contact','rail-impact','steel-slash','dust-plume','nitrogen-cloud','stealth-distortion'];
  let changes=0;
  for(const id of ids){
    const sheet=effects[id];
    for(const [i,cell] of sheet.frames.entries()){
      assert.equal(flight.cell(sheet,i),cell);
      const corrected=flight.cell(sheet,i,true);
      if(corrected===cell)continue;
      changes++;
      const [x,y,w,h]=corrected.rect;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=sheet.width&&y+h<=sheet.height);
      for(const axis of [0,1]){
        const source=f=>f.rect[axis]+f.pivot[axis]*f.rect[axis+2];
        assert.ok(Math.abs(source(cell)-source(corrected))<1e-8);
      }
    }
  }
  assert.equal(changes,18);
  class Sheet{
    set src(url){
      const entry=Object.values(effects).find(e=>e.file===url);
      this.naturalWidth=entry.width;this.naturalHeight=entry.height;
      this.onload();
    }
  }
  const renderer=host.CQC_PASS18_VFX.createRenderer({Image:Sheet});
  assert.ok(await renderer.whenReady([],{engine:'core',boss:true}));
  const c={globalAlpha:1,save(){},restore(){},translate(){},drawImage(){}};
  const f={kind:'blast',tag:'explosive',x:615,y:540,t:18,max:26};
  const firstRow=()=>renderer.diagnostics().lastSelection.rect[1];
  renderer.drawFX(c,f,f.x,f.y);assert.equal(firstRow(),462);
  renderer.drawCoreFX(c,{...f,type:'explosion'},f.x,f.y);assert.equal(firstRow(),512);
  host.VeilbreakSpace={};
  renderer.drawFX(c,f,f.x,f.y);assert.equal(firstRow(),512);
});
