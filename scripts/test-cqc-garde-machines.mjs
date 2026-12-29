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
const {createBridge}=env.module.exports;
delete env.module;
const actors=createBridge({disableLifecycleListeners:true});
const {CQC_MACHINE_PARTS:parts}=env;
const catalog=parts.normalizeCatalog(env.CQC_MACHINE_PARTS_CATALOG);
for(const name of ['garde','pass16-core-sprites'])vm.runInContext(read('src/cqc-'+name+'.js'),env);
const G=env.CQC_GARDE;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

function exposures(face,command,length=20){
  const p={face,vx:0,x:420,y:568,onGround:true,life:100,block:command!=='duck',crouch:command!=='high'};
  const s={a:p,phase:'fight',frame:0,round:1};
  const shots=[],engine={onField:s=>[s.a]};
  for(let i=1;i<=length;i++){
    s.frame=i;
    const pose={frame:i,time:i/60,guard:p.block,crouch:p.crouch,face};
    G.versusStep(s,engine);G.versus(s,p,pose);
    shots.push(pose);
  }
  return shots;
}
const load=(uid,face,p)=>actors.inspectPlayablePose({uid},face,1.12,p);
const signature=(p,view)=>JSON.stringify([p.signal,...Array.from(view,([k,v])=>[k,v.matrix,v.visible,v.opacity])]);

test('Chacun des 23 assemblages distingue ses trois postures, sans altérer la portée des bielles',()=>{
  const roster=actors.status().playableUIDs;
  assert.equal(roster.length,23);
  for(const uid of roster)for(const face of [-1,1]){
    const id=actors.physical(uid,face),def=catalog.get(id);
    const origin=parts.pose(def,load(uid,face,{frame:0}));
    const sequences=[];
    for(const command of ['high','low','duck']){
      const track=[];
      for(const pose of exposures(face,command)){
        const q=load(uid,face,pose),view=parts.pose(def,q);
        assert.equal(q.shieldPose.face,face,uid);
        assert.notEqual(q.action,'walk');
        track.push(signature(q,view));
        for(const [name,v]of view){
          const [a,b,c,d,x,y]=v.matrix;
          close(a*d-b*c,1);
          assert.ok(Number.isFinite(x+y),uid);
          if(/^(near|far)_foot(_other)?$|^arm[01]_hand$/.test(name)){
            const ref=origin.get(name).matrix;
            assert.ok(Math.hypot(x-ref[4],y-ref[5])<1e-6,id+' '+name+' '+command+' '+pose.frame+' '+x+','+y+' vs '+ref[4]+','+ref[5]);
          }
        }
        if(q.pass34LightMotion)assert.ok(q.pass34LightMotion.legs.every(s=>s.stance&&!s.clamped),uid);
        if(q.pass28KhamsinGrip)assert.ok(q.pass28KhamsinGrip.reachable,uid);
      }
      assert.ok(new Set(track).size>=12,id+' '+command);
      sequences.push(track[9]);
    }
    assert.equal(new Set(sequences).size,3,id);
    const reduced=exposures(face,'high',2)[1];
    reduced.reducedMotion=true;
    assert.equal(load(uid,face,reduced).shieldPose,undefined,uid);
    const aimed={...reduced,reducedMotion:false,machineAim:{targetRig:[170,-84]}};
    assert.equal(load(uid,face,aimed).shieldPose,undefined,uid);
  }
});

test('La réduction locale tient la garde sans oscillation de châssis',()=>{
  env.CQC_COMBAT_SPRITES={strideEnabled:()=>false};
  try{
    for(const uid of actors.status().playableUIDs)for(const face of [-1,1]){
      const def=catalog.get(actors.physical(uid,face));
      for(const kind of ['high','low','duck']){
        const frames=exposures(face,kind,12);
        const quiet=new Set();
        for(const p of [frames[0],frames[5],frames[11]]){
          const q=load(uid,face,p);
          assert.equal(p.defense,undefined,uid);assert.equal(p.reducedMotion,true,uid);
          assert.equal(q.shieldPose,undefined,uid);
          quiet.add(signature(q,parts.pose(def,q)));
        }
        assert.equal(quiet.size,1,uid);
      }
    }
  }finally{delete env.CQC_COMBAT_SPRITES;}
});

