import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const base=new URL('../public/cqc/',import.meta.url),read=file=>readFile(new URL(file,base),'utf8'),plain=v=>JSON.parse(JSON.stringify(v));
const provider='cqc-lot4-machine-prototypes-20261203.js';
const ids=['ray_mgs2_prototype_ps2_2001','rex_tts_gc_2004'];
const html=await read('modules/arsenal-files-v044.html');
async function runtime(include=true,mode='arsenal'){
 const page=mode==='chronicles'?await read('modules/chronicles-v056.html'):html;
 const location={href:'https://cqc.example.test/cqc/modules/arsenal-files-v044.html'},document={baseURI:location.href,readyState:'loading',addEventListener(){},querySelector(){return null;},querySelectorAll(){return[]},getElementById(){return null},documentElement:{classList:{contains:()=>false}},body:{classList:{contains:()=>false}}};
 const root=vm.createContext({console,URL,structuredClone,document,location,setTimeout,clearTimeout,fetch:()=>{throw Error('Scale physics must not require image decoding')}});root.window=root;
 for(const match of page.matchAll(/<script[^>]+src="([^"]+)"/g)){
  const file=match[1].replace(/^\.\.\//,'');if(include||!file.endsWith(provider))vm.runInContext(await read(file),root,{filename:file});
  if(mode==='arsenal'?file.endsWith('cqc-pass28-arsenal-presentation.js'):file.endsWith('cqc-pass26-mode-roster-links.js'))break;
 }
 const dataInline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.startsWith('const DATA = '));
 vm.runInContext(include?dataInline:dataInline.replace('window.CQC_LOT4_MACHINE_PROTOTYPES_20261203.appendArsenal(DATA);',''),root);
 const engine=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('root.ArsenalEngine=engine'));
 vm.runInContext(engine,root);root.defs=vm.runInContext('DATA.machines',root);return root;
}
const cameraView=v=>({zoom:v.zoom,centerX:v.centerX,tx:v.tx,ty:v.ty,floorY:v.floorY,worldFrame:v.worldFrame,cameraPolicy:v.cameraPolicy});
const finitePoint=p=>assert.ok(p&&Number.isFinite(p.x)&&Number.isFinite(p.y));

test('real Chronicles script order admits all66 rigs and leaves the64 historical definitions and calibrations identical',async()=>{
 const old=await runtime(false,'chronicles'),current=await runtime(true,'chronicles'),parts=current.CQC_MACHINE_PARTS;
 const oldDefs=old.CQC_MACHINE_PARTS.normalizeCatalog(old.CQC_MACHINE_PARTS_CATALOG),defs=parts.normalizeCatalog(current.CQC_MACHINE_PARTS_CATALOG);
 assert.equal(oldDefs.size,64);assert.equal(defs.size,66);
 for(const[id,m]of oldDefs){assert.deepEqual(plain(current.CQC_MACHINE_PARTS_CATALOG.machines.find(m=>m.id===id)),plain(old.CQC_MACHINE_PARTS_CATALOG.machines.find(m=>m.id===id)));
  const b=old.CQC_PASS28_MACHINE_GEOMETRY.bounds(m,old.CQC_MACHINE_PARTS);
  assert.deepEqual(plain(current.CQC_PASS36_MACHINE_SCALE.calibration(id,b)),plain(old.CQC_PASS36_MACHINE_SCALE.calibration(id,b)),id);
  assert.equal(current.CQC_LOT4_MACHINE_PROTOTYPES_20261203.relativeCalibration(id,b),null);
 }
 for(const id of ids){const b=current.CQC_PASS28_MACHINE_GEOMETRY.bounds(defs.get(id),parts),v=current.CQC_PASS36_MACHINE_SCALE.calibration(id,b);
  assert.ok(v.height/200>3.5,'same-edition local reference must visibly exceed the old1.7human fit');assert.equal(v.heightM,null);assert.equal(v.metric,null);assert.equal(v.dimensionSource.wholeMachineHeightMeasured,false);assert.equal(v.absolute1to1Certified,false);}
});

