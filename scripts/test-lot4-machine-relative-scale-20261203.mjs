import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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
