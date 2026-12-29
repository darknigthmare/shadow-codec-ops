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
const scripts=['cqc-cadence.js','cqc-envol.js','cqc-envol-machines.js'];
for(const file of scripts)vm.runInContext(read('src/'+file),env,{filename:file});
const jump=(frame,extra={})=>Object.freeze({frame,time:frame/60,airVelocity:.72*frame-12.6,airSpeed:12.6,
  walk:true,jump:true,nativeSpriteMotion:{worldX:145+frame*4,velocityX:4,nativeWorldScale:1.12},...extra});
const get=(uid,face,p)=>actors.inspectPlayablePose({uid},face,1.12,p);
const signature=(p,view)=>JSON.stringify([p.signal,...Array.from(view,([id,v])=>[id,v.matrix,v.visible,v.opacity])]);
const uids=actors.status().playableUIDs;
const rotor='pass19__hammerhead_mgr';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

test('Les 23 montages communs suivent les 19 expositions du saut libre dans chaque vue',()=>{
  assert.equal(uids.length,23);
  assert.match(html,/src="\.\.\/src\/cqc-envol-machines\.js"/);
  for(const uid of uids)for(const face of [-1,1]){
    const def=catalog.get(actors.physical(uid,face)),poses=new Map();
    let previous;
    for(let i=1;i<=33;i++){
      const p=jump(i),q=get(uid,face,p);
      assert.equal(q.walk,false,uid);
      assert.equal(q.jump,true,uid);
      assert.equal(q.pass34LightMotion,undefined,uid);
      assert.equal(q.frame,i);
      const view=parts.pose(def,q),at=q.machineAir.m.at,key=signature(q,view);
      assert.equal(env.CQC_ENVOL.sample(uid,p,face).at,at);
      // Hammerhead keeps the native four-drawing rotor on its real clock.
      if(poses.has(at)&&uid!==rotor)assert.equal(key,poses.get(at),uid);
      poses.set(at,key);
      for(const [id,v]of view){
        const [a,b,c,d,x,y]=v.matrix;
        close(a*d-b*c,1);
        assert.ok(Number.isFinite(x+y),uid);
        if(previous){
          const last=previous.get(id).matrix;
          const angle=Math.atan2(b*last[0]-a*last[1],a*last[0]+b*last[1]);
          assert.ok(Math.abs(angle)<.34,uid+' '+id+' '+i);
        }
      }
      if(uid==='core__khamsin')assert.ok(q.pass28KhamsinGrip.reachable);
      previous=view;
    }
    assert.equal(new Set(poses.values()).size,19,uid);
  }
});

test('Les appuis ne dépendent ni du défilement horizontal ni de l’ordre de lecture',()=>{
  for(const uid of uids)for(const face of [-1,1]){
    const def=catalog.get(actors.physical(uid,face));
    const show=p=>{
      const q=get(uid,face,p);
      return signature(q,parts.pose(def,q));
    };
    const away=x=>({machineMotion:{source:'engine-versus-owner',travelX:x}});
    const original=show(jump(12,away(31)));
    show(jump(33,away(67)));
    assert.equal(show(jump(12,away(89))),original,uid);
    if(uid!==rotor)assert.equal(show(jump(12,{frame:72,time:1.2,...away(265)})),original,uid);
    const still=show(jump(31,{reducedMotion:true}));
    env.CQC_COMBAT_SPRITES={strideEnabled:()=>false};
    try{
      for(const i of [1,17,28,33])assert.equal(show(jump(i,{airVelocity:undefined,...away(i*9)})),still,uid);
    }finally{delete env.CQC_COMBAT_SPRITES;}
  }
});

test('Une commande, la garde, un impact ou la reprise au sol gardent la priorité',()=>{
  const uid='completion__gekko_mgs4';
  const air=env.CQC_ENVOL_MACHINES;
  assert.equal(air.take('non-joueur',jump(8),1),undefined);
  for(const flags of [{jump:false},{attack:true},{animationActive:true},{attacking:true},
     {versusMove:{}},{versusAttack:{}},{machineAim:{}},{moveSlot:'special'},{guard:true},
     {crouch:true},{block:true},{blockstun:1},{hit:true},{ko:true},{getup:true},{defeated:true},
     {ritual:{}},{cueLevel:0},{airVelocity:undefined},{action:'heavy'}]){
    const p=jump(12,flags);
    assert.equal(air.take(uid,p,1),undefined);
    assert.equal(get(uid,1,p).machineAir,undefined);
  }
});

