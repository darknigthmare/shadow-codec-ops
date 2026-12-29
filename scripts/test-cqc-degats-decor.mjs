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

function picture(api,s,opts={},settings={},scene){
  const ops=[];
  const log=(...a)=>ops.push(a);
  const ctx=new Proxy({},{
    get:(obj,key)=>key.startsWith('create')?()=>({addColorStop(){}}):(...args)=>log(key,...args)
  });
  api.draw(ctx,s,{...view,...opts},{quality:0,...settings},s.stage,[],null,scene);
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
  assert.deepEqual(Array.from(end.props,p=>p.brokenAt),[undefined,65,45,85,undefined]);
  assert.equal(end.props[4].type,'valve');
  assert.equal(end.props[4].hp,2);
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

test('A damaged mast, valve, reel or field radio has a distinct resting shape across rounds',()=>{
  const api=renderer();
  for(const [id,type] of [
    ['flower_field','vane'],['tanker_deck','valve'],['vr_grid','relay'],['tts_rex_hangar','reel'],
    ['vb_stage_evac_runway','vane'],['vb_stage_desalination','valve'],
    ['vb_stage_switchhouse','relay'],['vb_stage_service_lift','reel']
  ]){
    const s=state(id);
    api.record(s);
    const target=api.status(s).props.at(-1);
    assert.equal(target.type,type);
    const initial=picture(api,s,{reducedMotion:true});
    const hit=()=>({...bullet(),x:target.x+30,y:target.y-target.h*.61,vx:55});
    s.projectiles=[hit()];api.record(s);api.record(s);
    assert.equal(api.status(s).props.at(-1).hp,1);
    const damaged=picture(api,s,{reducedMotion:true});
    assert.notDeepEqual(damaged,initial);
    s.frame++;s.projectiles=[hit()];api.record(s);
    assert.equal(api.status(s).broken,1);
    const wreck=picture(api,s,{reducedMotion:true});
    assert.notDeepEqual(wreck,damaged);
    s.frame+=200;s.projectiles=[];s.round++;api.record(s);
    assert.deepEqual(picture(api,s,{reducedMotion:true}),wreck);
    s.frame=0;api.record(s);assert.deepEqual(picture(api,s,{reducedMotion:true}),initial);
  }
});

test('Cold attacks never ignite. Nearby bursts coalesce and the six plume slots expire on simulation time',()=>{
  const api=renderer(),s=state();
  const shot=(x,tag='rocket')=>({...blast(),tag,x,y:221});
  s.fx=['emp','electric','cold','psychic'].map(tag=>shot(350,tag));api.record(s);
  assert.equal(api.status(s).clouds,0);
  s.fx=[shot(350),shot(356),shot(427,'fire')];
  api.record(s);api.record(s);assert.equal(api.status(s).clouds,2);
  s.frame+=32;api.record(s);assert.equal(api.status(s).clouds,2);
  s.fx=Array.from({length:20},(_,i)=>shot(62*i,'explosive'));
  api.record(s);assert.equal(api.status(s).clouds,6);
  s.frame+=179;s.fx=[];api.record(s);assert.equal(api.status(s).clouds,6);
  s.frame++;api.record(s);assert.equal(api.status(s).clouds,0);
});

test('The cloud atlas is baked once. Flash reduction keeps smoke, movement reduction and disabled volumes skip the entire pass',()=>{
  const baked=[];
  const document={createElement:()=>({getContext:()=>({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),w,h}),
    putImageData:image=>baked.push(image)
  })})};
  const api=renderer({document}),s=state();
  s.fx=[{...blast(),x:620,y:280}];api.record(s);s.fx=[];s.frame+=11;api.record(s);
  const tones=(view={},quality=0,volumes=true)=>picture(api,s,view,{quality,volumes,weather:false,sceneryDamage:false})
    .filter(([name])=>name==='drawImage').map(([,sheet,x])=>4*x/sheet.width);
  assert.deepEqual(tones({reducedMotion:true}),[]);
  assert.deepEqual(tones({},0,false),[]);
  assert.equal(baked.length,0);
  const high=tones();
  assert.deepEqual([...new Set(high)],[0,1,2]);
  assert.ok(high.length>tones({},1).length&&tones({},1).length>tones({},2).length);
  assert.deepEqual([...new Set(tones({noFlash:true}))],[0]);
  s.frame+=55;api.record(s);assert.deepEqual([...new Set(tones())],[0]);
  assert.equal(baked.length,1);
  const {w,h,data}=baked[0];
  assert.equal(w,4*h);
  const sample=(x,y,n=0)=>Array.from(data.subarray(4*(y*w+x+n*h),4*(y*w+x+n*h)+4));
  assert.equal(sample(0,0)[3],0);
  assert.ok(sample(h/2,h/2)[3]>200);
  assert.ok(sample(h/2,h/4)[0]>sample(h/2,3*h/4)[0]);
  assert.ok(sample(h/2,h/2,2)[0]>sample(h/2,h/2)[0]);
  s.frame+=120;api.record(s);assert.deepEqual(tones(),[]);
});

