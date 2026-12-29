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

function commandPose(move,face,t,extra={}){
  const {startup:a,active:b}=move;
  const phase=t<a?'startup':t<a+b?'active':'recovery';
  const i=t-(t<a?0:t<a+b?a:a+b);
  return Object.freeze({face,time:t/60,attackTime:t/60,actionTime:i/60,animationActive:true,
    attack:phase==='active',attackPhase:phase,phaseProgress:i/move[phase],moveSlot:move.slot,
    moveKind:move.kind,versusMove:move,...extra});
}

test('Command hinges share one contact tick and settle independently on both sides',()=>{
  const {command}=env.CQC_MACHINES_SIGNAUX;
  const m=Object.freeze({slot:'heavy',startup:14,active:5,recovery:24,kind:'melee'});
  for(const face of [-1,1]){
    const p=t=>command(commandPose(m,face,t));
    const q=p(7);
    assert.ok(q.load>q.arm&&q.arm>q.tool&&q.tool>q.tip);
    for(const key of ['load','arm','tool','tip']){
      assert.equal(p(0)[key],0);
      assert.equal(p(14)[key],1);
      assert.ok(p(18)[key]<p(16)[key]);
      assert.equal(p(43)[key],0);
    }
    assert.deepEqual(p(7),q);
    for(const reason of ['hit','ko','reducedMotion']){
      assert.equal(command(commandPose(m,face,7,{[reason]:true})),undefined);
    }
  }
});

test('Moving commands transfer weight without slipping or skipping an odd-tick landing',()=>{
  const cases=[
    ['archive__walker_gear','specialForward',18,7,32,7],
    ['completion__gekko_mgs4','super',25,7,44,3],
    ['completion__dwarf_gekko_mgs4','specialForward',7,18,25,7],
    ['completion__dwarf_gekko_mgs4','specialBack',4,18,23,-7],
    ['completion__mk2_mgs4','specialBack',4,18,23,-7],
    ['completion__mk3_mgs4','specialBack',4,18,23,-7],
    ['core__khamsin','specialForward',28,7,32,7]
  ];
  for(const [uid,slot,startup,active,recovery,travel]of cases)for(const face of [-1,1]){
    const kind=active===18?'mobility':'melee';
    const m=Object.freeze({id:uid+'::'+slot,slot,kind,startup,active,recovery,travel});
    const id=actors.physical(uid,face),machine=catalog.get(id),label=id+'/'+slot+'/'+face;
    const pair=uid.includes('dwarf')?['arm0_hand','arm1_hand']:['near_foot','far_foot'];
    const unit=actors.motionContext({f:{uid},face,x:400,vx:0}).nativeWorldScale;
    const total=startup+active+recovery;
    const samples=new Set();
    let before,origin,lifts=0;
    for(let t=0;t<total;t++){
      const count=Math.max(0,Math.min(active,1+t-startup)),worldX=400+face*travel*count;
      const machineMotion=Object.freeze({travelX:worldX/unit,nativeWorldScale:unit});
      const p=actors.inspectPlayablePose(uid,face,1,commandPose(m,face,t,{machineMotion,frame:t,walk:kind==='mobility'}));
      const live=parts.pose(machine,p);
      const points=pair.map(name=>(live.get(name)||live.get(name+'_other')).matrix.slice(4));
      origin??=points;
      const current=points.map(([x,y],i)=>({x:x+worldX/unit,y,down:Math.abs(y-origin[i][1])<1e-6}));
      if(before){
        let stable=false;
        for(const [i,a]of current.entries()){
          const b=before[i];
          if(!a.down){lifts++;continue;}
          if(!b.down)continue;
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6,label+' slides on tick '+t);
          stable=true;
        }
        assert.ok(stable,label+' loses ground contact on tick '+t);
      }
      before=current;
      samples.add([...live.values()].filter(q=>q.visible).map(q=>q.matrix.map(x=>Math.round(x*1e4)).join()).join('|'));
    }
    assert.ok(lifts>0,label+' never releases the moving support');
    assert.ok(samples.size>=total-1,label+' holds an active stance');
  }
});

