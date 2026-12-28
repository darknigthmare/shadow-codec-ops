import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/cqc/src/cqc-optique-meteo.js',import.meta.url),'utf8');

function fixture(){
  const marks=[];
  const ctx={
    canvas:{width:1280,height:720},
    save(){},restore(){},clearRect(){},
    fillRect(...p){marks.push(p);},drawImage(_, ...p){marks.push(p);},
    createLinearGradient(){return {addColorStop(){}};}
  };
  const root={document:{createElement:()=>({getContext:()=>ctx})}};
  runInNewContext(source,root);
  const a={actor:{vx:5},state:{frame:36},view:{zoom:1},x:630,y:568,width:145,height:250};
  const api=root.CQC_OPTIQUE_METEO;
  const draw=(weather,wet=false,quality=0,bounds)=>{
    marks.length=0;
    const wake=api.paint(ctx,a,{weather,wet},{quality},bounds);
    if(wake)api.emit(ctx,wake);
    return {wake,shapes:marks.slice()};
  };
  return {api,draw,a};
}

test('A complete actor read narrows weather work without trimming wakes, machines or unsampled equipment',()=>{
  const {draw,a}=fixture();
  const coverage={x0:340,x1:920,y0:211,y1:692,left:541,top:294,w:188,h:274};
  const full=draw('snow',true,2),tight=draw('snow',true,2,coverage);
  assert.deepEqual(tight.shapes[0],[539,292,192,278]);
  assert.deepEqual(tight.wake,full.wake);
  assert.deepEqual(draw('snow',true,2,{...coverage,x1:870}),full);
  assert.deepEqual(draw('snow',true,2,{...coverage,left:999}),full);
  a.machine=true;
  assert.deepEqual(draw('snow',true,2,coverage),draw('snow',true,2));
});

test('Precipitation follows the active painting and respects disabled weather',()=>{
  const {api}=fixture();
  const old={weather:'snow'};
  assert.equal(api.climate(old),'snow');
  for(const type of ['dust','rain','storm','spray','snow','sand','embers','ash','mist','fog','petals']){
    assert.equal(api.climate(old,{weather:{type}}),type);
    assert.equal(api.climate(old,{weather:{type,enabled:false}}),'none');
  }
  assert.equal(api.climate(old,{weather:{type:'none'}}),'none');
  assert.equal(api.climate({weather:'clear',wet:true}),'none');
});

test('A wet floor only splashes on contact, including after rainfall',()=>{
  const {draw,a}=fixture();
  assert.equal(draw('none').shapes.length,0);
  assert.equal(draw('none',true).shapes.length,12);
  assert.equal(draw('none',true,2).shapes.length,6);
  a.y-=40;
  assert.ok(!draw('snow').wake);
  assert.ok(!draw('rain',true).wake);
  a.y+=40;a.actor.vx=0;
  assert.ok(!draw('rain',true).wake);
  a.actor.vx=-6;
  assert.equal(draw('sand').wake.speed,-6);
  a.actor.buffs={cloak:true};
  assert.equal(draw('sand').shapes.length,0);
});

test('Weather follows simulation time, responds to speed, and freezes under reduced motion',()=>{
  const {draw,a}=fixture();
  const snow=draw('snow');
  assert.deepEqual(draw('snow'),snow);
  a.actor.vx=10;
  assert.notDeepEqual(draw('snow').shapes,snow.shapes);
  const rain=draw('rain');
  a.state.frame++;
  assert.notDeepEqual(draw('rain').shapes,rain.shapes);
  a.view.reducedMotion=true;
  const still=draw('rain',true);
  assert.ok(!still.wake);
  a.state.frame+=150;a.actor.vx=-5;
  assert.deepEqual(draw('rain',true),still);
});

test('Deck water is deterministic and respects dry decks, still mode, density and tick rewind',()=>{
  const {api}=fixture();
  const c={save(){},restore(){},clip(){},beginPath(){},closePath(){},fill(){},stroke(){},rect(){},moveTo(){},lineTo(){},ellipse(){},createLinearGradient:()=>({addColorStop(){}})};
  const scene={wet:true,weather:'storm'};
  const state={frame:199,fx:[{kind:'hit',x:200,y:396,t:4,max:9},{kind:'blast',x:380,y:515,t:8,max:15}]};
  const view={zoom:1,toX:x=>x+5};
  const draw=(s=scene,options={weather:true})=>api.puddles(c,s,{state,view},options,[{speed:3,radius:20,strength:.8,x:526}]);
  assert.equal(draw({...scene,wet:false}),null);
  assert.equal(draw(scene,{}),null);
  const high=draw(),low=draw(scene,{weather:true,quality:2});
  assert.ok(high.counts.rain>low.counts.rain&&high.counts.pools>0);
  assert.equal(high.counts.steps,3);assert.equal(high.counts.impacts,1);
  assert.equal(high.rings.at(-1).x,385);
  assert.equal(draw({...scene,weather:'none'}).counts.rain,0);
  api.ripple(c,high);
  state.frame++;assert.notDeepEqual(draw(),high);
  state.frame--;assert.deepEqual(draw(),high);
  view.reducedMotion=true;
  const still=draw();assert.equal(still.rings.length,0);assert.ok(still.counts.pools>0);
  state.frame+=50;assert.deepEqual(draw(),still);
});