test('The same blast uses one cloud with or without a drum. A broken valve emits cold vapor only',()=>{
  const api=renderer({document:{createElement:()=>({getContext:()=>({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
  })})}}),s=state();
  const tones=sceneryDamage=>picture(api,s,{},{volumes:true,sceneryDamage})
    .filter(([name])=>name==='drawImage').map(([,sheet,x])=>4*x/sheet.width);
  s.fx=[{...blast(),x:873,y:530}];api.record(s);s.frame+=8;s.fx=[];api.record(s);
  assert.deepEqual(tones(true),tones(false));
  s.frame=2;s.fx=[{...blast(),x:466,y:508}];api.record(s);s.frame+=88;s.fx=[];api.record(s);
  assert.ok(tones(true).includes(3));
  assert.ok(!tones(false).includes(3));
});

test('A direct replay and the progressive warm-up produce the same atlas. Classic allocates no volume',()=>{
  function run(frames){
    let images=0,atlas;
    const api=renderer({document:{createElement:()=>({getContext:()=>({
      createImageData:(w,h)=>{images++;return {data:new Uint8ClampedArray(w*h*4)};},
      putImageData:({data})=>{atlas=data;}
    })})}});
    const s=state();
    const draw=volumes=>picture(api,s,{},{volumes,weather:false,sceneryDamage:false});
    draw(false);assert.equal(images,0);
    for(let i=0;i<frames;i++){s.frame++;draw(true);}
    assert.equal(!!atlas,frames>=14);
    s.fx=[{...blast(),x:738,y:351}];api.record(s);
    s.fx=[];s.frame+=7;api.record(s);draw(true);
    assert.ok(atlas);assert.equal(images,1);
    return atlas;
  }
  const immediate=run(0);
  assert.deepEqual(run(6),immediate);
  assert.deepEqual(run(22),immediate);
});

test('A rainy heliport and a service lift do not inherit an artificial snow cap',()=>{
  const api=renderer();
  for(const [id,weather] of [['p18_gz_camp_omega_heliport','rain'],['vb_stage_service_lift','clear']]){
    const s=state(id);
    const caps=()=>picture(api,s).filter(([op,x,y,r])=>op==='ellipse'&&r===10&&y===-106);
    s.stage.weather=weather;assert.equal(caps().length,0);
    s.stage={id:'shadow_heliport',weather:'snow'};assert.equal(caps().length,10);
  }
});

function artwork(deferred=false){
  const pending=[],timeouts=new Set(),repaints=[];
  const options={sceneryDamage:false},requests=[],cells=[],errors=new Set();
  class Image{
    naturalWidth=1254;
    naturalHeight=1254;
    set src(url){
      requests.push(url);
      if(deferred){pending.push(this);return;}
      queueMicrotask(()=>errors.has(url.split('/').pop())?this.onerror():this.onload());
    }
  }
  const document={
    currentScript:{src:'https://example.test/jeu/cqc/src/cqc-degats-decor.js?v=12'},
    createElement:()=>({getContext:()=>({drawImage:(_,x,y,w,h)=>cells.push([x,y,w,h])})})
  };
  const api=renderer({document,Image,URL,CQC_OPTIQUE_OPTIONS:{get:()=>options},
    CQC_OPTIQUE:{invalidate:()=>repaints.push(cells.length)},
    setTimeout:deferred?(fn,ms)=>{assert.equal(ms,3000);timeouts.add(fn);return fn;}:setTimeout,
    clearTimeout:deferred?fn=>timeouts.delete(fn):clearTimeout});
  const expire=()=>{for(const fn of timeouts)fn();timeouts.clear();};
  return {api,options,requests,cells,errors,pending,expire,repaints};
}

