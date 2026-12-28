import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync('public/cqc/src/cqc-sprite-renderer.js','utf8');
function renderer(extra={}) {
  const root=vm.createContext(extra);
  vm.runInContext(source,root);
  return root.CQC_COMBAT_SPRITES.selectFrame;
}
const select=renderer();
const move={kind:'projectile',tag:'precision',startup:4,active:2,recovery:6};
function pose(phase,def=move,slot='special') {
  const t={startup:1,active:def.startup,recovery:def.startup+def.active}[phase];
  return {versusMove:def,moveTag:def.tag,moveKind:def.kind,moveSlot:slot,
    attackPhase:phase,animationActive:true,attackTime:t/60,phaseProgress:phase==='startup'?t/def.startup:0};
}
function clip(...cells) {
  return {frames:cells.map(i=>({file:'image.png',rect:[i,0,1,1]})),fps:60,loop:false};
}
function actor(attack=clip(5)) {
  return {uid:'test',actionMap:{special:'attack',utility:'reload'},
    actions:{idle:clip(0,1),crouch:clip(1,2),guard:clip(3),walk:clip(4),
      attack,reload:clip(6,0),ko:clip(8),hit:clip(9)}};
}
const cell=selection=>selection.frame.rect[0];
function sequence(entry,read=select) {
  return ['startup','active','recovery'].map(p=>cell(read(entry,pose(p))));
}

test('Versus excludes both idle cells and keeps each direction on its own sheet',()=>{
  const right=actor(),left=actor(clip(10));
  left.actions.guard=clip(13);
  left.actions.crouch=clip(12);
  assert.deepEqual(sequence(right),[2,5,3]);
  assert.deepEqual(sequence(left),[12,10,13]);
  assert.deepEqual(sequence(right),[2,5,3]);
  assert.equal(cell(select(right,{...pose('startup'),versusMove:undefined})),5);
});

test('Authored startup, both active frames and recovery keep their exact timings',()=>{
  const e=actor(clip(5,6,7,8));
  e.phaseMap={attack:{startup:[0],active:[1,2],recovery:[3]}};
  const saved=JSON.stringify(e);
  assert.deepEqual(sequence(e),[5,6,8]);
  assert.equal(cell(select(e,{...pose('active'),phaseProgress:0.5})),7);
  assert.equal(JSON.stringify(e),saved);
});

test('A missed clip cell takes priority over a borrowed pose and preserves a unique preparation',()=>{
  const e=actor(clip(5,6,7));
  e.phaseMap={attack:{startup:[0],active:[1],recovery:[0]}};
  assert.deepEqual(sequence(e),[5,6,7]);
  const extra=select(e,pose('recovery'));
  assert.equal(extra.action,'attack');
  extra.index=423;
  assert.equal(select(e,pose('recovery')).index,2);
});

test('A one-tick utility on an idle cell holds the actual reload at the effect',()=>{
  const e=actor(),def={...move,kind:'reload',tag:'',active:1};
  e.phaseMap={reload:{startup:[0],active:[1],recovery:[1]}};
  const read=p=>cell(select(e,pose(p,def,'utility')));
  assert.deepEqual(['startup','active','recovery'].map(read),[2,6,3]);
  assert.equal(cell(select(e,pose('active',{...def,active:2},'utility'))),0);
});

test('Hit, knock-out, get-up, archived sheets and an explicit score take precedence',()=>{
  const e=actor();
  for(const [state,want] of [['hit',9],['ko',8],['getup',5]]) {
    assert.equal(cell(select(e,{...pose('startup'),[state]:true})),want);
  }
  assert.deepEqual(sequence({...e,archiveActionFrame:{}}),[5,5,5]);
  assert.deepEqual(sequence({...e,versusBeats:{special:{startup:'walk'}}}),[4,5,5]);
});

test('A reviewed visual slot allows steps but its active frame and timed bursts remain authoritative',()=>{
  const e=actor(),pinned={requested:'attack',action:'attack',frame:e.actions.attack.frames[0],
    presentation:'reviewed-pass46-exact-visual-slot'};
  const read=renderer({CQC_PASS40_VS_DELAYED_BURSTS:{selectFrame:()=>pinned}});
  assert.deepEqual(sequence(e,read),[2,5,3]);
  assert.equal(read(e,pose('active')),pinned);
  pinned.presentation='reviewed-p46-delayed-burst-source-frame';
  for(const phase of ['startup','active','recovery']) assert.equal(read(e,pose(phase)),pinned);
});

test('P44 pins an unmapped walking clip to zero. Use its other step in preparation.',()=>{
  const e=actor();
  e.actions.walk=clip(4,7);
  const pinned={requested:'walk',action:'walk',frame:e.actions.walk.frames[0],
    presentation:'reviewed-pass44-exact-visual-slot'};
  const read=renderer({CQC_PASS40_VS_DELAYED_BURSTS:{selectFrame:()=>pinned}});
  const def={...move,kind:'mobility',tag:'movement',active:18,recovery:23};
  assert.deepEqual(['startup','active','recovery'].map(p=>cell(read(e,pose(p,def)))),[7,4,3]);
});

