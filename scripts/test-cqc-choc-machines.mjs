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
for(const name of ['garde','choc','pass16-core-sprites'])vm.runInContext(read('src/cqc-'+name+'.js'),env);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

const load=(uid,face,p)=>actors.inspectPlayablePose({uid},face,1.12,p);
const signature=(p,view)=>JSON.stringify([p.signal,...Array.from(view,([k,v])=>[k,v.matrix,v.visible,v.opacity])]);
test('Le contact plie les 23 assemblages sans faire marcher un appui ni libérer le manche',()=>{
  let reactions=0,ticks=0,steps=0;
  const roster=actors.status().playableUIDs;
  assert.equal(roster.length,23);
  const keys=['high','low','power','lift','round','blade','throw','shock','break'];
  for(const uid of roster)for(const face of [-1,1]){
    const id=actors.physical(uid,face),def=catalog.get(id);
    const origin=parts.pose(def,load(uid,face,{frame:0}));
    for(const key of keys){
      const samples=env.CQC_CHOC.study(key).frames;
      const poses=new Set();
      for(const [t,base] of samples.entries()){
        const test={...base,impact:{...base.impact,face},frame:t,face};
        const q=load(uid,face,test);
        assert.equal(q.shieldPose?.face,face,id+' '+key+' '+t);
        assert.notEqual(q.action,'walk');
        const view=parts.pose(def,q);
        poses.add(signature(q,view));
        for(const [name,v]of view){
          const [a,b,c,d,x,y]=v.matrix;
          close(a*d-b*c,1);
          assert.ok(Number.isFinite(x+y),uid);
          if(/^(near|far)_foot(_other)?$|^arm[01]_hand$/.test(name)){
            const ref=origin.get(name).matrix;
            assert.ok(Math.hypot(x-ref[4],y-ref[5])<1e-6,id+' '+name+' '+key+' '+t+' '+x+','+y+' vs '+ref[4]+','+ref[5]);
            steps++;
          }
        }
        if(q.pass34LightMotion)assert.ok(q.pass34LightMotion.legs.every(s=>s.stance&&!s.clamped),uid);
        if(q.pass28KhamsinGrip)assert.ok(q.pass28KhamsinGrip.reachable,uid);
        ticks++;
      }
      assert.ok(poses.size>=8,id+' '+key+' '+poses.size);
      reactions++;
    }
    const p=env.CQC_CHOC.study('power').frames[4];
    assert.equal(load(uid,face,{...p,reducedMotion:true}).shieldPose,undefined);
    assert.equal(load(uid,face,{...p,machineAim:{targetRig:[170,-84]}}).shieldPose,undefined);
  }
  assert.equal(reactions,414);
  assert.ok(ticks>9500&&steps>8000);
});

test('La suspension de Fenrir en plein choc conserve quatre contacts et la longueur de chaque segment',()=>{
  const box=vm.createContext({document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture')},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}});
  for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-machines-signaux.js',
    ...['admission','controller','data','native'].map(key=>'cqc-pass40-fenrir-'+key+'-v1.js'),'cqc-garde.js','cqc-choc.js']){
    vm.runInContext(read('src/'+file),box,{filename:file});
  }
  const native=box.CQC_PASS40_FENRIR_CANDIDATE;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const face of [-1,1]){
    const actor={slot:0,x:420,y:568,vx:0,onGround:true};
    const poses=new Set(),contacts=new Set();
    for(const kind of ['high','low','power','lift','round','blade','throw','shock','break']){
      for(const [t,base]of box.CQC_CHOC.study(kind).frames.entries()){
        const frame={...base,frame:t,impact:{...base.impact,face}};
        const p=native.sample('player-'+face,face,frame,actor);
        assert.deepEqual(p.authoritativePosition,p.root);
        assert.equal(p.feet.length,4);
        assert.equal(p.canFire,false,kind);
        poses.add(p.parts.get('hull').position[1]);
        contacts.add(JSON.stringify(p.feet.map(f=>f.foot)));
        for(const f of p.feet){
          assert.equal(f.contact,true);
          assert.equal(f.reachLimited,false);
          close(distance(f.hip,f.knee),f.l1);
          close(distance(f.knee,f.ankle),f.l2);
        }
      }
    }
    assert.ok(poses.size>=45,poses.size);
    assert.equal(contacts.size,1);
  }
});

test('La frappe de Core atteint la hache tenue de Khamsin et respecte la pause',()=>{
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
  const [f,opponent]=s.fighters;
  const angles=new Set();
  opponent.x=f.x+112;
  let frames=0,stops=0,width=0,previousAngle;
  for(let i=0;i<70;i++){
    const frozen=s.hitstop>0;
    env.stepMatch(s,[{},i?{}:{press:['b']}]);
    env.renderCore(ctx,f,i/60,s);
    const p=last.p;
    assert.ok(p.pass28KhamsinGrip.reachable);
    if(f.hitstun>0){
      assert.ok(p.shieldPose,i);
      if(frozen){stops++;close(previousAngle,p.channels.axeSwing);}
      else frames++;
      width=Math.max(width,f.hitstun);
      previousAngle=p.channels.axeSwing;
      angles.add(p.channels.axeSwing);
    }else{
      assert.equal(p.shieldPose,undefined);
    }
  }
  assert.ok(angles.size>=8,JSON.stringify({frames,width,stops,angles:angles.size}));
  assert.equal(frames,width);
  assert.ok(stops>1);
  assert.ok(bridge);
});
