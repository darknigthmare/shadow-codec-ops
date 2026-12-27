import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/cqc/src/cqc-degats-decor.js',import.meta.url),'utf8');

function renderer(extra={}){
  const root={...extra};
  runInNewContext(source,root);
  return root.CQC_DEGATS_DECOR;
}
const state=(id='tanker_deck')=>({frame:45,round:1,stage:{id},fx:[],projectiles:[]});
const view={zoom:1,toX:x=>x,toY:y=>y};
const blast=()=>({kind:'blast',tag:'rocket',x:240,y:410,max:26,t:25});
const bullet=()=>({x:385,y:410,vx:260,vy:0,def:{tag:'ballistic'},age:1,life:80});

test('Destruction persists across rounds with rendering disabled, resets on rematch, stage or rewind',()=>{
  const api=renderer(),s=state();
  api.record(s);
  assert.equal(api.status(s).broken,0);
  const lamp=api.lamps(s,view)[0];
  assert.deepEqual([lamp.x,lamp.y,lamp.dx,lamp.dy],[240,410,.6,.8]);
  assert.ok(lamp.color.every(c=>c>=0&&c<=1));
  s.fx.push(blast());
  const before=JSON.stringify(s);
  api.record(s);
  assert.equal(JSON.stringify(s),before);
  assert.equal(api.status(s).broken,1);
  assert.equal(api.lamps(s,view).length,0);
  s.round++;s.frame++;s.fx=[];
  api.record(s);
  assert.equal(api.status(s).broken,1);
  const rematch=state();
  assert.equal(api.lamps(rematch,view).length,1);
  s.frame=0;api.record(s);
  assert.equal(api.status(s).broken,0);
  s.fx.push(blast());api.record(s);
  s.finished=true;api.record(s);
  s.finished=false;s.fx=[];api.record(s);
  assert.equal(api.status(s).broken,0);
  s.stage={id:'flower_field'};api.record(s);
  assert.equal(api.lamps(s,view).length,0);
  assert.ok(api.status(s).props.every(p=>p.material==='wood'));
  s.stage={id:'vr_training'};api.record(s);
  assert.ok(api.status(s).props.every(p=>p.material==='grid'));
});

test('One shot damages once, including a fast first step and a later swept crossing',()=>{
  const api=renderer(),s=state(),q=bullet();
  s.projectiles=[q];
  api.record(s);api.record(s);
  assert.equal(api.status(s).props[0].hp,1);
  q.x=155;s.frame++;
  api.record(s);
  assert.equal(api.status(s).props[0].hp,1);
  const next={...bullet(),vx:0,x:100};
  s.projectiles=[next];api.record(s);
  next.x=400;next.age++;s.frame++;
  api.record(s);
  assert.equal(api.status(s).broken,1);
});

test('Exact segment clipping skips diagonal near misses, delayed, unlaunched and dead rounds',()=>{
  const api=renderer(),s=state();
  // Swept AABB intersects the lamp but the trajectory passes above its left corner.
  s.projectiles=[{...bullet(),x:370,y:240,vx:250,vy:-190},
    {...bullet(),delay:3},{...bullet(),age:0},{...bullet(),dead:true},{...bullet(),life:0}];
  api.record(s);
  assert.equal(api.status(s).props[0].hp,2);
  s.projectiles=[{...bullet(),def:{tag:'rail'}}];api.record(s);
  assert.equal(api.status(s).broken,1);
});

test('Only active contact boxes count, assists work and the companion hit FX is not a second hit',()=>{
  const api=renderer({CQCCombat048Pass8:{
    onField:s=>[s.assist],hitbox:a=>a.bounds
  }});
  const s=state(),def={kind:'melee',tag:'blade',startup:7,active:5};
  s.assist={attack:{def,t:6},bounds:{x:950,y:470,w:90,h:60}};
  api.record(s);
  assert.equal(api.status(s).props[1].hp,3);
  s.assist.attack.t=7;
  s.fx=[{kind:'hit',x:991,y:470,max:40,t:40,tag:'blade'}];
  api.record(s);
  assert.equal(api.status(s).props[1].hp,2);
  s.assist.attack.t=10;s.frame++;api.record(s);
  s.fx.push({...s.fx[0]});api.record(s);
  assert.equal(api.status(s).props[1].hp,2);
  s.assist.attack={def,t:12};api.record(s);
  assert.equal(api.status(s).props[1].hp,2);
  s.fx.push({...s.fx[0],tag:'precision'});api.record(s);
  assert.equal(api.status(s).props[1].hp,1);
});

