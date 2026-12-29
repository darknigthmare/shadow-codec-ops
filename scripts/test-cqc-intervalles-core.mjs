import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const core=read('modules/core-v032.html');
const h=createContext({});
h.window=h;
h.CQC_COMBAT_SPRITE_CATALOG={schema:'cqc.combat-sprites/1',entries:{}};
for(const name of ['pass16-sprite-catalog','pass18-sprite-catalog','pass18-retro-sprite-catalog','sprite-renderer',
  'pass17-costume-catalog','pass17-costumes','pass17-core-costumes',
  'pass16-core-sprites','cadence','intervalles-core']){
  runInContext(read('src/cqc-'+name+'.js'),h);
}
runInContext(core.slice(core.indexOf('const ACID_CARDS = '),core.indexOf('/** Large encounters')),h);
const R=h.CQC_COMBAT_SPRITES,C=h.CQC_PASS16_CORE_SPRITES,CC=h.CQC_PASS17_CORE_COSTUMES;
const api=h.CQC_INTERVALLES_CORE, hooks={getMove:h.getMove,renderOptions:{motion:true}};
const state={phase:'fight',frame:1},ctx={save(){},restore(){},translate(){}};
h.CQC_BRUITAGES={coreFoot:()=>assert.fail('attack counted as a step')};
function actor(id,name,t,face=1,extra={}){
  return Object.freeze({...h.actor(id,face===1?0:1),animKey:name,animFrame:t,
    attack:Object.freeze({name,t}),...extra});
}
function paint(f,options=hooks,s=state){
  let result;
  R.draw=(c,fighter,x,y,face,scale,pose)=>{
    const entry=R.getPlayableEntry(fighter.uid,fighter);
    const actions=face!==entry.facing&&entry.oppositeActions||entry.actions;
    const frame=R.selectFrame({...entry,actions},pose);
    result={x,name:frame.action+frame.index,pose,frame:frame.frame,actions};
    return true;
  };
  assert.ok(CC.drawActor(ctx,f,s.frame/60,s,options)||C.drawActor(ctx,f,s.frame/60,s,options));
  return result;
}
function sequence(id,name,face=1,extra={}){
  const first=actor(id,name,1,face,extra),m=h.getMove(first,name);
  const changes=[];
  for(let t=1;t<=m.startup+m.active+m.recovery;t++){
    const f=actor(id,name,t,face,extra),sample=paint(f);
    if(sample.name!==changes.at(-1)?.[1])changes.push([t,sample.name]);
  }
  return changes;
}

test('The two directions retain their own contact, wind-up and return drawings',()=>{
  for(const face of [1,-1]){
    assert.deepEqual(sequence('meryl_mgs4','heavy',face),
      [[1,'guard0'],[5,'punch0'],[20,'punch1'],[25,'punch2'],[47,'walk0']]);
    assert.deepEqual(sequence('snake_mgs2','lg_snake_mgs2_Down',face),
      [[1,'crouch0'],[3,'deploy0'],[40,'guard0']]);
    assert.deepEqual(sequence('snake_mgs2','lg_snake_mgs2_Back',face),
      [[1,'reload0'],[57,'guard0'],[61,'walk0']]);
    const f=actor('meryl_mgs4','heavy',1,face);
    const {actions,frame,pose}=paint(f);
    assert.equal(frame,actions.guard.frames[0]);
    assert.equal(pose.animationActive,true);
    assert.equal(paint(f,hooks,{...state,frame:58}).frame,frame);
    assert.equal(C.poseFor(f,0,state,hooks).moveSlot,'heavy');
    assert.equal(C.poseFor(f,0,state,{getMove:h.getMove}).versusMove,undefined);
    const alt=actor('snake','heavy',43,face,{costume:'nextgen'});
    const next=paint(alt);
    assert.ok(next.actions.walk.frames.includes(next.frame));
    assert.ok(R.getPlayableEntry('core__snake',alt));
  }
});

test('The standard Core command list keeps all wind-up locks, contacts and delayed rounds',()=>{
  let contacts=0,shots=0,aims=0;
  for(const id of runInContext('Object.keys(ROSTER)',h)){
    const f=h.actor(id,0);
    const names=new Set(['light','medium','heavy','sweep','launcher','airLight','airHeavy',
      'throw','super',f.special,f.secondary,f.backSpecial].filter(Boolean));
    for(const name of names){
      const m=h.getMove(f,name),p=m.projectile,ticks=new Set();
      for(let t=Math.max(1,m.startup-2);t<m.startup+m.active;t++)ticks.add(t);
      contacts+=m.active;
      if(m.telegraph){
        for(let t=1;t<m.startup;t++)ticks.add(t);
        aims++;
      }
      if(p){
        for(let i=0;i<(p.count||1);i++){
          const t=m.startup+i*(p.interval||1);
          ticks.add(t);
          if(t>1)ticks.add(t-1);
          shots++;
        }
      }
      for(const t of ticks){
        const owner={...f,attack:{name,t},animFrame:t,animKey:name};
        const pose=Object.freeze(C.poseFor(owner,t/60,state,hooks));
        assert.equal(api.pose(owner,pose,state,hooks),pose,id+' '+name+' '+t);
      }
    }
  }
  assert.ok(contacts>0&&shots>0&&aims>0);
});

