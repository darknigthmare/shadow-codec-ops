import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function arena(options={}){
  const host=vm.createContext(options);
  for(const name of ['original-fighters-reprise','pass8-combat-engine','degats-decor','optique-meteo','optique-particules']){
    vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),host);
  }
  const E=host.CQCCombat048Pass8,kit=host.CQC_ORIGINAL_FIGHTERS;
  const make=()=>E.create(kit.clone()[0],kit.clone()[0],{training:true});
  const s=make();
  s.stage={id:'tanker_deck',wet:true};
  return {s,make,E,D:host.CQC_DEGATS_DECOR,M:host.CQC_OPTIQUE_METEO,P:host.CQC_OPTIQUE_PARTICULES,host};
}
const view=(zoom=1)=>({toX:x=>640+(x-640-13)*zoom,toY:y=>568+(y-568)*zoom,zoom});
function paths({s,P},lens=view()){
  const paths=[];
  const point=(x,y)=>paths.at(-1).vertices.push([x,y]);
  const c={globalAlpha:1,canvas:{width:1280,height:720},save(){},restore(){},beginPath(){
    paths.push({vertices:[],alpha:c.globalAlpha,color:c.fillStyle});
  },moveTo:point,lineTo:point,closePath(){},fill(){}};
  assert.equal(P.draw(c,s,lens),paths.length);
  return paths;
}
const step=(api,input=[],n=1)=>{
  for(let i=0;i<n;i++){api.E.step(api.s,input);api.D.record(api.s);}
};

test('Only accepted free jumps load the ground on steps 1 and 34, including on a moving camera',()=>{
  for(const side of [0,1])for(const direction of [-1,0,1]){
    const a=arena(),{E,s,D}=a,peer=a.make();
    peer.stage=s.stage;
    const p=side?s.b:s.a,start=p.x;
    const times=[];
    for(let i=1;i<=57;i++){
      const cmd={jump:i===1,left:direction<0,right:direction>0},pair=side?[{},cmd]:[cmd,{}];
      step(a,pair);E.step(peer,pair);
      const event=D.jumps(s)?.[0];
      D.record(s);D.record(s);
      assert.equal(D.landings(s),undefined);
      assert.equal(p.onGround,i>=34);
      if(!event)continue;
      assert.equal(event.actor,p);assert.equal(D.jumps(s).length,1);
      assert.ok(event.left<event.x&&event.x<event.right);
      if(event.time===i){
        times.push(i);assert.equal(event.lift,i===1);
        assert.equal(event.x,i===1?start:p.x);
        assert.equal(Math.sign(event.drift),direction);
        const camera=view(.71),first=paths(a,camera);
        assert.ok(first.length>1);
        assert.deepEqual(paths(a,camera),first);
        assert.deepEqual(paths(a,{...camera,reducedMotion:true}),[]);
      }
    }
    assert.deepEqual(times,[1,34]);
    assert.equal(D.jumps(s),undefined);
    assert.equal(JSON.stringify(s),JSON.stringify(peer));
  }
});

test('Two jumpers, held input and an intervening air hit retain independent ownership',()=>{
  const a=arena(),{s,D}=a;
  const up={jump:true};
  const seen=[];
  for(let tick=1;tick<=36;tick++){
    step(a,[up,up]);
    if(tick===7){s.b.hit=2;s.b.lastHit=tick+1;}
    for(const e of D.jumps(s)||[])if(e.time===tick)seen.push([tick,e.actor.slot,e.lift]);
  }
  assert.deepEqual(seen,[[1,0,true],[1,1,true],[34,0,false],[35,0,true],[35,1,true]]);
  assert.equal(D.landings(s).length,1);
  assert.equal(D.landings(s)[0].kind,'drop');
  assert.equal(D.landings(s)[0].time,34);
  assert.equal(D.landings(s)[0].x,s.b.x);
  s.round++;s.phase='intro';step(a);
  assert.equal(D.jumps(s),undefined);
  s.frame=0;D.record(s);
  assert.equal(D.jumps(s),undefined);
});

test('Uncommanded rises, removed actors, skipped history and concealed contacts leave no free step',()=>{
  for(const kind of ['lift','hidden','reserve','gap']){
    const a=arena(),{s,D}=a;
    if(kind==='hidden')s.a.buffs.cloak={t:100};
    if(kind==='lift'){s.a.vy=-12.6;s.a.onGround=false;}
    step(a,[{jump:kind!=='lift'},{}]);
    if(kind==='lift'||kind==='hidden')assert.equal(D.jumps(s),undefined);
    if(kind==='reserve')s.a={...s.a};
    if(kind==='gap')s.frame++;
    step(a,[],33);
    assert.equal(D.jumps(s),undefined);
    assert.equal(D.landings(s),undefined);
  }
});