test('Camera zoom and giant arenas transform scenery and light positions only at presentation',()=>{
  const s=state(),api=renderer();
  s.spatialArena={left:-510,right:1790,extended:true};
  const shifted={zoom:.5,toX:x=>x*.5+240,toY:y=>568+(y-568)*.5};
  const [first]=api.lamps(s,view);
  const [moved]=api.lamps(s,shifted);
  assert.equal(first.x,-160);
  assert.equal(moved.x,shifted.toX(first.x));
  assert.equal(moved.y,shifted.toY(first.y));
  const vb=renderer({VeilbreakSpace:{view:()=>({left:0,right:5120})}});
  delete s.stage;
  const site={id:'vb_stage_ferry_terminal'};
  vb.record(s,site);
  const [lamp]=vb.lamps(s,{zoom:.25,toX:x=>x*.25,toY:y=>568+(y-568)*.25},site);
  assert.ok(lamp.x>120&&lamp.x<270);
  s.fx=[{...blast(),x:lamp.x*4}];
  vb.record(s,site);
  assert.equal(vb.lamps(s,view,{...site}).length,0);
});

function picture(api,s,opts={}){
  const ops=[];
  const log=(...a)=>ops.push(a);
  const ctx=new Proxy({},{
    get:(obj,key)=>key.startsWith('create')?()=>({addColorStop(){}}):(...args)=>log(key,...args)
  });
  api.draw(ctx,s,{...view,...opts},{quality:0});
  assert.equal(ops.filter(a=>a[0]==='save').length,ops.filter(a=>a[0]==='restore').length);
  return ops;
}

test('Flash reduction suppresses the halo, with a stable lens and stage-specific cargo',()=>{
  const api=renderer(),s=state();
  const normal=picture(api,s),quiet=picture(api,s,{noFlash:true});
  assert.notDeepEqual(quiet,normal);
  assert.deepEqual(quiet,picture(api,s,{reducedMotion:true}));
  assert.equal(api.lamps(s,view).length,1);
  s.stage={id:'sokrovenno',family:'forest'};
  api.record(s);
  assert.ok(api.status(s).props.every(p=>p.material==='wood'));
  s.stage={id:'okb_zero',weather:'snow'};
  assert.ok(picture(api,s).filter(a=>a[0]==='ellipse').length>=10);
});

test('Persistent floor marks are bounded, debris settles deterministically and reduced motion skips flight',()=>{
  const s=state(),api=renderer();
  // Break the entire cargo set immediately, avoiding a delayed fuse.
  s.fx=Array.from({length:80},(_,i)=>({...blast(),x:240+i*13,y:497}));
  api.record(s);
  assert.equal(api.status(s).marks,16);
  const first=picture(api,s),reduced=picture(api,s,{reducedMotion:true});
  assert.notDeepEqual(first,reduced);
  assert.deepEqual(first,picture(api,s));
  s.frame+=90;s.fx=[];api.record(s);
  assert.deepEqual(reduced,picture(api,s));
  const copy=api.status(s);
  copy.props[0].hp=90;
  assert.equal(api.status(s).props[0].hp,0);
});

test('A fuel drum arms adjacent cargo at exact tick deadlines, across rounds and replay skips',()=>{
  const api=renderer(),s=state();
  function begin(){
    s.frame=45;s.round=1;
    s.fx=[{...blast(),x:873,y:510}];
    const snapshot=JSON.stringify(s);
    api.record(s);api.record(s);
    assert.equal(JSON.stringify(s),snapshot);
    s.fx=[];
    const d=api.status(s);
    assert.equal(d.props.filter(p=>p.fuel).length,3);
    assert.equal(d.broken,1);
    assert.equal(d.pending,1);
    assert.equal(d.props[1].due,65);
  }
  begin();
  s.frame=64;api.record(s);
  assert.equal(api.status(s).broken,1);
  s.round=2;s.frame++;api.record(s);
  const mid=api.status(s);
  assert.equal(mid.chained,1);
  assert.equal(mid.pending,1);
  assert.equal(mid.props[3].due,85);
  s.frame=86;api.record(s);
  const end=api.status(s);
  assert.equal(end.chained,2);assert.equal(end.pending,0);
  assert.equal(api.lamps(s,view).length,1);
  assert.deepEqual(Array.from(end.props,p=>p.brokenAt),[undefined,65,45,85]);
  const final=picture(api,s);
  s.frame=0;api.record(s);
  begin();
  s.frame=86;api.record(s);
  assert.deepEqual(api.status(s),end);
  assert.deepEqual(picture(api,s),final);
});