test('Le plancher de Cunningham monte avec le corps pendant la compensation des armes',()=>{
  let body,platform;
  const actor={uid:'core__cunningham'},translations=[];
  const ctx=new Proxy({translate(_x,y){translations.push(y)}},{get:(target,key)=>target[key]||(()=>{})});
  const registry={ready:()=>true,status:()=>({state:'ready'}),draw:(_c,_id,q)=>{platform=q;return true;}};
  const bridge=env.module.exports.createBridge({registry,disableLifecycleListeners:true});
  env.CQC_COMBAT_SPRITES={has:()=>true,status:()=>({ready:true}),draw(...args){body=args.at(-1);},strideEnabled:()=>true};
  try{
    for(const face of [-1,1]){
      const aim=new Set(),height=new Set(),still=new Set();
      for(let i=1;i<=33;i++)for(const reducedMotion of [false,true]){
        translations.length=0;
        assert.ok(bridge.drawPlayable(ctx,actor,240,568,face,1.12,jump(i,{reducedMotion})));
        height.add(translations[1]);
        assert.equal(body.walk,false);
        assert.equal(body.jump,true);
        assert.equal(body.frame,i);
        assert.equal(platform.action,'jump');
        const c=platform.channels;
        (reducedMotion?still:aim).add([c.pass34CunninghamNearAim,c.pass34CunninghamFarAim].join());
      }
      assert.equal(height.size,1);
      assert.equal(aim.size,19);
      assert.equal(still.size,1);
    }
  }finally{delete env.CQC_COMBAT_SPRITES;}
});

test('Les quatre pattes de Fenrir quittent et retrouvent ensemble le sol, sans allonger les bielles',()=>{
  const box=vm.createContext({document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture')},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}});
  for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-machines-signaux.js',
    ...['admission','controller','data','native'].map(key=>'cqc-pass40-fenrir-'+key+'-v1.js'),...scripts]){
    vm.runInContext(read('src/'+file),box,{filename:file});
  }
  const native=box.CQC_PASS40_FENRIR_CANDIDATE;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const face of [-1,1]){
    const actor={slot:0,x:420,y:568,vx:4,onGround:false};
    const poses=new Set(),still=new Set();
    for(let i=1;i<=33;i++){
      actor.x+=4;
      actor.y=568-.36*i*(34-i);
      for(const reducedMotion of [false,true]){
        const p=native.sample('player-'+face,face,jump(i,{reducedMotion}),actor);
        assert.equal(p.time,i/60);
        assert.deepEqual(p.authoritativePosition,p.root);
        assert.equal(p.feet.length,4);
        const relative=[];
        for(const f of p.feet){
          assert.equal(f.contact,false);
          assert.equal(f.reachLimited,false);
          close(distance(f.hip,f.knee),f.l1);
          close(distance(f.knee,f.ankle),f.l2);
          relative.push(...f.foot.map((value,j)=>(value-p.root[j]).toFixed(6)));
        }
        (reducedMotion?still:poses).add(relative.join());
      }
    }
    assert.equal(poses.size,19);
    assert.equal(still.size,1);
    const landing=native.sample('player-'+face,face,{frame:34},{...actor,vx:0,y:568,onGround:true});
    assert.ok(landing.feet.every(f=>f.contact));
    const attack=jump(12,{animationActive:true,attack:true,moveKind:'projectile'});
    const shot=native.sample('player-'+face,face,attack,actor);
    const air=box.CQC_ENVOL_MACHINES;
    delete box.CQC_ENVOL_MACHINES;
    const original=native.sample('control-'+face,face,attack,actor);
    box.CQC_ENVOL_MACHINES=air;
    assert.deepEqual(shot.muzzle,original.muzzle);
    assert.deepEqual(shot.feet,original.feet);
  }
});
