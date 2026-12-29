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
const signals=env.CQC_MACHINES_SIGNAUX;
const emitters=['jd','gw','tj','tr','al'].map(k=>'npc53__'+k+'_ai_mgs4');
const pods=['reptile','avian','arthropod','mammal'].map(k=>'npc53__'+k+'_pod_pw');
const virgil='archive__virgil_at9',gekko='completion__gekko_mgs4';
const fixtures=[...emitters,...pods,virgil,gekko];
const matrix=(uid,face,pose)=>parts.pose(catalog.get(actors.physical(uid,face)),pose);
const idle=(uid,face,t,extra={})=>actors.inspectPlayablePose({uid},face,1.12,
  Object.freeze({frame:t,time:t/60,actionTime:t/60,face,...extra}));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);

test('Les deux paires de pieds restent en place à chaque pas de veille du GEKKO',()=>{
  for(const face of [-1,1]){
    const neutral=matrix(gekko,face,idle(gekko,face,0));
    const soles=['far_foot',face===1?'near_foot_other':'near_foot'];
    const knees=['far_lower','near_lower'];
    let last,travel=0,aim=0;
    for(let t=0;t<=270;t++){
      const p=idle(gekko,face,t),actual=matrix(gekko,face,p);
      assert.equal(p.pass34LightMotion.walking,false);
      assert.ok(p.pass34LightMotion.legs.every(s=>s.stance&&!s.clamped));
      for(const foot of soles){
        const anchor=neutral.get(foot).matrix;
        actual.get(foot).matrix.forEach((v,i)=>close(v,anchor[i]));
      }
      for(const leg of knees){
        const knee=actual.get(leg).matrix;
        const x=face*(knee[4]-neutral.get(leg).matrix[4]);
        assert.ok(x>=-1e-7&&x<11);
        travel=Math.max(travel,x);
        if(last)assert.ok(Math.abs(last.get(leg).matrix[4]-knee[4])<.7);
      }
      const elevation=p.channels.pass34LightAim;
      aim=Math.max(aim,Math.abs(elevation));
      assert.ok(Math.abs(elevation)<5);
      assert.equal(actual.has('optic'),face===-1);
      if(face===-1)close(actual.get('optic').matrix[5]-neutral.get('optic').matrix[5],p.pass34LightMotion.compression);
      if(t%90===0)assert.deepEqual(actual,neutral);
      last=actual;
    }
    assert.ok(travel>7&&aim>3);
  }
});

test('Les voyants suivent les circuits sans agir sur leur support ou leur opacité',()=>{
  const spots=[];
  const c={globalAlpha:1,save(){},restore(){},translate(){},scale(){},transform(){},beginPath(){},
    moveTo(){},lineTo(){},stroke(){},fillRect(){},
    createRadialGradient(x,y,_z,_u,_v,r){
      assert.ok(x>0&&x<100&&y>0&&y<100&&r>0&&r<7);
      spots.push([x,y,r]);return {addColorStop(){}};
    }};
  const paths=new Set();
  for(const uid of [...emitters,...pods]){
    const def=catalog.get(actors.physical(uid,1)),base=matrix(uid,1,idle(uid,1,0));
    const trace=[];
    for(const t of [0,1,14,32,58,87,89,90,116,188]){
      const p=idle(uid,1,t),view=matrix(uid,1,p);
      for(const [id,part] of view){
        if(id!=='top_cap'||uid.includes('mammal'))assert.deepEqual(part,base.get(id));
        else{
          const y=part.matrix[5]-base.get(id).matrix[5];
          assert.ok(y>=0&&y<2);
          if(t===32)assert.ok(y>.4);
        }
      }
      spots.length=0;c.globalAlpha=1;
      signals.paint(c,def,p,parts);
      if(t%90===0)assert.equal(spots.length,0);
      else assert.ok(spots.length>=(uid.includes('__al_')?1:2)&&spots.length<=3);
      trace.push(JSON.stringify(spots));
    }
    assert.equal(new Set(trace).size,trace.length-1);
    paths.add(trace.join(' '));
  }
  assert.equal(paths.size,emitters.length+pods.length);
});

test('La glissière et les évents de Virgil suivent des courses différentes',()=>{
  const base=matrix(virgil,1,idle(virgil,1,0));
  let low=0,high=0,stroke=0;
  for(let t=0;t<=90;t++){
    const p=idle(virgil,1,t),view=matrix(virgil,1,p);
    for(const id of ['pedestal','body'])assert.deepEqual(view.get(id),base.get(id));
    const y=id=>base.get(id).matrix[5]-view.get(id).matrix[5];
    const cap=y('top_cap'),vent=y('red_vents'),lens=y('red_optic');
    assert.ok(vent>=0&&vent<=cap&&cap<4.2&&Math.abs(lens)<14);
    low=Math.min(low,lens);high=Math.max(high,lens);stroke=Math.max(stroke,cap-vent);
    if(t%90===0)assert.deepEqual(view,base);
  }
  assert.ok(high-low>15&&stroke>1.3);
});

test('La veille respecte le temps figé, les recherches inverses et les ordres prioritaires',()=>{
  for(const uid of fixtures){
    const first=idle(uid,-1,37);
    idle(uid,1,124);idle(uid,-1,18);
    assert.deepEqual(idle(uid,-1,37),first);
    for(const extra of [{reducedMotion:true},{motion:false}]){
      const quiet=idle(uid,-1,37,extra);
      assert.deepEqual(matrix(uid,-1,quiet),matrix(uid,-1,idle(uid,-1,0,extra)));
      assert.ok(!quiet.signal&&!quiet.support);
    }
    for(const extra of [{walk:true},{jump:true},{guard:true},{hit:true},{crouch:true},{ko:true},
      {attack:true},{animationActive:true},{machineAim:{targetRig:[200,-160]}},{cueLevel:0},{cueLevel:.62}]){
      const result=idle(uid,-1,37,extra);
      assert.ok(!result.signal);
      assert.equal(signals.standbyPhase(result),undefined);
    }
  }
  const input={action:'idle',frame:42,channels:{},flags:{part0Destroyed:true}};
  assert.equal(signals.prepare('reptile_pod_pw2010',input),input);
});