test('Pending fuel can be hit directly. A cancelled fuse cannot re-ignite wreckage',()=>{
  const api=renderer(),s=state('vb_stage_dry_dock');
  s.fx=[{...blast(),x:1035,y:500}];api.record(s);
  assert.equal(api.status(s).pending,2);
  s.frame=53;s.fx=[{...blast(),x:1197,y:500}];api.record(s);
  assert.equal(api.status(s).pending,1);
  assert.equal(api.reflectors(s,view).length,2);
  for(const name of ['noFlash','reducedMotion']){
    const muted=api.reflectors(s,{...view,[name]:true});
    assert.equal(muted.length,1);assert.ok(muted[0].lamp);
  }
  s.frame=130;s.fx=[];api.record(s);
  assert.equal(api.status(s).chained,1);
  assert.equal(api.status(s).props[3].brokenAt,53);
  assert.equal(api.reflectors(s,view).length,1);
  for(const id of ['flower_field','vr_grid','torture_room','vb_stage_prosthetic_ward']){
    const safe=state(id);api.record(safe);
    assert.ok(!api.status(safe).props.some(p=>p.fuel));
  }
});

test('Impact chips start at the incoming side and motion reduction preserves just the scar',()=>{
  const api=renderer(),s=state();
  s.projectiles=[bullet()];api.record(s);
  const reduced=picture(api,s,{reducedMotion:true});
  assert.ok(reduced.some(([op,x])=>op==='ellipse'&&Math.abs(x+29.6)<.01));
  assert.ok(picture(api,s).filter(a=>a[0]==='lineTo').length>reduced.filter(a=>a[0]==='lineTo').length);
  s.frame+=18;s.projectiles=[];api.record(s);
  assert.deepEqual(picture(api,s,{noFlash:true}),reduced);
});

test('The action layer is reflected in the lamp, steel crate and drums only when enabled',()=>{
  const api=renderer(),s=state(),action={},images=[];
  const ctx=new Proxy({},{
    get:(obj,key)=>key.startsWith('create')?()=>({addColorStop(){}}):(...args)=>{
      if(key==='drawImage')images.push(args);
    }
  });
  const render=reflections=>api.draw(ctx,s,view,{reflections},s.stage,[],action);
  render(false);assert.equal(images.length,0);
  render(true);
  assert.equal(images.length,4);
  assert.ok(images.every(([src])=>src===action));
  assert.equal(images[0][1],240-365);
  s.fx.push(blast());api.record(s);images.length=0;
  render(true);
  assert.equal(images.length,3);
  images.length=0;s.stage={id:'flower_field'};render(true);
  assert.equal(images.length,0);
});

test('Shrapnel hits the wet floor at its ballistic landing tick, even when frames are skipped',()=>{
  function landed(skip){
    const api=renderer(),s=state();
    s.fx=[{...blast(),x:873,y:530}];api.record(s);
    assert.deepEqual(Array.from(api.splashes(s,0),e=>e.radius),[155]);
    s.fx=[];
    for(const frame of skip?[68]:Array.from({length:23},(_,i)=>46+i)){
      s.frame=frame;api.record(s);
    }
    const rings=api.splashes(s,0);
    assert.ok(rings.some(e=>e.radius<100&&e.age>0&&e.age<18));
    assert.ok(rings.some(e=>e.x===1035&&e.radius===155&&e.age===3));
    assert.ok(api.splashes(s,2).length<rings.length);
    assert.ok(!api.splashes({...s},0).length);
    s.frame=220;api.record(s);
    assert.equal(api.splashes(s,0).length,0);
    return JSON.stringify(rings);
  }
  assert.equal(landed(true),landed(false));
});

test('Weather controls spray, snow and dust without changing damage, flash reduction or frozen debris',()=>{
  const api=renderer(),s=state('storage');
  s.fx=[{...blast(),x:1035,y:498}];api.record(s);
  s.fx=[];s.frame+=7;api.record(s);
  function draw(weather,wet,enabled=true,reducedMotion=false){
    const ops=[];
    const c=new Proxy({},{get:(_,key)=>key.startsWith('create')?()=>({addColorStop(){}}):(...args)=>ops.push([key,...args])});
    api.draw(c,s,{...view,reducedMotion,noFlash:true},{weather:enabled},s.stage,[],null,{weather,wet});
    return ops;
  }
  const initial=api.status(s);
  const control=draw('none',false);
  for(const climate of ['snow','sand','rain']){
    const wet=climate==='rain';
    assert.notDeepEqual(draw(climate,wet),control);
    assert.deepEqual(draw(climate,wet,false),control);
    assert.deepEqual(draw(climate,wet,true,true),draw('none',false,false,true));
  }
  assert.deepEqual(api.status(s),initial);
});
