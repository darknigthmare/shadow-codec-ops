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