test('Les deux mains de Khamsin suivent la hache dans la copie visuelle de Core',()=>{
  let last;
  const registry={ready:()=>true,status:()=>({state:'ready'}),draw:(_c,id,p)=>{last={id,p};return true;}};
  const bridge=env.CQC_PASS18_MACHINES=createBridge({registry,disableLifecycleListeners:true});
  const ctx={save(){},restore(){},translate(){},scale(){}};
  const source=read('modules/core-v032.html');
  vm.runInContext(source.slice(source.indexOf('const CATALOG='),source.indexOf('const CHRONICLES=')),env);
  const branch=source.slice(source.indexOf('  function fighter(c,f,t'),source.indexOf('    if(window.CQC_PASS17_CORE_COSTUMES?.drawFighter('));
  const call=source.match(/\n    fighter\(c,visual,t[^)]*\);c.restore\(\);/)[0].split(';')[0];
  vm.runInContext('const hooks={renderOptions:{},getMove,manualImported:()=>false};function pass16SpriteHooks(){return hooks;}'+branch+'}\nfunction renderCore(c,f,t,s){const visual={...f,health:Math.max(1,f.health)};'+call+';};',env);
  const s=env.createMatch({mode:'training',externalDummy:true,player:'khamsin',opponent:'raiden'});
  const f=s.fighters[0],angles=new Set();
  for(let i=0;i<32;i++){
    env.stepMatch(s,[{guard:i<22,down:i>=11&&i<22},{}]);
    env.renderCore(ctx,f,i/60,s);
    const p=last.p;
    assert.equal(!!p.shieldPose,i<28);
    assert.ok(p.pass28KhamsinGrip.reachable);
    angles.add(p.channels.axeSwing);
  }
  assert.ok(angles.size>=12);
  assert.ok(bridge);
});

test('Le socle de Cunningham accompagne la garde et conserve le buste du combattant',()=>{
  let body,platform;
  const ctx=new Proxy({},{get:(target,key)=>target[key]||(()=>{})});
  const registry={ready:()=>true,status:()=>({state:'ready'}),draw:(_c,_id,q)=>{platform=q;return true;}};
  const bridge=createBridge({registry,disableLifecycleListeners:true});
  env.CQC_COMBAT_SPRITES={has:()=>true,status:()=>({ready:true}),draw(...args){body=args.at(-1);},strideEnabled:()=>true};
  try{
    for(const face of [-1,1]){
      const aim=new Set();
      for(const p of exposures(face,'low')){
        assert.ok(bridge.drawPlayable(ctx,{uid:'core__cunningham'},240,568,face,1.12,p));
        assert.equal(body.defense.key,'low');
        const c=platform.channels;
        aim.add([c.pass34CunninghamNearAim,c.pass34CunninghamFarAim].join());
      }
      assert.ok(aim.size>=12);
    }
  }finally{delete env.CQC_COMBAT_SPRITES;}
});

test('La suspension de Fenrir conserve quatre contacts et la longueur de chaque segment',()=>{
  const box=vm.createContext({document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture')},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}});
  for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-machines-signaux.js',
    ...['admission','controller','data','native'].map(key=>'cqc-pass40-fenrir-'+key+'-v1.js'),'cqc-garde.js']){
    vm.runInContext(read('src/'+file),box,{filename:file});
  }
  const native=box.CQC_PASS40_FENRIR_CANDIDATE;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const face of [-1,1]){
    const actor={slot:0,x:420,y:568,vx:0,onGround:true};
    const poses=new Set(),contacts=new Set();
    for(const kind of ['high','low','duck'])for(const frame of exposures(face,kind,30)){
      const p=native.sample('player-'+face,face,frame,actor);
      assert.deepEqual(p.authoritativePosition,p.root);
      assert.equal(p.feet.length,4);
      poses.add(p.parts.get('hull').position[1]);
      contacts.add(JSON.stringify(p.feet.map(f=>f.foot)));
      for(const f of p.feet){
        assert.equal(f.contact,true);
        assert.equal(f.reachLimited,false);
        close(distance(f.hip,f.knee),f.l1);
        close(distance(f.knee,f.ankle),f.l2);
      }
    }
    assert.ok(poses.size>=45);
    assert.equal(contacts.size,1);
    for(const kind of ['high','low','duck']){
      const snapshots=new Set();
      for(const frame of exposures(face,kind,14)){
        delete frame.defense;
        const p=native.sample('still-'+face,face,{...frame,reducedMotion:true},actor);
        snapshots.add(JSON.stringify([p.parts.get('hull').position,p.parts.get('head').angle,p.gunAim]));
        assert.equal(p.time,frame.time);
      }
      assert.equal(snapshots.size,1);
    }
  }
});