test('The three-second limit releases waiters while late artwork can still repaint a paused match',async()=>{
  const {api,options,pending,expire,repaints}=artwork(true),s=state();
  options.sceneryDamage=true;
  const waiting=Promise.all([api.preload(),api.preload()]);
  assert.equal(pending.length,2);
  expire();
  assert.deepEqual(await waiting,[true,true]);
  api.record(s);
  const snapshot=JSON.stringify(s),status=api.status(s);
  const draws=()=>picture(api,s).filter(([op])=>op==='drawImage').length;
  assert.equal(draws(),0);
  assert.equal(api.lamps(s,view)[0].y,410);
  pending[0].onload();
  assert.equal(draws(),4);
  assert.equal(api.lamps(s,view)[0].y,407);
  pending[1].onload();
  assert.equal(draws(),5);
  assert.deepEqual(repaints,[4,8]);
  assert.ok(pending.every(img=>!img.onload&&!img.onerror));
  assert.equal(await api.preload(),true);
  assert.equal(pending.length,2);
  assert.deepEqual(api.status(s),status);
  assert.equal(JSON.stringify(s),snapshot);
});

test('Late and retried requests publish each sheet exactly once, whichever completes first',async()=>{
  const {api,options,pending,expire,repaints,cells}=artwork(true);
  options.sceneryDamage=true;
  const first=api.preload();
  expire();await first;
  const retry=api.preload();
  assert.equal(pending.length,4);
  for(const i of [0,3,2,1])pending[i].onload();
  assert.equal(await retry,true);
  assert.deepEqual(repaints,[4,8]);
  assert.equal(cells.length,8);
  assert.ok(pending.every(img=>!img.onload&&!img.onerror));
});

test('Late errors and incomplete images keep the silhouettes until an explicit retry',async()=>{
  const {api,options,pending,expire,repaints}=artwork(true),s=state();
  options.sceneryDamage=true;
  const first=api.preload();
  expire();await first;
  pending[0].onerror();
  pending[1].naturalHeight=1000;pending[1].onload();
  assert.deepEqual(repaints,[]);
  for(let i=0;i<5;i++)assert.ok(!picture(api,s).some(([op])=>op==='drawImage'));
  assert.equal(pending.length,2);
  const retry=api.preload();
  pending[2].onload();pending[3].onload();
  assert.equal(await retry,true);
  assert.equal(api.lamps(s,view)[0].y,407);
  assert.equal(repaints.length,2);
});

test('Versus starts with vector props, still waits for required resources and respects a failed load',async()=>{
  const html=readFileSync(new URL('../public/cqc/modules/unified-versus-v055.html',import.meta.url),'utf8');
  const loader=html.slice(html.indexOf('async function matchAssetsPass10('),html.indexOf('function attemptPreparedMatchPass10('));
  for(const failed of ['','fighter','stage','vfx']){
    const {api,options,pending}=artwork(true);
    options.sceneryDamage=true;
    const complete=[];
    const job=key=>new Promise(resolve=>complete.push(()=>resolve(failed!==key)));
    const root={hasNativePortraitPass10:()=>true,window:{
      CQC_DEGATS_DECOR:api,CQC_COMBAT_SPRITES:{retainFighters(){},whenReady:()=>job('fighter')},
      CQC_STAGE_LAYERS:{status:()=>({approved:true}),preload:()=>job('stage')},
      CQC_PASS18_VFX:{whenReady:()=>job('vfx')}}};
    runInNewContext(loader,root);
    let result;
    root.matchAssetsPass10({stage:state().stage,fighters:[{uid:'a'},{uid:'b'}]},false).then(ok=>{result=ok;});
    assert.equal(pending.length,2);
    assert.equal(complete.length,4);
    for(const finish of complete){
      assert.equal(result,undefined);
      finish();await new Promise(resolve=>setImmediate(resolve));
    }
    assert.equal(result,!failed);
  }
});