test('scale ignores animated bounds and all player positions; camera fits a neutral giant once without following its poses',async()=>{
 const root=await runtime(),api=root.CQC_LOT4_MACHINE_PROTOTYPES_20261203,parts=root.CQC_MACHINE_PARTS,defs=parts.normalizeCatalog(root.CQC_MACHINE_PARTS_CATALOG);
 for(const [engineID,rigID]of Object.entries(api.arsenalMappings)){
  const def=root.defs.find(m=>m.id===engineID),s=root.ArsenalEngine.create(def,{mode:'practice'}),neutral=root.CQC_PASS28_MACHINE_GEOMETRY.bounds(defs.get(rigID),parts),initial=api.relativeCalibration(rigID,neutral),geometry=root.CQC_PASS18_MACHINES.arsenalGeometry(s),view=cameraView(root.CQC_PASS28_ARSENAL_PRESENTATION.camera(s));
  assert.equal(geometry.metricUse,'same-edition-apparent-local-span');assert.equal(geometry.heightM,null);assert.equal(geometry.basis[0],geometry.basis[3]);assert.equal(geometry.basis[1],0);assert.equal(geometry.basis[2],0);assert.equal(geometry.bounds.bottom,598);
  for(const x of [58,1220])for(const open of [false,true]){
   s.player.x=x;s.tick=open?125:75;s.hp[0]=open?0:s.max[0];s.events=[{kind:'stomp',sources:[1],age:35,warn:20,active:30,recovery:18,x:600,y:598}];
   const animated=api.presentationPose(rigID,{origin:[0,0],frame:s.tick,channels:{nearLift:18,weaponAimDegrees:14,jawOpen:.8},flags:{part0Destroyed:open},reducedMotion:false}),animatedBounds=root.CQC_PASS28_MACHINE_GEOMETRY.bounds(defs.get(rigID),parts,animated);
   assert.deepEqual(plain(api.relativeCalibration(rigID,animatedBounds)),plain(initial));assert.deepEqual(plain(root.CQC_PASS18_MACHINES.arsenalGeometry(s)),plain(geometry));assert.deepEqual(plain(cameraView(root.CQC_PASS28_ARSENAL_PRESENTATION.camera(s))),plain(view));
   for(let i=0;i<def.parts.length;i++)finitePoint(root.CQC_PASS18_MACHINES.arsenalTargetPoint(s,i));
   const gun=root.CQC_PASS18_MACHINES.arsenalWeaponPoint(s,{kind:'beam',sources:[1]});finitePoint(gun);finitePoint(gun.base);finitePoint(gun.tip);
   const stomp=api.stompPoint(s,{kind:'stomp',sources:[1]});finitePoint(stomp);assert.ok(Math.abs(stomp.y-598)<32);
   const fresh={...s,boss:{...s.boss},player:{...s.player},hp:[...s.hp]};assert.deepEqual(plain(cameraView(root.CQC_PASS28_ARSENAL_PRESENTATION.camera(fresh))),plain(view),'first camera fit must ignore live animated silhouette');
  }
  assert.ok(view.zoom<1);assert.equal(view.cameraPolicy,'fixed-encounter-world');assert.equal(root.CQC_PASS28_ARSENAL_PRESENTATION.project({x:0,y:598},view).y,598);
 }
});

test('relative reference retains native same-edition frames and does not claim metre dimensions',async()=>{
 const report=JSON.parse(await readFile(new URL('../docs/cqc-reprise/2026-12-03/lot4/references/machines/scale/index.json',import.meta.url),'utf8'));
 assert.equal(report.canonicalMetricCertified,false);assert.equal(report.wholeMachineHeightMeasured,false);
 for(const r of report.records){const bytes=await readFile(new URL('../'+r.frame,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),r.frameSHA256);assert.equal(bytes.readUInt32BE(16),r.nativeImageSize[0]);assert.equal(bytes.readUInt32BE(20),r.nativeImageSize[1]);assert.equal(r.heightM,null);}
});

// Let the real collision code resolve hits, jumps, destruction and projectile
// expiry. The isolated event cannot be confused with damage from an AI follow-up.
function attack(engine,def,spec,x,choice='hold'){
 const s=engine.create(def,{mode:'combat'});
 s.player.x=x;s.tick=115;s.boss.clock=8888;
 engine.schedule(s,spec);
 const e=s.events[0],start=s.player.hp,boss=s.boss.x;
 assert.ok(e,def.id+' '+spec.kind);
 const lock=plain(e.aimTarget||[e.x,e.y]);
 if(choice==='hold'||choice==='disable'){
  e.age=e.warn-1;
  s.tick+=e.age;
 }
 if(choice==='disable')s.hp[spec.sources[0]]=0;
 let release;
 for(let tick=0;tick<800;tick++){
  const move=e.age>8&&e.age<e.warn+20?(choice==='left'?-1:choice==='right'?1:0):0;
  const jump=choice==='jump'&&e.age===e.warn-9||
   choice==='flight'&&s.bullets.some(b=>Math.hypot(b.x-s.player.x,b.y-s.player.y+78)<160);
  engine.step(s,{move,jump});
  if(e.age===e.warn)release=plain([e.from.x,e.from.y,e.x,e.y]);
  if(s.player.hp<start||(!s.events.length&&!s.bullets.length))break;
 }
 assert.equal(s.boss.x,boss,def.id+' support drift');
 if(e.aimTarget)assert.deepEqual(plain(e.aimTarget),lock,def.id+' moved the lock');
 if(choice==='disable'){
  assert.equal(s.bullets.length,0);
  assert.equal(s.events.length,0);
 }else assert.ok(release?.every(Number.isFinite),def.id+' invalid release');
 return {hit:s.player.hp<start,release,part:e.nativeSourcePart};
}