test('The Codex can seek across both phase boundaries without resetting a joint or flipping the elbow',()=>{
  const uid='core__khamsin',slot='heavy';
  const m=Object.freeze({slot,kind:'melee',startup:18,active:5,recovery:24});
  for(const face of [-1,1]){
    const rig=catalog.get(actors.physical(uid,face));
    let before;
    for(let t=0;t<47;t++){
      const codex=actors.inspectPlayablePose(uid,face,1,commandPose(m,face,t));
      const game=actors.inspectPlayablePose(uid,face,1,commandPose(m,face,t,{frame:t}));
      assert.equal(codex.frame,t);
      assert.equal(codex.pass28KhamsinGrip.reachable,true);
      const c=parts.pose(rig,codex),g=parts.pose(rig,game);
      for(const id of ['far_upper_arm','far_forearm','chainsaw_axe_head']){
        const a=c.get(id).matrix,b=before?.get(id).matrix;
        assert.deepEqual(a,g.get(id).matrix);
        if(b){
          const angle=Math.atan2(Math.abs(a[0]*b[1]-a[1]*b[0]),a[0]*b[0]+a[1]*b[1]);
          assert.ok(angle<.65,id+' turns abruptly at '+t);
        }
      }
      before=c;
    }
  }
});

test('Fenrir plants a diagonal pair in reverse and keeps the live rail geometry',()=>{
  const box=vm.createContext({document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture');},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}});
  for(const file of ['cqc-machine-parts-renderer-v1.js','cqc-machines-signaux.js',
    ...['admission','controller','data','native'].map(key=>'cqc-pass40-fenrir-'+key+'-v1.js')]){
    vm.runInContext(read('src/'+file),box,{filename:file});
  }
  const rig=box.CQC_PASS40_FENRIR_CANDIDATE;
  const move=Object.freeze({slot:'specialBack',kind:'mobility',startup:9,active:15,recovery:25,travel:-4});
  const rail=Object.freeze({slot:'special',kind:'projectile',startup:27,active:1,recovery:36});
  for(const face of [-1,1]){
    const unit=box.CQC_PASS18_MACHINES.motionContext({f:{uid:rig.uid},x:400,face,vx:0}).nativeWorldScale;
    let previous;
    for(let t=8;t<=24;t++){
      const x=400-4*face*Math.min(t-8,15);
      const request=commandPose(move,face,t,{machineMotion:{worldX:x,nativeWorldScale:unit},walk:true});
      const result=rig.sample('live',face,request);
      assert.ok(result.reachable);
      if(previous){
        const planted=result.feet.filter((q,i)=>q.contact&&previous[i].contact&&
          Math.hypot(q.foot[0]-previous[i].foot[0],q.foot[1]-previous[i].foot[1])<1e-6);
        assert.ok(planted.length>=2,'sliding diagonal on tick '+t);
      }
      previous=result.feet;
    }
    const p=commandPose(rail,face,27,{frame:809});
    const live=rig.sample('live',face,p);
    const original=rig.sample('reference',face,{...p,versusMove:null});
    assert.deepEqual(live.muzzle,original.muzzle);
    assert.equal(live.gunAim,original.gunAim);
    assert.equal(live.canFire,original.canFire);
  }
});

test('A quick Tripod stroke and both rolling steps keep the forearm speed bounded',()=>{
  for(const face of [-1,1])for(const [uid,slot,startup,active,recovery,travel,bone] of [
    ['pass19__dwarf_gekko_trenchcoat_mgs4','light',6,3,12,0,'far_forearm'],
    ['completion__dwarf_gekko_mgs4','specialForward',7,18,25,7,'arm1_forearm'],
    ['completion__dwarf_gekko_mgs4','specialBack',4,18,23,-7,'arm1_forearm']
  ]){
    const m={id:uid+'::'+slot,slot,kind:travel?'mobility':'melee',startup,active,recovery,travel};
    const machine=catalog.get(actors.physical(uid,face));
    const unit=actors.motionContext({f:{uid},face,x:400,vx:0}).nativeWorldScale;
    let before,peak=0;
    for(let t=0;t<startup+active+recovery;t++){
      const worldX=400+face*travel*Math.max(0,Math.min(active,1+t-startup));
      const extra={frame:t,walk:!!travel,machineMotion:{travelX:worldX/unit,worldX,nativeWorldScale:unit}};
      const p=actors.inspectPlayablePose(uid,face,1,commandPose(m,face,t,extra));
      const a=parts.pose(machine,p).get(bone).matrix;
      if(before){
        const angle=Math.atan2(Math.abs(a[0]*before[1]-a[1]*before[0]),a[0]*before[0]+a[1]*before[1]);
        peak=Math.max(peak,angle*180/Math.PI);
      }
      before=a;
    }
    assert.ok(peak>12&&peak<24,uid+' '+slot+' '+face+' peak '+peak);
  }
});