test('Only destructible scenery requests the two local sheets. Concurrent starts share all eight crops',async()=>{
  const {api,options,requests,cells}=artwork();
  const s=state();
  await api.preload();
  options.volumes=true;await api.preload();
  assert.deepEqual(requests,[]);
  assert.deepEqual(cells,[]);
  options.sceneryDamage=true;
  assert.deepEqual(await Promise.all([api.preload(),api.preload()]),[true,true]);
  await api.preload();
  assert.deepEqual(requests,['fret','atelier'].map(k=>'https://example.test/jeu/cqc/assets/maree/'+k+'.png'));
  assert.equal(cells.length,8);
  for(const [x,y,w,h] of cells)assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1254&&y+h<=1254);
  assert.equal(api.lamps(s,view)[0].y,407);
  const draws=ops=>ops.filter(([op])=>op==='drawImage').length;
  const wet=(reflections,quality)=>draws(picture(api,s,{},{reflections,quality},{wet:true}));
  assert.equal(wet(false,0),5);
  assert.equal(wet(true,0),20);
  assert.equal(wet(true,2),10);
  assert.equal(draws(picture(api,s,{},{reflections:true},{wet:false})),5);
  s.fx=[blast()];api.record(s);
  assert.equal(api.lamps(s,view).length,0);
  assert.equal(wet(false,0),5);
  assert.equal(draws(picture(api,s,{},{sceneryDamage:false})),0);
});

test('A missing sheet stays vector-only until a new preload and keeps every contact',async()=>{
  const {api,options,requests,errors}=artwork(),s=state();
  options.sceneryDamage=true;errors.add('atelier.png');
  assert.equal(await api.preload(),true);
  s.fx=[blast()];api.record(s);
  const before=api.status(s);
  const draws=()=>picture(api,s).filter(([op])=>op==='drawImage').length;
  assert.equal(draws(),3);
  errors.clear();assert.equal(draws(),3);assert.equal(requests.length,2);
  assert.equal(await api.preload(),true);
  assert.equal(draws(),5);assert.equal(requests.length,3);
  assert.equal(requests[2],requests[1]);assert.deepEqual(api.status(s),before);
});

test('The cut wheel, cable drum and radio have a working joint and a stable resting pose',async()=>{
  const {api,options}=artwork();
  options.sceneryDamage=true;await api.preload();
  for(const id of ['tanker_deck','vr_grid','vb_stage_service_lift']){
    const s=state(id);
    api.record(s);
    const target=api.status(s).props.at(-1);
    const brush=()=>picture(api,s,{noFlash:true});
    const shot=()=>({...bullet(),x:target.x+30,y:target.y-target.h*.61,vx:55});
    const intact=brush();
    s.projectiles=[shot()];api.record(s);s.frame+=32;api.record(s);
    const damaged=brush();
    assert.notDeepEqual(damaged,intact);
    s.frame++;s.projectiles=[shot()];api.record(s);
    s.frame+=15;s.projectiles=[];api.record(s);
    const moving=brush();
    s.frame+=220;s.round++;api.record(s);
    const settled=brush();
    assert.notDeepEqual(moving,damaged);assert.notDeepEqual(moving,settled);
    assert.notDeepEqual(settled,intact);assert.ok(settled.some(([op])=>op==='rotate'));
    s.frame+=90;api.record(s);assert.deepEqual(brush(),settled);
    s.frame=0;api.record(s);assert.deepEqual(brush(),intact);
  }
});

test('Every Veilbreak pilot can reach the site fixture in front of its boss without shifting or hurting it',()=>{
  const text=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const {stages,fighters,bosses}=JSON.parse(text('public/cqc/data/veilbreak-content.json'));
  const shapes=JSON.parse(text('docs/cqc-reprise/2026-12-12/scale/qa/alpha-bounds.json'));
  const root={};
  for(const file of ['originals/veilbreak/battle-space.js','src/cqc-pass8-combat-engine.js']){
    runInNewContext(text('public/cqc/'+file),root);
  }
  const api=renderer(root),engine=root.CQCCombat048Pass8;
  for(const stage of stages){
    const opponent=bosses.find(f=>f.id===stage.boss_id);
    for(const pilot of fighters){
      const bounds={['0:'+pilot.id]:shapes[pilot.id],['1:'+opponent.id]:shapes[opponent.id]};
      const s=engine.create(pilot,opponent,{training:true,veilbreakBounds:bounds});
      s.stage=stage;api.record(s);
      const anchor=s.b.x,prop=api.status(s).props.at(-1),id=stage.id+' '+pilot.id;
      assert.ok(prop.x+prop.w*.5<engine.box(s.b).x,id);
      s.a.x=prop.x-68;
      for(const hp of [1,0]){
        assert.ok(engine.start(s,s.a,'low'),id);
        for(let i=0;i<80;i++){engine.step(s);api.record(s);}
        assert.equal(api.status(s).props.at(-1).hp,hp,id);
      }
      assert.equal(api.status(s).broken,1,id);
      assert.equal(s.b.x,anchor,id);
      assert.equal(s.a.life,s.a.max,id);assert.equal(s.b.life,s.b.max,id);
    }
  }
});

