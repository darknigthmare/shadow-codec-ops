import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root=new URL('../public/cqc/',import.meta.url);
const source=await readFile(new URL('src/cqc-lot4-machine-prototypes-20261203.js',root),'utf8');
async function context(){const box=vm.createContext({console});for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-pass28-machine-geometry.js'])vm.runInContext(await readFile(new URL('src/'+file,root),'utf8'),box);vm.runInContext(source,box);return box;}
const plain=x=>JSON.parse(JSON.stringify(x));
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);

test('two distinct editions append once without modifying existing definitions or source PNGs',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203;
 box.window=box;vm.runInContext(await readFile(new URL('src/cqc-machine-parts-catalog-v1.js',root),'utf8'),box);
 const before={schema:'cqc.machine-parts/1',machines:plain(box.CQC_MACHINE_PARTS_CATALOG.machines.slice(0,1))};const frozen=JSON.stringify(before),first=api.apply(before).catalog,second=api.apply(first).catalog;
 assert.equal(JSON.stringify(before),frozen);assert.deepEqual(plain(first),plain(second));assert.deepEqual(plain(first.machines.filter(m=>m.lot4NativeVariant).map(m=>m.id)),['ray_mgs2_prototype_ps2_2001','rex_tts_gc_2004']);
 assert.deepEqual(plain(first.machines[0]),plain(before.machines[0]));
 const names=new Set();for(const m of first.machines.filter(m=>m.lot4NativeVariant)){assert.equal(m.parts.length,14);for(const s of m.sources){names.add(s.file);const bytes=await readFile(new URL(s.file,root));assert.equal(bytes.length,s.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),s.sha256);assert.equal(bytes.readUInt32BE(16),s.width);assert.equal(bytes.readUInt32BE(20),s.height);assert.ok(s.width<3840);}}
 assert.equal(names.size,7);assert.equal(api.audit.nativeUHD,false);assert.equal(api.audit.absolute1to1Certified,false);
});

test('native attachment pivots remain at their parent sockets through aim, stomp and tail motion',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203,parts=box.CQC_MACHINE_PARTS,geometry=box.CQC_PASS28_MACHINE_GEOMETRY;
 const catalog=api.apply({schema:'cqc.machine-parts/1',machines:[]}).catalog,definitions=parts.normalizeCatalog(catalog);
 for(const m of catalog.machines)for(const [frame,channels]of [[0,{}],[75,{weaponAimDegrees:14,jawOpen:.8,nearLift:18,farLift:0}],[125,{weaponAimDegrees:-12,nearLift:0,farLift:19}]]){
  const state=api.presentationPose(m.id,{origin:[0,0],frame,channels,flags:{},reducedMotion:false}),poses=parts.pose(definitions.get(m.id),state);
  for(const p of m.parts.filter(p=>p.parent)){
   const parent=m.parts.find(row=>row.id===p.parent),a=geometry.point(poses.get(parent.id),parent.rect,p.lot4ParentSocketNativeXY),b=geometry.point(poses.get(p.id),p.rect,p.lot4NativePivot);close(a.x,b.x);close(a.y,b.y);
  }
 }
});

test('explicit stomps lift one real foot without horizontal sliding or moving the support foot',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203,parts=box.CQC_MACHINE_PARTS,geometry=box.CQC_PASS28_MACHINE_GEOMETRY;
 const catalog=api.apply({schema:'cqc.machine-parts/1',machines:[]}).catalog,defs=parts.normalizeCatalog(catalog);
 for(const m of catalog.machines){
  const point=(side,lift)=>{const pose=api.presentationPose(m.id,{origin:[0,0],frame:40,channels:{nearLift:lift},flags:{},reducedMotion:true}),ps=parts.pose(defs.get(m.id),pose),foot=m.parts.find(p=>p.id===side+'_foot'),lower=m.parts.find(p=>p.id===side+'_lower');return foot?{x:ps.get(foot.id).matrix[4],y:ps.get(foot.id).matrix[5]}:geometry.point(ps.get(lower.id),lower.rect,side==='near'?[270,995]:[1273,985]);};
  const n=point('near',0),raised=point('near',18),f=point('far',0),support=point('far',18);close(n.x,raised.x);close(n.y-18,raised.y);close(f.x,support.x);close(f.y,support.y);
 }
});

