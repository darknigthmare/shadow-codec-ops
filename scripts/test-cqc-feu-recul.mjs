import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

// The two native cells use different source heights, pivots and facing.
const cells=[
  {sign:1,height:354,rect:[41,706,323,362],foot:[.41795437877791725,357],tip:[314,69],
    origin:{forward:121.76095238886906,height:195.90508474576274}},
  {sign:-1,height:343,rect:[55,714,324,352],foot:[.589579171303559,347],tip:[5,74],
    origin:{forward:130.59619615675402,height:191.65714285714284}}
];
function setup(){
  const r=vm.createContext({});
  for(const name of ['projectile-flight','cadence'])vm.runInContext(readFileSync(
    new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8'),r);
  const uid='core__meryl_mgs1';
  const move={id:uid+'::super',kind:'projectile',slot:'super',tag:'ballistic',startup:35,
    projectileOrigin:Object.fromEntries(cells.map(q=>[q.sign,q.origin]))};
  const entry={uid,facing:1};
  for(const {rect,foot,sign} of cells){
    const frame={rect,pivot:[foot[0],foot[1]/rect[3]]};
    entry[sign>0?'actions':'oppositeActions']={frame};
  }
  r.CQC_COMBAT_SPRITES={getPlayableEntry:id=>id===uid?entry:null,selectFrame:(e,p)=>{
    assert.equal(p.attackPhase,'active');assert.equal(p.moveSlot,'super');
    return {frame:e.actions.frame};
  }};
  const pose={attackPhase:'recovery',moveSlot:'super',versusMove:move};
  return {r,move,entry,pose};
}

test('Meryl releases the same six rounds while the flash follows the pistol in either view',()=>{
  const {r,entry,pose}=setup(),F=r.CQC_PROJECTILE_FLIGHT;
  for(const {sign,height,tip,rect} of cells){
    const {frame}=sign===1?entry.actions:entry.oppositeActions;
    const p=F.authoredTip(frame,sign,215/height,pose);
    assert.ok(Math.abs(p[0]-tip[0]-rect[0])<1e-8&&Math.abs(p[1]-tip[1]-rect[1])<1e-8);
    assert.equal(F.authoredTip({...frame},sign,215/height,pose),null);
    assert.equal(F.authoredTip(frame,-sign,215/height,pose),null);
    assert.equal(F.authoredTip(frame,sign,215/height,{...pose,attackPhase:'active'}),null);
    assert.equal(F.authoredTip(frame,sign,215/height,{...pose,versusMove:{...pose.versusMove,tag:'rocket'}}),null);
    assert.equal(F.authoredTip(frame,sign,216/height,pose),null);
    const owner=Object.freeze({slot:'p1',face:sign,attack:{id:3,t:0,def:pose.versusMove}});
    for(let i=0;i<6;i++){
      const p1={...owner,attack:{...owner.attack,t:35+i*6+1}};
      const shot=Object.freeze({burstId:3,owner:'p1',def:pose.versusMove,age:2,vx:sign*21,vy:0});
      assert.deepEqual({...F.release(p1,[shot])},{age:1,angle:0});
    }
  }
});

test('Only the hand carrying the gun supplies the live tip in a match and in the Codex',()=>{
  const {r,entry,pose}=setup();
  for(const {sign,height,rect} of cells){
    const {frame}=sign===1?entry.actions:entry.oppositeActions;
    for(const source of ['engine-versus-owner','codex','other']){
      let layer=0;
      const c={save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},rect(){},
        moveTo(){},lineTo(){},closePath(){},clip(){},drawImage(){layer++},
        getTransform(){return {a:1,b:0,c:0,d:1,e:layer*200,f:0}}};
      const motion={source},model={sign,width:200*rect[2]/rect[3],kind:'roll',body:[104,116,22,0],arm:[115,47,19,80]};
      const state={...pose,entityKey:source==='codex'?'codex-test':'player-test'};
      r.CQC_CADENCE.paint(c,frame,{},215/height,model,{tilt:-2,arm:-3,drop:1,nod:0},motion,state);
      assert.equal(layer,3);
      if(source==='other')assert.equal(motion.barrel,undefined);
      else assert.ok(motion.barrel.x>400&&motion.barrel.x<600);
    }
  }
});

test('Only returning to an unmarked cell on the original sheet cuts off the residual flash',()=>{
  const {r,entry,pose}=setup(),F=r.CQC_PROJECTILE_FLIGHT;
  const lowered={rect:[0,0,320,350],pivot:[.5,.9]},known={},other={};
  entry.actions.recover={frames:[lowered]};
  assert.equal(F.authoredTip(lowered,1,1,pose,known),null);
  assert.equal(known.muzzleHidden,true);
  assert.equal(F.authoredTip({...lowered},1,1,pose,other),null);
  assert.equal(other.muzzleHidden,undefined);
});
