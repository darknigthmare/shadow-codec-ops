import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const root=new URL('../public/cqc/',import.meta.url);
const read=f=>readFileSync(new URL(f,root),'utf8');
const lib=name=>read('src/cqc-'+name+'.js');
const env=vm.createContext({console,crypto,URL,TextEncoder,TextDecoder,Uint8Array,AbortController,setTimeout,clearTimeout,queueMicrotask});
env.window=env;
const run=(s,file)=>vm.runInContext(s,env,{filename:file});
const html=read('modules/unified-versus-v055.html');
const core=read('modules/core-v032.html');
let installing=false;
for(const [,file]of html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)){
  if(file==='cqc-machine-parts-renderer-v1.js')installing=true;
  if(!installing)continue;
  if(file==='cqc-pass18-machine-bridge.js')env.module={exports:{}};
  run(read('src/'+file),file);
  if(file==='cqc-pass18-machine-bridge.js')break;
}
let frame;
const registry={
  ready:()=>true,status:()=>({state:'ready'}),
  draw(c,id,p){frame=p;return true;}
};
const actors=env.CQC_PASS18_MACHINES=env.module.exports.createBridge({registry,disableLifecycleListeners:true});
delete env.module;
const parts=env.CQC_MACHINE_PARTS,catalog=parts.normalizeCatalog(env.CQC_MACHINE_PARTS_CATALOG);
for(const name of ['pass19-world-scale','pass19-versus-spatial','pass8-combat-engine',
  'pass16-core-sprites','gestes','cadence'])run(lib(name),name);
const E=env.CQCCombat048Pass8,space=env.CQC_PASS19_VERSUS_SPATIAL;
space.registerRenderer(space.rendererContract);
run(core.slice(core.indexOf('const CATALOG='),core.indexOf('const CHRONICLES=')),'core');
const actor=JSON.parse(html.split('const FIGHTERS=')[1].split('];')[0]+']').find(f=>f.uid==='core__khamsin');
const ctx={save(){},restore(){},translate(){},scale(){}};
const hooks={renderOptions:{},getMove:env.getMove};
const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const same=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-5,a+' != '+b);

function check(machine,face,prev,staticFeet){
  const rig=parts.pose(machine,frame),g=frame.pass28KhamsinGrip;
  assert.equal(g.reachable,true);
  const [x,y]=g.shaftGripNativeGameXY;
  assert.ok(x>=-165&&x<=-45);
  assert.equal(y,face*6);
  const at=k=>rig.get(k).matrix;
  same(at('axe_haft').slice(4),point(at('near_red_grip'),28*face,6));
  same(at('far_red_grip').slice(4),point(at('axe_haft'),x,y));
  same(at('chainsaw_axe_head').slice(4),point(at('axe_haft'),-237,0));
  for(const name of ['near_upper_arm','near_forearm','far_upper_arm','far_forearm','axe_haft','chainsaw_axe_head']){
    const a=at(name);
    assert.ok(Math.abs(a[0]*a[3]-a[1]*a[2]-1)<1e-9);
    if(prev){
      const b=prev.get(name).matrix;
      assert.ok(Math.atan2(Math.abs(a[0]*b[1]-a[1]*b[0]),a[0]*b[0]+a[1]*b[1])<.56,name);
    }
  }
  if(prev&&staticFeet)for(const foot of ['near_foot','far_foot'])same(at(foot).slice(4),prev.get(foot).matrix.slice(4));
  return rig;
}

// Samples lie on the two original chains. The illustrated tip can extend
// beyond a short strike, so use the heel as well as the tip of the blade.
const teeth={
  right:[[-50.64,-44.27],[-109.37,-30.27],[-157.7,-11.29],[-175.32,20.78]],
  left:[[-73.48,49.14],[-109.4,49.64],[-162.28,46.64],[-175.25,31.68]]
};
function strike(rig,face,p,hb,inCore){
  const head=rig.get('chainsaw_axe_head').matrix;
  const edge=face>0?teeth.right:teeth.left;
  const bottom=inCore?hb.y-p.y:p.y-hb.y-hb.h;
  const marks=edge.map(q=>point(frame.detachmentBasis,...point(head,...q)));
  assert.ok(marks.some(([x,y])=>x>=hb.x&&x<=hb.x+hb.w&&p.y-y>=bottom&&p.y-y<=bottom+hb.h),
    JSON.stringify({face,name:p.attack.name,t:p.attack.t,bottom,hb,marks}));
  return p.y-marks.at(-1)[1];
}