test('An exact binding from a later wardrobe stays authoritative',()=>{
  const f=actor('snake','heavy',43,1,{costume:'nextgen'});
  assert.equal(paint(f).name,'walk0');
  h.CQC_PASS40_CORE_NATIVE_ORIGINS={poseFor:(actor,move,p)=>({...p,moveSlot:'heavy'})};
  try{assert.equal(paint(f).name,'punch2');}
  finally{h.CQC_PASS40_CORE_NATIVE_ORIGINS=undefined;}
});

test('A raised pistol returns to low ready and still points from the same cell at every release',()=>{
  for(const face of [1,-1]){
    assert.deepEqual(sequence('meryl_mgs4','lg_meryl_mgs4_D',face),
      [[1,'reload0'],[5,'shoot0'],[53,'reload0']]);
    assert.deepEqual(sequence('meryl_mgs4','super',face),
      [[1,'reload0'],[5,'shoot0'],[97,'reload0']]);
    for(const [id,name]of [['meryl_mgs4','super'],['johnny_mgs4','lg_johnny_mgs4_D']]){
      const m=h.getMove(actor(id,name,1,face),name);
      const {count=1,interval=1}=m.projectile;
      for(let i=0;i<count;i++){
        const at=m.startup+i*interval;
        for(const t of [at-1,at]){
          const f=actor(id,name,t,face),p=Object.freeze(C.poseFor(f,5,state,hooks));
          assert.equal(api.pose(f,p,state,hooks),p);
          assert.equal(paint(f).name,'shoot0');
        }
      }
    }
  }
});

test('Recovering gear uses the reserve drawing without replaying the walk or the real trigger',()=>{
  for(const face of [1,-1]){
    assert.deepEqual(sequence('snake_acid','acReplan',face),
      [[1,'walk0'],[4,'recover0'],[39,'guard0']]);
    assert.deepEqual(sequence('python_mpo','poCoolant',face),
      [[1,'walk0'],[4,'recover0'],[69,'guard0']]);
    const replan=sequence('snake_acid2','acReplan',face);
    assert.ok(replan.some(([,name])=>name==='recover0'));
    assert.equal(replan.filter(([,name])=>name.startsWith('walk')).length,1);
    for(const id of ['meryl_mgs4','johnny_mgs4']){
      const name='lg_'+id+'_Back';
      assert.deepEqual(sequence(id,name,face),[[1,'reload0']]);
      const scores=new Set();
      for(let t=1;t<=72;t++){
        const f=actor(id,name,t,face),p=Object.freeze(C.poseFor(f,t/60,state,hooks));
        const visual=api.pose(f,p,state,hooks);
        if(t<=3)assert.equal(visual,p);
        assert.equal(p.attackPhase,t===1?'active':'recovery');
        scores.add(JSON.stringify(h.CQC_CADENCE.score('core__'+id,visual)));
      }
      assert.ok(scores.size>=17);
    }
  }
});

test('The left AC!D 2 radio step lands on the measured rear heel of its own sheet',()=>{
  const radio=(t,side=-1)=>actor('snake_acid2','acReplan',t,side);
  const height=R.getPlayableEntry('core__snake_acid2').displayHeight,s=height/326;
  const hand=paint(radio(4)),call=paint(radio(8));
  assert.equal(paint(radio(3)).x,0);
  assert.equal(hand.name,'punch0');
  assert.equal(call.name,'recover0');
  assert.ok(Math.abs((hand.x+105.5*s)-146*s)<1e-6);
  assert.ok(Math.abs((call.x-.5*s)-75.5*s)<1e-6);
  for(const t of [4,8,42]){
    assert.equal(paint(radio(t,1)).x,0);
    assert.equal(paint(radio(t),{...hooks,renderOptions:{reducedMotion:true}}).x,0);
    assert.equal(paint(radio(t),{...hooks,renderOptions:{motion:false}}).x,0);
  }
});

test('Single-cell reloads bend and return while a revolver follows its original cylinder timing',()=>{
  const scores=new Set();
  for(let t=4;t<=56;t++){
    const f=actor('snake_mgs2','lg_snake_mgs2_Back',t),{pose,name}=paint(f);
    assert.equal(name,'reload0');
    assert.notEqual(pose.attackPhase,'active');
    scores.add(JSON.stringify(h.CQC_CADENCE.score('core__snake_mgs2',pose)));
  }
  assert.ok(scores.size>=14);
  for(let t=4;t<63;t++)assert.equal(paint(actor('null_mpo','poNullReload',t)).name,'parry0');
  for(let t=14;t<=84;t+=14){
    const f=actor('ocelot_mgs2','lg_ocelot_mgs2_Back',t),p=C.poseFor(f,t/60,state,hooks);
    assert.equal(api.pose(f,p,state,hooks),p);
  }
});