test('Frozen simulation Y follows the visible round-end fall once, without changing actor state',()=>{
  const calls=[];
  const a=arena({CQC_RITUELS_MATCH:{fallY(p,t){calls.push(t);return t===4?568:p.y;}}});
  step(a,[{jump:true},{}]);step(a,[],7);
  const {s,D}=a,y=s.a.y;s.phase='roundEnd';s.phaseT=90;
  for(let i=1;i<=9;i++){step(a);D.record(s);assert.equal(s.a.y,y);}
  assert.deepEqual(calls,[1,2,3,4]);
  assert.equal(D.jumps(s).filter(e=>!e.lift).length,1);
  assert.equal(D.jumps(s).at(-1).time,12);
});

test('Projected sole spacing follows costumes, actual direction, rolling gear and native chassis',()=>{
  function supports(rig,face){
    const a=arena(),{s,D,host}=a,p=face>0?s.a:s.b;
    host.CQC_APPUIS=new Map([[p.f.uid+':original',{rect:[0,0,200,200],rig}]]);
    host.CQC_COMBAT_SPRITES={getEntry:()=>({displayHeight:200,facing:1})};
    step(a,face>0?[{jump:true},{}]:[{}, {jump:true}]);
    return D.jumps(s)[0];
  }
  const rig=[20,0,0,0,0,null,{metal:{legs:[{step:[0,0,70]},{step:[0,0,150],axles:[{}]}]}}];
  for(const face of [-1,1]){
    const e=supports(rig,face);
    assert.equal(e.rolling,true);assert.equal(e.mechanical,true);
    assert.ok(Math.abs((e.right-e.left)-80*1.12)<1e-6);
    assert.ok(Math.abs((e.right+e.left)*.5-e.x-face*11.2)<1e-6);
  }
  const a=arena(),{s,D,host}=a;
  a.E.step(s,[{jump:true},{}]);
  host.CQC_PASS19_VERSUS_SPATIAL={machineBounds:p=>({machine:'pod',left:p.x-240,right:p.x+240}),
    transformBox:(_,b)=>b,contactBox:(_,b)=>b};
  host.CQC_PASS18_MACHINE_DATA={states:{pod:{kind:'pod'}}};
  D.record(s);
  const e=D.jumps(s)[0];
  assert.ok(e.hovering&&e.mechanical&&e.right-e.left>125);
});

test('An idle contour can locate asymmetric soles without a previous render or a walking rig',()=>{
  const a=arena(),{s,host,D}=a;
  const frame={rect:[0,0,200,200],pivot:[.5,1],
    clipPolygon:[[.10,.1],[.85,.1],[.85,1],[.65,1],[.65,.85],[.20,.85],[.20,1],[.10,1]]};
  host.CQC_COMBAT_SPRITES={getEntry:()=>({displayHeight:200,facing:1,actions:{idle:{frames:[frame]}}})};
  step(a,[{jump:true},{jump:true}]);
  for(const e of D.jumps(s)){
    const pos=e.actor.face===1;
    assert.ok(Math.abs((e.left-e.x)-(pos?-70:-50)*1.12)<1e-6);
    assert.ok(Math.abs((e.right-e.x)-(pos?50:70)*1.12)<1e-6);
  }
});

test('Both pressure fronts and falling grains stay above ground on wet, soft, hard and virtual stages',()=>{
  const palettes=new Set();
  for(const id of ['tanker_deck','jungle','snow','warehouse','training_grid','flower_field']){
    const a=arena(),{s,D,host}=a;
    s.stage={id,wet:id==='tanker_deck',weather:id==='flower_field'?'petals':'none'};
    step(a,[{jump:true},{}]);
    const initial=paths(a);
    palettes.add(initial.map(e=>e.color).join('/'));
    if(id==='tanker_deck'){
      host.CQC_OPTIQUE_OPTIONS={get:()=>({weather:false})};
      assert.notDeepEqual(paths(a),initial);delete host.CQC_OPTIQUE_OPTIONS;
    }
    for(let i=1;i<=56;i++){
      const camera=view([.21,.69,1,1.3][i%4]);
      const full=paths(a,camera),quiet=paths(a,{...camera,noFlash:true});
      assert.ok(full.length<=18&&quiet.length<=full.length);
      for(const path of quiet)assert.ok(path.alpha<=.27);
      for(const path of full)for(const [x,y] of path.vertices){
        assert.ok(Number.isFinite(x+y));assert.ok(y<=568);
      }
      if(i===34)assert.ok(full.length>0&&D.jumps(s)?.length===1);
      step(a);
    }
  }
  assert.equal(palettes.size,6);
});