test('A distinct recovery stays eligible for a missed contact after a new preparation',()=>{
  const e=actor(clip(5,6));
  e.phaseMap={attack:{startup:[0],active:[0],recovery:[1]}};
  const recovery=select(e,pose('recovery',{...move,active:1}));
  assert.equal(cell(recovery),6);
  assert.equal(recovery.transition,true);
});

test('The camera sees the stance but the telegraph, walls and ceiling keep their simulation bounds',()=>{
  const e=actor(),f={uid:e.uid};
  e.displayHeight=e.baseFrameHeight=e.facing=1;
  for(const [name,clip] of Object.entries(e.actions))for(const frame of clip.frames){
    frame.rect[2]=frame.rect[3]=name==='crouch'?100:30;
    frame.pivot=[.5,1];
  }
  const root=vm.createContext({CQC_COMBAT_SPRITES:{getEntry:()=>e,selectFrame:select}});
  vm.runInContext(readFileSync('public/cqc/src/cqc-pass19-versus-spatial.js','utf8'),root);
  const space=root.CQC_PASS19_VERSUS_SPATIAL;
  const p={f,face:1,life:100,attack:{t:1,name:'special',def:move},x:0,y:-100};
  const state={a:p,b:p,frame:1,spatialArena:{left:0,right:800,extended:true}};
  assert.equal(space.poseFor(p,1).versusMove,undefined);
  assert.equal(space.selectedSource(p).frame,e.actions.attack.frames[0]);
  assert.ok(Math.abs(space.frameBounds(p,1).left+56)<1e-8);
  assert.ok(Math.abs(space.clampActor(state,p,0)-16.8)<1e-8);
  assert.equal(space.worldCeiling(state),-590);
});

test('Telegraphed firearms return to the aimed shot for the final part of startup',()=>{
  const e=actor();
  e.actionMap.special='shoot';
  e.actions.shoot=clip(21);
  const p=pose('startup',{...move,telegraph:true,startup:39,active:1});
  assert.equal(cell(select(e,{...p,phaseProgress:23/39})),2);
  assert.equal(cell(select(e,{...p,phaseProgress:24/39})),21);
});

test('All six reviewed P47/P48 aiming lines accept the installed profile, never a modified weapon',()=>{
  const root=vm.createContext({});
  for(const name of ['core','archives','renforts','npc','extra','']){
    vm.runInContext(readFileSync('public/cqc/src/cqc-styles'+(name?'-'+name:'')+'.js','utf8'),root);
  }
  const canonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  let count=0;
  for(const file of ['cqc-pass46-native-batch-index-v1','cqc-p48-zombies-20261212']){
    const text=readFileSync('public/cqc/src/'+file+'.js','utf8');
    const raw=text.match(/const declarations=(JSON\.parse\(.*\));/)[1];
    for(const spec of vm.runInNewContext(raw)){
      const {uid,combatCanonical,moveCanonical,slot}=spec;
      const f={uid,combat:JSON.parse(combatCanonical)};
      root.CQC_STYLES.install([f]);
      const move=f.combat.moves[slot];
      const check=(combat,m)=>root.CQC_STYLES.matchesReview(uid,combat,combatCanonical,canonical,slot,moveCanonical,m,move);
      assert.equal(check(f.combat,move),true,uid);
      assert.equal(check(f.combat,{...move,startup:move.startup+1}),false,uid);
      assert.equal(check({...f.combat,links:[]},move),false,uid);
      count++;
    }
  }
  assert.equal(count,6);
});

test('Sam steps into his focus, holds the approved charge and returns to guard without striking',()=>{
  const e=actor();
  e.uid='core__sam';
  e.actionMap.specialForward='charge';
  e.actions.charge=clip(21,21,3);
  e.phaseMap={charge:{startup:[0],active:[1],recovery:[2]}};
  const read=renderer({CQC_PASS40_VS_DELAYED_BURSTS:{selectFrame:(entry,p)=>{
    const i=e.phaseMap.charge[p.attackPhase][0];
    return {action:'charge',requested:'charge',frame:entry.actions.charge.frames[i],index:i,
      presentation:'reviewed-pass43-sam-focus-source-frame'};
  }}});
  const def={kind:'buff',tag:'focus',startup:28,active:1,recovery:26};
  const at=t=>cell(read(e,{...pose(t<28?'startup':t===28?'active':'recovery',def,'specialForward'),phaseProgress:t/28}));
  assert.deepEqual([1,9,10,27,28,29].map(at),[4,4,21,21,21,3]);
});