test('The Zanzibar bare-hand attacks and the pistol reload keep their own clocks',()=>{
  for(const name of ['zgBareHook','zgBareGuard']){
    const extra={zgLoadout:'fists'},f=actor('snake_mg2',name,1,1,extra),m=h.getMove(f,name);
    assert.equal(paint(f).pose.versusMove.kind,name==='zgBareHook'?'melee':'parry');
    for(let t=m.startup-2;t<m.startup+m.active;t++){
      const cmd=actor('snake_mg2',name,t,1,extra),p=C.poseFor(cmd,0,state,hooks);
      assert.equal(api.pose(cmd,p,state,hooks),p);
    }
  }
  for(const name of ['zgBareHook','zgBareGuard'])for(const side of [1,-1]){
    const f=actor('snake_mg2',name,1,side,{zgLoadout:'fists'}),m=h.getMove(f,name);
    const end=m.startup+m.active+m.recovery;
    for(let t=m.startup+m.active;t<=end;t++){
      const cmd=actor('snake_mg2',name,t,side,{zgLoadout:'fists'});
      const {frame,actions,x}=paint(cmd);
      assert.equal(frame,t<end-3?actions.attack.frames[0]:actions.walk.frames[0]);
      // Rear sole at contact and on the returning fist pose, source pixels.
      const [hit,arm,height]=side===1?[-75,-1,322]:[95.5,.5,298];
      const scale=R.getPlayableEntry('core__snake_mg2').displayHeight/height;
      if(t<end-3)assert.ok(Math.abs((x+arm*scale)-hit*scale)<1e-6);
      else assert.equal(x,0);
      const phase=C.poseFor(cmd,0,state,hooks);
      assert.equal(phase.attackPhase,'recovery');
      assert.equal(api.pose(cmd,phase,state,{...hooks,renderOptions:{motion:false}}),phase);
      assert.equal(api.pose(cmd,phase,{...state,grapple:{}},hooks),phase);
    }
  }
  // The original pistol sheet stores hand-at-belt and hands-together
  // as the two recovery cells of separate clips.
  const clip=n=>({frames:Array.from({length:n},()=>({}))});
  const owner={uid:'core__raiden_mgs2',actions:{attack:clip(4),shoot:clip(4),recover:clip(2)},
    actionMap:{special:'shoot',utility:'recover'},
    phaseMap:{shoot:{recovery:[3]},recover:{recovery:[1]}}};
  for(const [t,expected]of [[4,'attack'],[12,'special'],[43,'utility']]){
    const f=actor('raiden_mgs2','reload',t,1,{stance:'gun'}),p=C.poseFor(f,0,state,hooks);
    const visual=api.pose(f,p,state,hooks,owner);
    assert.equal(visual.moveSlot,expected);
    if(t>4)assert.equal(visual.phaseProgress,0);
    assert.equal(api.pose(f,p,state,hooks,{...owner,uid:'core__snake'}),p);
  }
});

test('Reduced, classic, preview, airborne and scripted poses bypass every interval',()=>{
  for(const [id,name,t]of [['meryl_mgs4','heavy',1],['snake_acid','acReplan',14],
    ['meryl_mgs4','lg_meryl_mgs4_Back',48],['snake_mgs2','lg_snake_mgs2_Back',18],['snake_mg2','zgBareHook',1]]){
    const f=actor(id,name,t,1,{zgLoadout:'fists'}),p=Object.freeze(C.poseFor(f,0,state,hooks));
    assert.notEqual(api.pose(f,p,state,hooks),p);
    for(const renderOptions of [undefined,{preview:true},{motion:false},{reducedMotion:true}]){
      assert.equal(api.pose(f,p,state,{...hooks,renderOptions}),p);
    }
    for(const extra of [{phase:'intro'},{phase:'roundEnd'},{grapple:{}},{boss:{}},{finale:{transition:1}}]){
      assert.equal(api.pose(f,p,{...state,...extra},hooks),p);
    }
    for(const extra of [{hitstun:1},{blockstun:2},{knockdown:3},{y:4},{attack:null}]){
      assert.equal(api.pose({...f,...extra},p,state,hooks),p);
    }
    h.matchMedia=()=>({matches:true});
    try{assert.equal(api.pose(f,p,state,hooks),p);}finally{delete h.matchMedia;}
    h.localStorage={getItem:()=>JSON.stringify({settings:{motion:false}})};
    try{assert.equal(api.pose(f,p,state,hooks),p);}finally{delete h.localStorage;}
  }
  h.CQC_INTERVALLES_CORE=undefined;
  try{assert.equal(paint(actor('meryl_mgs4','heavy',1)).name,'punch0');}
  finally{h.CQC_INTERVALLES_CORE=api;}
});