test('Wet contact rings stay in world space and leave the walking wake to actual steps',()=>{
  const a=arena(),{s,M,D}=a;
  const lens=view(.68),settings={spray:true,weather:true},scene={wet:true,weather:'none'};
  const c=new Proxy({},{get:(_,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  const waves=(opts=settings,v=lens)=>M.puddles(c,scene,{state:s,view:v},opts)?.rings;
  const wake=()=>M.paint(c,{x:550,y:568,height:200,state:s,view:lens,actor:s.a},scene,settings);
  step(a,[{jump:true,right:true},{}]);step(a,[{right:true},{}],32);
  assert.equal(wake(),undefined);
  step(a,[{right:true},{}]);
  const e=D.jumps(s)[0];
  assert.equal(wake(),undefined);
  assert.equal(waves().length,2);
  assert.equal(waves({...settings,quality:2}).length,2);
  assert.equal(waves({...settings,quality:2},view(.21)).length,1);
  assert.equal(waves({...settings,spray:false}).length,0);
  assert.equal(waves({...settings,weather:false}),undefined);
  assert.equal(waves(settings,{...lens,reducedMotion:true}).length,0);
  step(a,[{right:true},{}],6);
  assert.equal(waves()[0].x,lens.toX(e.left));assert.equal(waves()[1].x,lens.toX(e.right));
  const rects=[];
  const ctx={save(){},restore(){},fillRect(x,y,w,h){rects.push(y+h);}};
  const foot=wake();assert.ok(foot);
  for(let frame=0;frame<19;frame++)M.emit(ctx,{...foot,frame});
  assert.ok(rects.length>0&&rects.every(y=>y<=568));
});

test('A composite footprint uses the two grounded pads and excludes the elevated gear and weapon',()=>{
  let reads=0;
  const raw={id:'drive',parts:[
    {id:'near_foot',left:18,width:24,bottom:200},
    {id:'far_foot_other',left:80,width:40,bottom:196},
    {id:'rear_wheel',left:164,width:62,bottom:140},
    {id:'tool',left:220,width:175,bottom:200}
  ]};
  const a=arena({
    CQC_MACHINE_PARTS_CATALOG:{machines:[raw]},
    CQC_MACHINE_PARTS:{normalizeCatalog({machines}){reads++;return new Map(machines.map(m=>[m.id,m]));}},
    CQC_PASS28_MACHINE_GEOMETRY:{bounds:rig=>rig.paintOrder[0]},
    CQC_PASS18_MACHINES:{bounds:()=>({left:0,width:400,bottom:200,height:200})},
    CQC_PASS19_WORLD_SCALE:{height:()=>({pixels:200})}
  });
  const {s,E,D,host}=a;
  E.step(s,[{jump:true},{jump:true}]);
  host.CQC_PASS19_VERSUS_SPATIAL={machineBounds:p=>({machine:raw.id,left:p.x-224,right:p.x+224})};
  D.record(s);
  for(const e of D.jumps(s)){
    assert.equal(e.rolling,false);
    assert.ok(Math.abs(e.x-e.left-170*1.12)<1e-6);
    assert.ok(Math.abs(e.x-e.right-100*1.12)<1e-6);
  }
  assert.equal(reads,1);
});

test('A real hit during a free jump ends in a single knockdown, with no second landing',()=>{
  for(const side of [0,1]){
    const a=arena(),{s,D}=a;
    const target=side?s.b:s.a,opponent=side?s.a:s.b;
    s.a.x=570;s.b.x=635;
    opponent.f.combat.moves.heavy.launch=-9;
    const events=[];
    for(let i=1;i<=75;i++){
      const cmd={jump:i===1},attack={slot:i===1?'heavy':null};
      step(a,side?[attack,cmd]:[cmd,attack]);
      for(const e of D.jumps(s)||[])if(e.time===i)events.push(e.lift?'takeoff':'landing');
      for(const e of D.landings(s)||[])if(e.time===i){
        assert.ok(target.onGround);assert.equal(e.x,target.x);events.push(e.kind);
      }
    }
    assert.ok(target.lastHit>1&&target.lastHit<34);
    assert.deepEqual(events,['takeoff','drop']);
  }
});