const coreKeys=[
 ['light','a'],['medium','b'],['heavy','c'],['sweep','c','down'],['launcher','b','down'],
 ['airLight','a','jump'],['airHeavy','c','jump'],['lg_khamsin_D','d'],['lg_khamsin_Down','d','down'],
 ['lg_khamsin_Back','d','back'],['throw','throw'],['super','super']
];
const duelKeys=Object.keys(actor.combat.moves).map(k=>[k,k]);
for(const inCore of [false,true])test((inCore?'Core':'Versus')+' • le tranchant suit tous les contacts des deux caméras',()=>{
  for(const face of [-1,1])for(const [name,press,mode]of inCore?coreKeys:duelKeys){
    const machine=catalog.get(actors.physical(actor,face)),side=face>0?0:1;
    const s=inCore?env.createMatch({player:side?'solid':'khamsin',opponent:side?'khamsin':'solid',
      mode:'training',externalDummy:true}):E.create(actor,actor,{training:true,freeMeter:true,freeResource:true});
    const p=inCore?s.fighters[side]:side?s.b:s.a;
    p.meter=100;
    if(inCore)p.resource=mode==='back'?0:100;
    const m=inCore?env.getMove(p,name):actor.combat.moves[name];
    const blade=inCore?!['throw','lg_khamsin_Down','lg_khamsin_Back'].includes(name):['light','low','heavy','special','super'].includes(name);
    const step=(input={})=>{
      const pair=[E.empty(),E.empty()];pair[side]={...pair[side],...input};
      (inCore?env.stepMatch:E.step)(s,pair);
    };
    const input={press:[press],down:mode==='down'};
    if(mode==='back')input[face>0?'left':'right']=true;
    if(mode==='jump'){step({press:['jump']});for(let i=0;i<5;i++)step();}
    const impacts=new Map();
    let prev,seen=false;
    for(let i=0;i<m.startup+m.active+m.recovery+30;i++){
      step(i?{}:inCore?input:{slot:press});
      const a=p.attack;
      if(!a)break;
      assert.equal(a.name,name);seen=true;
      const hb=(inCore?env.hitbox:E.hitbox)(p),t=a.t;
      frame=null;
      if(inCore)actors.drawCoreMachine(ctx,p,s.frame/60,s,hooks);
      else actors.drawPlayable(ctx,actor,p.x,p.y,p.face,1.12,{...space.poseFor(p,s.frame),versusMove:a.def,versusAttack:a});
      assert.equal(p.attack.t,t);
      assert.deepEqual((inCore?env.hitbox:E.hitbox)(p),hb);
      const contact=frame.pass28KhamsinGrip.contact;
      assert.equal(!!contact,blade,name);
      if(!blade)continue;
      assert.equal(contact.active,!!hb);
      assert.equal(contact.name,inCore?name:m.name);
      const begin=t<m.startup;
      assert.equal(contact.phase,begin?'startup':hb?'active':'recovery');
      const progress=begin?t/m.startup:hb?(t-m.startup)/m.active:(t-m.startup-m.active)/m.recovery;
      assert.ok(Math.abs(contact.progress-progress)<1e-9);
      const rig=check(machine,face,prev,!m.travel);
      if(hb){
        const height=strike(rig,face,p,hb,inCore);
        if(impacts.has(t))assert.equal(height,impacts.get(t));
        impacts.set(t,height);
      }
      prev=rig;
    }
    assert.ok(seen,name);
    if(blade){
      assert.equal(impacts.size,m.active,name);
      const heights=[...impacts.values()];
      for(let i=1;i<heights.length;i++)assert.ok(name==='launcher'?heights[i]>heights[i-1]:heights[i]<heights[i-1],name);
    }
  }
});

