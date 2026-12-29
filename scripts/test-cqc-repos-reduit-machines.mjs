import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Load the native rigs in Versus order. No image decoder or DOM is needed
// to check the world motion of their final, parented sockets.
const root=new URL('../public/cqc/',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const env=vm.createContext({console,crypto,URL,TextEncoder,TextDecoder,Uint8Array,
  AbortController,setTimeout,clearTimeout,queueMicrotask});
env.window=env;
const html=read('modules/unified-versus-v055.html');
let installing=false;
for(const [,file]of html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)){
  if(file==='cqc-machine-parts-renderer-v1.js')installing=true;
  if(!installing)continue;
  if(file==='cqc-pass18-machine-bridge.js')env.module={exports:{}};
  vm.runInContext(read('src/'+file),env,{filename:file});
  if(file==='cqc-pass18-machine-bridge.js')break;
}
const actors=env.module.exports.createBridge({disableLifecycleListeners:true});
const parts=env.CQC_MACHINE_PARTS,catalog=parts.normalizeCatalog(env.CQC_MACHINE_PARTS_CATALOG);
test('La préférence du profil calme le repos des machines sans changer les ordres',()=>{
  let enabled=true;
  env.CQC_COMBAT_SPRITES={strideEnabled:()=>enabled};
  const uids=actors.status().playableUIDs;
  assert.ok(uids.includes('archive__virgil_at9')&&uids.includes('completion__gekko_mgs4'));
  for(const uid of uids)for(const face of [-1,1]){
    const def=catalog.get(actors.physical(uid,face));
    const read=(frame,extra={})=>actors.inspectPlayablePose({uid},face,1.12,{frame,...extra});
    enabled=false;
    const still=read(42);
    assert.ok(still.reducedMotion,uid);
    assert.deepEqual(parts.pose(def,still),parts.pose(def,read(0)),uid);
    for(const input of [{walk:true},{attack:true},{guard:true},{hit:true},
      {machineAim:{targetRig:[210,-90]}},{animationActive:true},{cueLevel:.85}]){
      enabled=true;
      const full=read(42,input);
      enabled=false;
      assert.deepEqual(read(42,input),full,uid);
    }
  }
});

test('Le corps de Cunningham et son plancher gardent la même altitude',()=>{
  const uid='core__cunningham';
  let enabled=true;
  const samples=[];
  const ctx=new Proxy({translate(_x,y){samples.push(y)}},{get:(target,key)=>target[key]||(()=>{})});
  env.CQC_COMBAT_SPRITES={has:()=>true,status:()=>({ready:true}),draw(){},strideEnabled:()=>enabled};
  const registry={ready:()=>true,status:()=>({state:'ready'}),draw:()=>true};
  const bridge=env.module.exports.createBridge({registry,disableLifecycleListeners:true});
  function altitude(frame,overrides){
    samples.length=0;
    assert.equal(bridge.drawPlayable(ctx,{uid},240,568,1,1.12,{frame,...overrides}),true);
    return samples[1];
  }
  assert.notEqual(altitude(24),altitude(0));
  assert.equal(altitude(24,{reducedMotion:true}),altitude(0));
  enabled=false;
  assert.equal(altitude(24),altitude(0));
});

test('Fenrir garde son temps et sa cible quand le roulis est désactivé sur le même pas',()=>{
  let enabled=true,opponent;
  const box=vm.createContext({document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture')},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows},
    CQC_COMBAT_SPRITES:{strideEnabled:()=>enabled},__CQC053Versus:{getState:()=>({b:opponent})}});
  for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-machines-signaux.js',
    ...['admission','controller','data','native'].map(key=>'cqc-pass40-fenrir-'+key+'-v1.js')]){
    vm.runInContext(read('src/'+file),box,{filename:file});
  }
  const native=box.CQC_PASS40_FENRIR_CANDIDATE;
  for(const face of [-1,1]){
    const actor={slot:0,x:420,y:568,vx:0,onGround:true};
    opponent={x:420+face*275,y:485};
    const read=(frame,extra={})=>native.sample('player-'+face,face,{frame,...extra},actor);
    enabled=true;
    const origin=read(0),full=read(14);
    assert.notDeepEqual(origin.parts.get('hull').position,full.parts.get('hull').position);
    enabled=false;
    const still=read(14);
    assert.equal(still.time,14/60);
    assert.deepEqual(still.muzzle,origin.muzzle);
    for(const id of ['head','neck','hull'])assert.deepEqual(still.parts.get(id),origin.parts.get(id));
    opponent.y=268;
    const aim=read(34);
    assert.equal(aim.time,34/60);
    assert.notEqual(aim.gunAim,still.gunAim);
    assert.ok(aim.feet.every((v,i)=>v.contact&&v.foot[0]===origin.feet[i].foot[0]));
    enabled=true;
    const controls={attack:true,animationActive:true,moveKind:'projectile'};
    const shot=read(35,controls);
    assert.deepEqual(read(35,{...controls,reducedMotion:true}).muzzle,shot.muzzle);
    assert.deepEqual(read(36,{reducedMotion:true}).parts.get('neck'),origin.parts.get('neck'));
  }
});