test('Scenery waves require a wet ground and both effects, and follow the camera',()=>{
  const root={CQC_DEGATS_DECOR:{splashes:()=>[{x:520,age:4,duration:20,radius:36}]}};
  runInNewContext(readFileSync(new URL('../public/cqc/src/cqc-optique-meteo.js',import.meta.url),'utf8'),root);
  const c=new Proxy({},{get:(_,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  const settings={sceneryDamage:true,weather:true},scene={wet:true,weather:'none'},view={zoom:.8,toX:x=>x*.8-10};
  const paint=()=>root.CQC_OPTIQUE_METEO.puddles(c,scene,{state:{frame:99},view},settings);
  const w=paint();assert.equal(w.counts.debris,1);assert.equal(w.rings[0].x,406);
  view.reducedMotion=true;assert.equal(paint().rings.length,0);
  view.reducedMotion=false;settings.sceneryDamage=false;assert.equal(paint().rings.length,0);
  settings.weather=false;assert.equal(paint(),null);
  settings.weather=true;scene.wet=false;assert.equal(paint(),null);
});

test('Wind integrates from a birth tick without a clock, including long skips and rewind',()=>{
  const {api}=fixture();
  for(const type of ['storm','rain','snow','dust','embers','mist','none']){
    const at=t=>api.flow('tanker_deck',type,t);
    for(const frame of [12,95,750,66115]){
      const current=at(frame);
      assert.equal(current.drift,at(frame).drift);
      assert.ok(Math.abs(current.travel(11)-(current.drift-at(frame-11).drift))<1e-8);
      assert.ok(Math.abs(current.travel(1)-current.wind)<.02);
      assert.ok(current.strength>=.19&&current.strength<=1);
    }
    assert.notEqual(at(303).drift,api.flow('vb_stage_relay_bridge',type,303).drift);
  }
});

function weatherPass(){
  const {api}=fixture();
  const state={frame:180},view={zoom:1};
  const settings={weather:true,atmosphere:true,quality:0};
  function draw(type,pan=0){
    const calls=[];
    const ctx=new Proxy({},{get:(_,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):
      (...a)=>calls.push([key,...a])});
    api.atmosphere(ctx,{weather:type},{state,view},settings,{id:'tanker_deck'},pan,1);
    assert.equal(calls.filter(([op])=>op==='save').length,calls.filter(([op])=>op==='restore').length);
    return calls;
  }
  return {state,view,settings,draw};
}

test('Near and distant rain have different parallax. Pilot position and giant zoom do not move the painted planes',()=>{
  const {state,view,settings,draw}=weatherPass();
  const origins=ops=>ops.filter(([op])=>op==='moveTo').map(([,x])=>x);
  const first=draw('rain');
  const a=origins(first),b=origins(draw('rain',20));
  assert.equal(a.length,88);
  // The only world translation for these planes is the supplied painted lens.
  const near=(a[44]-b[44]+1370)%1370,far=(a[0]-b[0]+1370)%1370;
  assert.ok(Math.abs(near-15.6)<1e-8&&Math.abs(far-4.8)<1e-8);
  state.a={x:811};view.zoom=.26;view.toX=x=>x*.26;
  assert.deepEqual(draw('rain'),first);
  state.frame++;assert.notDeepEqual(draw('rain'),first);
  state.frame--;assert.deepEqual(draw('rain'),first);
  settings.quality=2;assert.ok(origins(draw('rain')).length<44);
  view.reducedMotion=true;assert.deepEqual(draw('rain'),[]);
  view.reducedMotion=false;settings.weather=false;assert.deepEqual(draw('rain'),[]);
});

test('Dry scenes and mist have no artificial precipitation. Only authored snow, ash or petals fall',()=>{
  const {draw,settings}=weatherPass();
  const ops=type=>new Set(draw(type).map(([op])=>op));
  for(const type of ['none','mist','fog']){
    const image=ops(type);
    assert.ok(image.has('translate'));
    for(const key of ['ellipse','lineTo','rect'])assert.equal(image.has(key),false);
  }
  for(const type of ['petals','snow'])assert.ok(ops(type).has('ellipse'));
  for(const type of ['dust','sand','embers','ash'])assert.ok(ops(type).has('rect'));
  for(const type of ['storm','rain','spray'])assert.ok(ops(type).has('lineTo'));
  settings.atmosphere=false;
  assert.deepEqual(draw('none'),[]);
  assert.ok(ops('rain').has('lineTo'));
});

test('Reduced quality keeps a visible haze band on both dry planes as the camera moves',()=>{
  const {draw,settings,state}=weatherPass();
  settings.quality=2;
  for(const frame of [1,122,3720,12900,67560]){
    state.frame=frame;
    for(const pan of [-220,-130,0,130,220]){
      const bands=draw('none',pan).filter(([op])=>op==='translate').map(([,x])=>x);
      assert.equal(bands.length,4);
      for(const depth of [0,2])assert.ok(bands.slice(depth,depth+2).some(x=>x+237>0&&x-237<1280));
    }
  }
});