// Independently project the painted pins onto the live shoulder, elbow
// and wrist matrices. A correct logical grip alone misses a reversed plate.
function painted(part,x,y){
  const u=(x-part.rect[0]-part.pivot[0])*part.imageScale;
  const v=(y-part.rect[1]-part.pivot[1])*part.imageScale;
  const a=part.textureRotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return point(part.matrix,u*c-v*s,u*s+v*c);
}
test('Les deux plaques de chaque bras rejoignent leurs axes, y compris au repos et en garde',()=>{
  const pins=[
    [[1016,544],[869,600],[1441,556],[1224,572],[589,722],[699,779],[854,720],[1081,747]],
    [[1005,554],[848,617],[1460,559],[1202,585],[561,725],[701,783],[817,729],[1103,743]]
  ];
  for(const face of [-1,1]){
    const machine=catalog.get(actors.physical(actor,face));
    for(const pose of [{},{guard:true},{crouch:true},{walk:true},{hit:true}]){
      const q=actors.inspectPlayablePose(actor,face,1.12,{face,frame:7,...pose});
      const rig=parts.pose(machine,q),pinsForFace=pins[face>0?1:0];
      for(const [side,index]of [['near',0],['far',4]]){
        const upper=rig.get(side+'_upper_arm'),lower=rig.get(side+'_forearm'),hand=rig.get(side+'_red_grip');
        same(painted(upper,...pinsForFace[index]),upper.matrix.slice(4));
        same(painted(upper,...pinsForFace[index+1]),lower.matrix.slice(4));
        same(painted(lower,...pinsForFace[index+2]),lower.matrix.slice(4));
        same(painted(lower,...pinsForFace[index+3]),hand.matrix.slice(4));
      }
    }
  }
});

test('Le Codex conserve son cadre et la réduction supprime le moulinet sans perdre le contact',()=>{
  run(lib('codex-cadrages'),'cadre');
  const [k,x,y]=env.CQC_CODEX_CADRAGES['core__khamsin:original'];
  for(const face of [-1,1]){
    const machine=catalog.get(actors.physical(actor,face)),b=actors.bounds(machine.id);
    const scale=k*Math.min(712/b.width,652/b.height),cx=420+face*x,cy=390+y;
    for(const name of ['light','heavy','low','special','super']){
      const m=actor.combat.moves[name],clocks=[0,Math.floor(m.startup*.45),m.startup,m.startup+m.active-1,m.startup+m.active];
      const peak=[];
      for(const reducedMotion of [false,true]){
        let top=Infinity;
        for(const t of clocks){
          const a=t<m.startup,b2=t<m.startup+m.active;
          const pose={face,attackTime:t/60,moveSlot:name,versusMove:m,reducedMotion,animationActive:true,
            attackPhase:a?'startup':b2?'active':'recovery',attack:!a&&b2,
            phaseProgress:a?t/m.startup:b2?(t-m.startup)/m.active:0};
          frame=actors.inspectPlayablePose(actor,face,1,pose);
          assert.equal(frame.pass28KhamsinGrip.contact.active,pose.attack);
          const joint=check(machine,face).get('chainsaw_axe_head');
          for(const pt of joint.sourceClipPolygonNativeXY){
            const [u,v]=painted(joint,...pt);
            assert.ok(Math.abs(cx+(u-b.left-b.width/2)*scale-420)<400,name);
            const level=cy+(v-b.top-b.height/2)*scale;
            assert.ok(level>20&&level<760,name);
            top=Math.min(top,level);
          }
          if(t===m.startup){
            // A paused frame and a manual cursor seek must agree.
            const copy=actors.inspectPlayablePose(actor,face,1,{...pose,frame:201});
            assert.deepEqual(frame.pass28KhamsinGrip.appliedAngles,copy.pass28KhamsinGrip.appliedAngles);
          }
        }
        peak.push(top);
      }
      if(name==='heavy'||name==='super')assert.ok(peak[1]-peak[0]>80,name);
    }
  }
});
