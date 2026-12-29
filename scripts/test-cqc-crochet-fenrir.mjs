import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src=new URL('../public/cqc/src/',import.meta.url);
const env=vm.createContext({
  document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,console,
  fetch(){throw Error('Pose evaluation requested a texture')},
  CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}
});
env.window=env;
for(const module of ['machine-parts-renderer-v1','machines-signaux','pass19-world-scale',
  'pass19-versus-spatial','pass8-combat-engine',
  ...['admission','controller','data','native'].map(key=>'pass40-fenrir-'+key+'-v1')]){
  const file='cqc-'+module+'.js';
  vm.runInContext(readFileSync(new URL(file,src),'utf8'),env,{filename:file});
}
const api=env.CQC_PASS40_FENRIR_CANDIDATE,E=env.CQCCombat048Pass8;
const space=env.CQC_PASS19_VERSUS_SPATIAL;
space.registerRenderer(space.rendererContract);
const fighter=api.profile(),move=fighter.combat.moves.throw;
const witness=face=>face>0?[1317.5,154.5]:[1499.5,640.5];
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('Fenrir garde les deux appuis arrière pendant la prise sous le châssis',()=>{
  for(const face of [-1,1])for(const reducedMotion of [false,true]){
    const s=E.create(fighter,fighter,{training:true}),slot=face>0?0:1;
    const p=slot?s.b:s.a,target=slot?s.a:s.b;
    p.x=640-60*face;target.x=640+60*face;
    const origin=p.x,sc=env.CQC_PASS18_MACHINES.motionContext(p).nativeWorldScale;
    const stamps=new Set();
    let planted,prior;
    for(let i=0;i<move.startup+move.active+move.recovery+20;i++){
      const inputs=[E.empty(),E.empty()];if(!i)inputs[slot].slot='throw';
      E.step(s,inputs);
      if(!p.attack)break;
      const t=p.attack.t,box=E.hitbox(p);
      const opts={...space.poseFor(p,s.frame),versusMove:move,reducedMotion};
      const pose=api.sample('play',face,opts,p);
      const control=api.sample('reference',face,{...opts,versusMove:{...move,level:'mid'}},p);
      assert.equal(p.x,origin);
      assert.deepEqual(E.hitbox(p),box);
      assert.ok(pose.reachable);
      for(const foot of pose.feet){
        assert.ok(!foot.reachLimited);
        assert.ok(Math.abs(gap(foot.hip,foot.knee)-foot.l1)<1e-6);
        assert.ok(Math.abs(gap(foot.knee,foot.ankle)-foot.l2)<1e-6);
      }
      const hind=pose.feet.filter(f=>f.name.startsWith('hind'));
      planted??=hind.map(f=>f.foot);
      assert.ok(hind.every((f,k)=>f.contact&&gap(f.foot,planted[k])<1e-6));
      for(const [key,part]of pose.parts){
        if(!key.startsWith('front_far_')){
          const unchanged=control.parts.get(key);
          assert.deepEqual(part.position,unchanged.position);
          assert.equal(part.angle,unchanged.angle);
        }else if(prior){
          assert.ok(Math.cos(part.angle-prior.get(key).angle)>Math.cos(.43),key+'/'+t);
        }
      }
      prior=pose.parts;
      if(box){
        const grip=pose.feet.find(f=>f.name==='front_far');
        assert.ok(grip.contact&&Math.abs(grip.foot[1]-pose.root[1])<1e-6);
        const paw=pose.parts.get('front_far_paw');
        const point=env.FENRIR_V3_CONTROLLER.transformPoint(paw,witness(face));
        const x=p.x+(point[0]-pose.root[0])*sc,y=p.y+(point[1]-pose.root[1])*sc;
        assert.ok(x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h);
        stamps.add(t);
      }
    }
    assert.equal(stamps.size,move.active);
    assert.ok(target.life<10000);
  }
});

test('Le Codex retrouve les trois prises et le signal disparaît après interruption',()=>{
  for(const face of [-1,1])for(const reducedMotion of [false,true]){
    const ctrl='ctrl'+face+reducedMotion,review='review'+face+reducedMotion;
    const frame=t=>{
      const from=t-move.startup;
      const attackPhase=from<0?'startup':from<move.active?'active':'recovery';
      const phaseProgress=from<0?t/move.startup:from<move.active?from/move.active:(from-move.active)/move.recovery;
      return {moveSlot:'throw',moveKind:move.kind,moveTag:move.tag,versusMove:move,
        attack:from>=0&&from<move.active,animationActive:true,reducedMotion,
        phaseProgress,attackPhase,attackTime:t/60,time:t/60};
    };
    const position=pose=>pose.feet.find(f=>f.name==='front_far').foot;
    const initial=position(api.sample(ctrl,face,frame(1)));
    const full=position(api.sample(ctrl,face,frame(move.startup)));
    assert.ok(gap(initial,full)>20);
    const ticks=[move.startup+move.active-1,2,move.startup,move.startup+move.active+12,move.startup+1];
    for(const t of ticks){
      const p=frame(t),result=api.sample(review,face,p);
      assert.ok(gap(position(result),p.attackPhase==='active'?full:initial)<1e-6);
      if(p.attackPhase!=='active')continue;
      for(const skip of [{hit:true},{ko:true},{animationActive:false},{jump:true}]){
        const blocked={...p,...skip};
        const observed=api.sample(review,face,blocked);
        const control=api.sample(ctrl,face,{...blocked,versusMove:null});
        assert.ok(gap(position(observed),position(control))<1e-6);
      }
    }
  }
});
