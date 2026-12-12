import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const read = file=>readFileSync(new URL('../'+file,import.meta.url));
const parse = file=>JSON.parse(read(file));
const doc='docs/cqc-reprise/2026-12-12/scale/';
const cqc='public/cqc/', vb='originals/veilbreak/';
const d=parse(cqc+'data/veilbreak-content.json');
const shapes=parse(doc+'qa/alpha-bounds.json');
const hash=file=>createHash('sha256').update(read(file)).digest('hex');
const foes=[...d.bosses,...d.enemies], machines=foes.filter(f=>f.visual.kind==='machine');
const host=vm.createContext({});
for(const lib of ['src/cqc-p74-tag-team.js',vb+'battle-space.js','src/cqc-pass8-combat-engine.js',vb+'battle-fx.js',vb+'stage-layers.js']){
  vm.runInContext(read(cqc+lib).toString(),host,{filename:lib});
}
const engine=host.CQCCombat048Pass8, space=host.VeilbreakSpace, adapter=host.CQC_PASS19_VERSUS_SPATIAL;
const near=(a,b,info)=>assert.ok(Math.abs(a-b)<1e-6,(info||'')+' '+a+' != '+b);
const dimensions=(f,side)=>({[side+':'+f.id]:shapes[f.id]});
function match(a,b,opts={}){
  return engine.create(a,b,{training:true,autoheal:false,seed:517,veilbreakBounds:{...dimensions(a,0),...dimensions(b,1)},...opts});
}
function inFrame(p){
  const px=space.shape(p).zoom,b=space.visible(p,engine.box(p));
  assert.ok(b.x*px>=-.01 && (b.x+b.w)*px<=1280.01,p.f.name+' lateral clearance');
  assert.ok((b.y-568)*px+568>=105,p.f.name+' top clearance');
}
test('real alpha extents drive a single metre scale for all 40 opponents on either side',()=>{
  assert.equal(machines.length,19);
  for(const f of [...d.fighters,...foes])assert.equal(hash(cqc+f.sprite),shapes[f.id].sha256);
  for(const foe of foes)for(const slot of [0,1]){
    const lead=d.fighters[0],state=slot?match(lead,foe):match(foe,lead);
    const p=slot?state.b:state.a,hero=slot?state.a:state.b;
    const rect=space.visible(p,engine.box(p)), base=space.visible(hero,engine.box(hero));
    near(rect.h/base.h,foe.loreHeightMeters/1.78,foe.id);
    near(rect.w/rect.h,shapes[foe.id].w/shapes[foe.id].h);
    near(rect.y+rect.h+space.shape(p).lift,568);
    inFrame(p); inFrame(hero);
    assert.ok(Math.abs(hero.x-p.x)>space.shape(p).radius+space.shape(hero).radius);
    const v=space.view(state);
    if(foe.id==='vb_boss_drydock_goliath'){
      near(rect.w*v.zoom,806);assert.ok(rect.h*v.zoom>400);
    }
    for(const edge of [-1e6,1e6]){p.x=adapter.clampActor(state,p,edge);inFrame(p);}
    engine.reset(state);near(space.view(state).zoom,v.zoom);
  }
});
test('touching a stationary practice machine cannot pull it along or move the camera',()=>{
  for(const f of machines)for(const slot of [0,1]){
    const state=slot?match(d.fighters[0],f):match(f,d.fighters[0]);
    const target=slot?state.b:state.a,player=slot?state.a:state.b;
    const {zoom}=space.view(state), x=target.x, body=engine.box(target);
    const approach={...engine.empty(),right:slot===1,left:slot===0};
    for(let i=0;i<610;i++){
      const idle={...engine.empty(),down:!!(i%2)};
      engine.step(state,slot?[approach,idle]:[idle,approach]);
      near(target.x,x,f.name);near(space.view(state).zoom,zoom);
      near(engine.box(target).h,body.h);inFrame(target);
    }
    near(Math.abs(target.x-player.x),space.shape(target).radius+33,f.name);
    const advance=player.x;
    engine.step(state,slot?[{left:true},{}]:[{}, {right:true}]);
    assert.ok(Math.abs(player.x-advance)>0);near(target.x,x);
  }
});
test('all nineteen hulls and their rivals can exchange real close-range attacks',()=>{
  for(const f of machines)for(const attackingMachine of [false,true]){
    const state=match(d.fighters[0],f);
    state.a.x=state.b.x-space.shape(state.b).radius-39;
    const attacker=attackingMachine?state.b:state.a;
    const target=attackingMachine?state.a:state.b;
    assert.ok(engine.start(state,attacker,'light'));
    for(let i=0;i<attacker.f.combat.moves.light.startup+2;i++)engine.step(state);
    assert.ok(target.life<10000,f.id+' '+attacker.f.name);
  }
});
test('Goliath contact sparks stay at the original point through recoil',()=>{
  const s=match(d.fighters[0],d.bosses[14]);
  const x=s.b.x-space.shape(s.b).radius;
  s.a.x=x-40;
  const fx=host.VeilbreakFX;
  engine.start(s,s.a,'light');
  let seen=0;
  for(let i=0;i<25;i++){
    engine.step(s);fx.recordContacts(s,[s.a,s.b]);
    if(!s.fx.some(f=>f.kind==='hit' && f.max-f.t<12))continue;
    const points=[];
    const canvas=new Proxy({translate:(a,b)=>points.push([a,b]),createRadialGradient:()=>({addColorStop(){}})},
      {get:(target,key)=>target[key]||(()=>{})});
    fx.impacts(canvas,s);
    near(points[0][0],x);
    seen++;
  }
  assert.ok(seen>=10);
  assert.ok(s.b.x>x+space.shape(s.b).radius);
});
test('hand-off and resets keep the wide view even when a boss is in reserve',()=>{
  const [a,b,c]=d.fighters,giant=d.bosses[14];
  const s=match(a,b,{teams:[[a,c],[b,giant]],veilbreakBounds:{...dimensions(a,0),...dimensions(b,1),...dimensions(c,0),...dimensions(giant,1)}});
  const zoom=space.view(s).zoom;assert.ok(zoom<.3);
  engine.step(s,[engine.empty(),{...engine.empty(),teamAction:'tag'}]);
  for(let i=0;i<60;i++)engine.step(s);
  assert.equal(s.b.f.id,giant.id);
  near(space.view(s).zoom,zoom);inFrame(s.b);
  engine.reset(s);near(space.view(s).zoom,zoom);
});
test('20 reviewed alternatives and 10 base poses preserve the owner and foot pivot',()=>{
  const poses=['extraction','slot3'].flatMap(dir=>parse(doc+dir+'/admission.json').assets);
  assert.equal(poses.length,20);
  assert.equal(new Set(poses.map(p=>p.sha256)).size,20);
  for(const f of d.fighters){
    const base=f.costumes[0];
    assert.equal(base.sprite,f.sprite);assert.equal(base.artStatus,'service_base_pose');
    for(const c of f.costumes.slice(1,3)){
      const record=poses.find(v=>v.actorId===f.id&&v.id===c.id);
      assert.equal(c.sprite,record.path);assert.equal(c.mechanicalChange,false);
      assert.equal(hash(cqc+c.sprite),record.sha256);assert.equal(c.artStatus,'generated_static_costume');
      assert.deepEqual(c.bounds,record.metrics.alphaBounds24);assert.deepEqual(base.bounds,record.referenceMetrics.alphaBounds24);
      near(c.pivot,record.metrics.pivotXInBounds);near(base.pivot,record.referenceMetrics.pivotXInBounds);
      const [, ,w,h]=record.metrics.alphaBounds24;
      const shape=space.measure(f,{w,h,pivot:c.pivot});
      near(shape.h,230);near(shape.radius,39);
      assert.ok(Math.max(c.pivot,1-c.pivot)*shape.w<112);
    }
  }
});
test('independent scene planes have a supported drawing order, fixed support and bounded motion',async()=>{
  const L=host.VeilbreakLayers, refs=new Set();
  for(const scene of d.stages){
    const plan=L.plan(scene);
    assert.ok(plan,scene.id);
    assert.equal(plan.length,5);assert.equal(plan[0].role,'far');assert.equal(plan[4].role,'front');
    for(const row of plan){
      assert.ok(row.asset.endsWith('/'+scene.id+'/'+row.role+'.png'));
      const png=read(cqc+row.asset);
      assert.equal(png.readUInt32BE(),0x89504e47);
      assert.ok(png.readUInt32BE(16)>=1280);
      if(row.role!=='far')assert.equal(png[25],6);
      const digest=hash(cqc+row.asset);assert.ok(!refs.has(digest));refs.add(digest);
      for(const frame of [0,40,360,600,10800]){
        near(L.offset(row,frame,true),0);
        const delta=L.offset(row,frame,false);
        if(row.role==='floor')near(delta,0);
        const {x,width}=row.render;
        if(['far','floor','front'].includes(row.role)){
          assert.ok(x+delta<=.01&&x+width+delta>=1279.99,row.asset);
        }else{
          // Isolated structures and ferries are deliberately inset within the scene.
          assert.ok(x+delta<1280&&x+width+delta>0,row.asset);
        }
      }
    }
    assert.equal(await L.load(scene,async path=>{if(path.endsWith('/back.png'))throw Error('offline');return {image:{}};}),null);
  }
  assert.equal(refs.size,d.production.generatedArtCounts.parallaxLayers);
  assert.equal(refs.size,100);
});
test('dossier emblems never replace gameplay flight art or the recorded concept dispositions',()=>{
  const emblems=parse(doc+'emblems/emblems.json').assets;
  assert.equal(emblems.length,3);
  for(const e of emblems){
    const proj=d.projectiles.find(p=>p.id===e.id);
    assert.equal(hash(cqc+proj.dossierEmblem.asset),e.sha256);
    assert.equal(proj.dossierEmblem.title,e.title);
    assert.notEqual(proj.asset,proj.dossierEmblem.asset);
    assert.equal(proj.objectConcept.generationResult.imageReturned,false);
  }
});