test('Fuse sparks face the first burning barrel. The spray and flash switches are independent',()=>{
  const api=renderer();
  for(const side of [-1,1]){
    const s=state();
    s.fx=[{...blast(),x:1035+162*side,y:510}];api.record(s);
    s.fx=[];s.frame+=7;api.record(s);
    const draw=(spray,noFlash=false)=>picture(api,s,{noFlash},{spray});
    const hot=draw(true);
    assert.ok(hot.some(([op,x,y])=>op==='translate'&&x===116*.41*side&&y===-110*.76));
    assert.notDeepEqual(hot,draw(false));
    assert.deepEqual(draw(true,true),draw(false,true));
  }
});

test('The pennant follows the simulation wind and keeps a still pose with movement reduction',()=>{
  const api=renderer({CQC_OPTIQUE_METEO:{flow:(stage,type,frame)=>({wind:.8,drift:.37*frame})}});
  const s=state('flower_field');
  const draw=(weather,reducedMotion=false)=>picture(api,s,{reducedMotion},{weather});
  const calm=draw(false),gust=draw(true);
  assert.notDeepEqual(gust,calm);assert.deepEqual(draw(true,true),calm);
  s.frame+=8;
  assert.notDeepEqual(draw(true),gust);assert.deepEqual(draw(false),calm);
  s.frame-=8;assert.deepEqual(draw(true),gust);
});

test('A quick second impact carries forward the current wheel angle and paid-out cable',async()=>{
  const {api,options}=artwork();
  for(const enabled of [false,true]){
    options.sceneryDamage=enabled;await api.preload();
    for(const id of ['tanker_deck','vb_stage_service_lift']){
      const s=state(id);api.record(s);
      const target=api.status(s).props.at(-1);
      const hit=()=>{
        s.projectiles=[{...bullet(),x:target.x+30,y:target.y-target.h*.61,vx:55}];
        api.record(s);s.projectiles=[];
      };
      const point=()=>{
        const ops=picture(api,s);
        if(target.type==='reel')return ops.find(([op,x])=>op==='bezierCurveTo'&&x>=66).at(-2);
        const axis=ops.findIndex(([op,x,y])=>op==='translate'&&
          (enabled?x===141&&y===343:x===0&&y===-53));
        assert.ok(axis>=0);
        return ops.slice(axis).find(([op])=>op==='rotate')[1];
      };
      hit();s.frame+=7;api.record(s);
      const value=point();
      hit();assert.equal(point(),value);
      if(target.type==='reel'){
        s.frame++;api.record(s);assert.ok(point()>value);
      }
    }
  }
});

test('Smoke, drowsy hits and stun bursts never ignite fuel or leave scorch marks',()=>{
  for(const tag of ['smoke','tranq']){
    const api=renderer(),s=state();api.record(s);
    const before=api.status(s);
    assert.ok(before.props.length>=3);
    for(const p of before.props){
      s.projectiles.push({...bullet(),x:p.x,y:p.y-5,def:{tag,fuse:55}});
      s.fx.push({...blast(),tag,x:p.x,y:p.y-5},{kind:'hit',tag,x:p.x,y:p.y-5,max:40,t:30});
    }
    api.record(s);
    const {props,broken,clouds,marks,pending}=api.status(s);
    assert.deepEqual(props,before.props);
    assert.deepEqual([broken,clouds,marks,pending],[0,0,0,0]);
  }
});

test('A cover cloud stays on the deck with scene damage off and respects reduced motion',()=>{
  const api=renderer(),s=state(),settings={sceneryDamage:false,volumes:true};
  const f={kind:'smoke-cloud',tag:'smoke',id:71,x:560,y:547,radius:100,verticalRadius:115,max:240,t:203};
  s.fx=[f];
  const snapshot=JSON.stringify(s),normal=picture(api,s,{},settings);
  assert.ok(normal.some(([op,x,y,w,h])=>op==='rect'&&x===-100&&y===-115&&w===200&&h===139));
  assert.deepEqual(normal,picture(api,s,{},settings));
  assert.deepEqual(picture(api,s,{reducedMotion:true},settings),[]);
  assert.deepEqual(picture(api,s,{},{...settings,volumes:false}),[]);
  assert.equal(JSON.stringify(s),snapshot);
  f.t=0;
  assert.ok(!picture(api,s,{},settings).some(a=>a[0]==='rect'));
});