test('Arsenal attacks can hit, can be avoided and cannot fire from a disabled source',async()=>{
 const root=await runtime(),engine=root.ArsenalEngine,rows=[];
 const positions=[58,125,280,300,450,640,820,960,1100,1220];
 for(const def of root.defs){
  const patterns=engine.patterns(engine.create(def));
  for(const [index,spec]of patterns.entries()){
   const name=def.id+' #'+index+' '+spec.kind;
   const hits=positions.filter(x=>attack(engine,def,spec,x).hit);
   assert.ok(hits.length,name+' unreachable');
   const x=hits.includes(300)?300:hits[0];
   const still=attack(engine,def,spec,x);
   const escapes=[];
   for(const choice of ['right','left','jump','flight']){
    const evasion=attack(engine,def,spec,x,choice);
    assert.deepEqual(evasion.release,still.release,name+' moved after lock');
    if(!evasion.hit)escapes.push(choice);
   }
   assert.ok(escapes.length,name+' cannot be evaded');
   assert.equal(attack(engine,def,spec,x,'disable').hit,false,name+' ghost damage');
   rows.push({id:def.id,index,kind:spec.kind,part:still.part||null,hits,x,escapes});
  }
 }
 assert.equal(root.defs.length,35);
 assert.equal(rows.length,111);
 if(process.env.CQC_ARSENAL_REPORT)await writeFile(process.env.CQC_ARSENAL_REPORT,JSON.stringify({positions,rows}));
});

test('Starting position lies on the physical bore of the five corrected encounters',async()=>{
 const root=await runtime(),E=root.ArsenalEngine,R=root.CQC_PASS18_MACHINES;
 const slots={kodoque:[0,1,2],metalgeard:[0],gekko:[2],ray_mgs2_prototype:[0],rex_tts:[0,1]};
 for(const [id,indexes]of Object.entries(slots))for(const index of indexes){
  const s=E.create(root.defs.find(m=>m.id===id));
  s.boss.clock=8888;
  E.schedule(s,E.patterns(s)[index]);
  const e=s.events[0];
  for(let i=0;i<e.warn;i++)E.step(s);
  const a=R.arsenalWeaponPoint(s,e);
  assert.ok(a?.axisVisible,id+' hidden source');
  assert.ok(Math.hypot(a.x-e.from.x,a.y-e.from.y)<1e-6,id+' floating muzzle');
  assert.ok(Math.hypot(e.x-e.aimTarget[0],e.y-e.aimTarget[1])<.5,id+' offset from lock');
  assert.ok(Math.cos(a.angle)*(e.x-a.x)+Math.sin(a.angle)*(e.y-a.y)>0,id+' reversed');
  assert.ok(Math.abs(Math.cos(a.angle)*(e.y-a.y)-Math.sin(a.angle)*(e.x-a.x))<1e-6,id+' bent trajectory');
 }
});

test('Scout sockets, active tool poses and the three CQC launch-stand targets stay distinct',async()=>{
 const root=await runtime(),E=root.ArsenalEngine,R=root.CQC_PASS18_MACHINES,P=root.CQC_PASS28_ARSENAL_PRESENTATION;
 for(const def of root.defs)for(const mode of ['combat','practice']){
  const s=E.create(def,{mode});
  for(let i=0;i<def.parts.length;i++){
   const point=P.targetPoint(s,i);
   finitePoint(point);
   assert.ok(point.r>0);
   assert.deepEqual(plain(E.partPoint(s,i)),plain(point));
   if(def.id==='bic'&&i<3){
    assert.equal(R.arsenalTargetPoint(s,i),null,'stand is not a missile component');
    assert.equal(point.x,s.boss.x+def.parts[i].x);
    assert.equal(point.y,s.boss.y+def.parts[i].y);
   }
  }
  if(['mk2','mk3','dwarf_swarm'].includes(def.id)){
   const height=R.arsenalGeometry(s).bounds.height;
   assert.ok(height<200&&height>100);
  }
  if(def.id!=='mk2'&&def.id!=='mk3')continue;
  assert.equal(R.arsenalTargetPoint(s,0).part,def.id==='mk2'?'manipulator_cable_native':'camera');
  assert.equal(R.arsenalTargetPoint(s,1).part,'hull');
  E.schedule(s,E.patterns(s)[1]);
  const e=s.events[0];e.age=e.warn-1;E.step(s);
  assert.equal(R.arsenalTargetPoint(s,1).part,'manipulator_mount_native');
  assert.equal(R.arsenalWeaponPoint(s,e).part,'manipulator_near_finger_native');
  assert.equal(R.arsenalTargetPoint(s,0).part,def.id==='mk2'?'hull':'camera');
 }
});