test('three RAY tail links articulate independently from the owner clock and player proximity cannot drag the rig',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203,id='ray_mgs2_prototype_ps2_2001';
 const pose=frame=>api.presentationPose(id,{origin:[0,0],frame,channels:{},flags:{},reducedMotion:false});
 const a=pose(15),b=pose(65);for(let n=0;n<3;n++)assert.notEqual(a.channels['lot4Tail'+n],b.channels['lot4Tail'+n]);
 const given={origin:[0,0],frame:120,channels:{nearLift:12},flags:{},reducedMotion:false},saved=JSON.stringify(given);
 assert.deepEqual(plain(api.presentationPose(id,given,{player:{x:58}})),plain(api.presentationPose(id,given,{player:{x:1220}})));assert.equal(JSON.stringify(given),saved);
 const reduced=api.presentationPose(id,{...given,reducedMotion:true});assert.equal(reduced.channels.lot4Tail0,0);assert.notEqual(reduced.channels.lot4NearUpper,0);
});

test('Arsenal additions preserve source simulation budgets and do not invent Core or Versus profiles',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203;const data={machines:[{id:'raymass',hp:10000,time:180,parts:[{hp:3000},{hp:7000}]},{id:'rex',hp:12000,time:180,parts:[{hp:4000},{hp:8000,requires:[0]}]}],counts:{machines:2}};
 const before=JSON.stringify(data.machines),receipt=api.appendArsenal(data);assert.equal(receipt.added,2);assert.equal(api.appendArsenal(data).added,0);assert.equal(JSON.stringify(data.machines.slice(0,2)),before);
 for(const [id,base]of [['ray_mgs2_prototype','raymass'],['rex_tts','rex']]){const d=data.machines.find(d=>d.id===id),s=data.machines.find(d=>d.id===base);assert.equal(d.hp,s.hp);assert.equal(d.time,s.time);assert.deepEqual(plain(d.parts),plain(s.parts));assert.equal(d.canonicalCombatReproduction,false);assert.ok(api.patterns({def:d}).every(row=>row.sources.every(i=>i<d.parts.length)));}
 assert.equal(box.CQC_PASS19_ROSTER_ADDITIONS,undefined);assert.equal(box.CQC,undefined);
});

test('stomp warning contact uses the true native foot in the owner world basis and stays fixed when player approaches',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203;
 const basis=[1.6,0,0,1.6,950,598];box.CQC_PASS18_MACHINES={arsenalGeometry:()=>({basis})};
 for(const id of ['ray_mgs2_prototype','rex_tts'])for(const side of [0,1]){
  const event={kind:'stomp',sources:[side]},a=api.stompPoint({def:{id},tick:100,player:{x:58}},event),b=api.stompPoint({def:{id},tick:100,player:{x:1220}},event);
  assert.deepEqual(plain(a),plain(b));assert.equal(a.part,(side?'far':'near')+(id==='rex_tts'?'_foot':'_lower'));assert.ok(a.sourceNativeXY.every(Number.isFinite));assert.notEqual(a.x,58);assert.notEqual(a.x,1220);
 }
 assert.equal(api.stompPoint({def:{id:'rex'}},{kind:'stomp',sources:[1]}),null);assert.equal(api.stompPoint({def:{id:'rex_tts'}},{kind:'beam',sources:[1]}),null);
});

test('REX opening selects an independently drawn native open view and never rolls the carapace sideways',async()=>{
 const box=await context(),api=box.CQC_LOT4_MACHINE_PROTOTYPES_20261203,parts=box.CQC_MACHINE_PARTS,id='rex_tts_gc_2004',catalog=api.apply({schema:'cqc.machine-parts/1',machines:[]}).catalog,definition=parts.normalizeCatalog(catalog).get(id);
 const closed=parts.pose(definition,api.presentationPose(id,{origin:[0,0],frame:75,channels:{},flags:{}}));
 const opened=parts.pose(definition,api.presentationPose(id,{origin:[0,0],frame:75,channels:{weaponAimDegrees:-12},flags:{part0Destroyed:true}}));
 assert.equal(closed.get('cockpit_lid').visible,true);assert.equal(closed.get('cockpit_open').visible,false);assert.equal(opened.get('cockpit_lid').visible,false);assert.equal(opened.get('lower_jaw').visible,false);assert.equal(opened.get('cockpit_open').visible,true);assert.equal(opened.get('cockpit_open').source,'rex-open');close(opened.get('cockpit_open').matrix[1],0);close(opened.get('cockpit_open').matrix[2],0);assert.equal(api.targetParts.rex_tts[1].part,'cockpit_open');
});
