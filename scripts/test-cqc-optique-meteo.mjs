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
  const draw=(weather,wet=false,quality=0)=>{
    marks.length=0;
    const wake=api.paint(ctx,a,{weather,wet},{quality});
    if(wake)api.emit(ctx,wake);
    return {wake,shapes:marks.slice()};
  };
  return {api,draw,a};
}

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
