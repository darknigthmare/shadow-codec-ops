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
const {gait}=env.CQC_PASS34_LIGHT_ARTICULATION;

for(const [uid,stride,lift]of [['completion__gekko_mgs4',8,10],['completion__dwarf_gekko_mgs4',6,8]]){
  test(uid+' keeps the planted endpoint still and folds continuously in both views',()=>{
    const dwarf=uid.includes('dwarf'),steps=144,length=gait(0,0,stride,lift).cycle;
    for(const face of [-1,1]){
      const id=actors.physical(uid,face),previous=[],origins=[];
      let contacts=0;
      for(let k=0;k<=steps;k++){
        const travelX=face*length*k/steps;
        const p=actors.inspectPlayablePose(uid,face,1,{
          action:'walk',walk:true,frame:k,machineMotion:{travelX,direction:face}
        });
        const view=parts.pose(catalog.get(id),p);
        let planted=0;
        for(const [j,side]of ['near','far'].entries()){
          const g=gait(travelX,j*.5,stride,lift);
          const tip=dwarf?view.get('arm'+j+'_hand'):view.get(side+'_foot')||view.get(side+'_foot_other');
          const [x,y]=tip.matrix.slice(4);
          const joint=view.get(dwarf?'arm'+j+'_forearm':side+'_lower').matrix;
          const before=previous[j];
          if(!k)origins[j]=[x-g.shift,y+g.lift];
          const [u,v]=origins[j];
          assert.ok(Math.hypot(x-u-g.shift,y-v+g.lift)<1e-8,id+' unreachable '+side+' at '+k);
          if(g.stance){
            planted++;
            if(before?.stance){
              contacts++;
              assert.ok(Math.hypot(x+travelX-before.world,y-before.y)<1e-8,id+' slips at '+k);
            }
          }
          if(before){
            const a=joint,b=before.joint;
            const distance=Math.hypot(a[4]-b[4],a[5]-b[5]);
            const angle=Math.atan2(Math.abs(a[0]*b[1]-a[1]*b[0]),a[0]*b[0]+a[1]*b[1]);
            assert.ok(distance<2&&angle<.04,id+' discontinuity at '+k+' on '+side);
          }
          previous[j]={stance:g.stance,world:x+travelX,y,joint};
        }
        assert.ok(planted>=1);
      }
      assert.ok(contacts>steps);
    }
  });
}

test('inspection signals require an explicit phase and honour reduced motion',()=>{
  const {prepare}=env.CQC_MACHINES_SIGNAUX;
  for(const id of ['patriot_jd_authored_vr','reptile_pod_pw2010','virgil_at9_survive2018',
    'pass19__hammerhead_mgr','dwarf_gekko_mgs4_ps3_2008']){
    const state={action:'walk',channels:{},machineMotion:{travelX:2}};
    assert.equal(prepare(id,state),state);
    const inspection={...state,machineMotion:{codexPhase:.37,direction:-1}};
    assert.notEqual(prepare(id,inspection),inspection);
    assert.deepEqual(prepare(id,inspection),prepare(id,inspection));
    const still={...inspection,reducedMotion:true};
    assert.equal(prepare(id,still),still);
    assert.deepEqual(state.channels,{});
  }
});
