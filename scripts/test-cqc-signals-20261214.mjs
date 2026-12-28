import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const images=[];
class Image {
  complete=true;
  naturalWidth=96;
  constructor(){images.push(this);}
}
const scope={Image,CQC_PASS19_WORLD_SCALE:{height:f=>({pixels:f.height})}};
runInNewContext(read('src/cqc-signals.js'),scope);
const {cue,draw}=scope.CQC_SIGNALS;
function bout(type='observeMiss',actor=0){
  const player=slot=>({slot,actorId:'u'+slot,life:50,x:320+slot*600,y:560,f:{height:232}});
  return {phase:'fight',frame:30,events:[{frame:21,type,actor,target:1-actor}],a:player(0),b:player(1)};
}
const project=v=>v,box=p=>({y:p.y-230,h:230,w:78});

test('Versus loads two local SVGs, paints after the HUD and preloads only once',()=>{
  const html=read('modules/unified-versus-v055.html');
  assert.equal(images.length,2);
  for(const img of images)assert.match(read(img.src.slice(3)),/viewBox="0 0 96 144"/);
  assert.equal(html.split('../src/cqc-signals.js').length,2);
  assert.ok(html.indexOf('window.CQC_SIGNALS.draw(')>html.indexOf('drawHud(c,s);'));
});
test('Feedback belongs to the correct side, including a broken guard and a reversed throw',()=>{
  for(const actor of [0,1]){
    for(const type of ['mark','observe','tagInterrupted','mineMiss','observeMiss','throwTech','guardBreak','parry']){
      const s=bout(type,actor);
      const recipient=['guardBreak','throwTech','parry'].includes(type)?1-actor:actor;
      const [owner,other]=recipient?[s.b,s.a]:[s.a,s.b];
      assert.equal(cue(s,owner)?.mark,type.endsWith('Miss')?'?':'!',type);
      assert.equal(cue(s,other),null);
    }
  }
  assert.equal(cue(bout('damage'),bout().a),null);
});
test('Only the latest valid event is displayed, bounded by the round, team and simulation tick',()=>{
  const s=bout();
  s.events.push({frame:30,actor:0,type:'observe'});
  s.events.push({frame:32,actor:0,type:'observeMiss'});
  assert.equal(cue(s,s.a).mark,'!');
  s.events.pop();
  s.frame=74;
  assert.equal(cue(s,s.a).age,44);
  assert.equal(cue({...s,frame:75},s.a),null);
  assert.equal(cue({...s,finished:true},s.a),null);
  assert.equal(cue({...s,phase:'intro'},s.a),null);
  assert.equal(cue(s,{...s.a,life:0}),null);
  for(const type of ['roundReset','tagComplete','knockoutTag']){
    assert.equal(cue({...s,events:[...s.events,{frame:74,type,actor:0}]},s.a),null);
  }
  s.events[1].actorId='old';
  assert.equal(cue(s,s.a),null);
});
test('A paused frame is stable and camera projection preserves the glyph and the caption',()=>{
  const s=bout();
  s.a.feedbackT=37;
  const calls=[];
  const ctx={canvas:{width:1280,height:720},globalAlpha:1,save(){},restore(){},drawImage(...args){calls.push(args);}};
  const before=JSON.stringify(s);
  const frame=()=>draw(ctx,s,project,project,box,{reducedMotion:true});
  const [first]=frame();
  assert.deepEqual(first,frame()[0]);
  assert.ok(first.bottom<s.a.y-s.a.f.height*1.12-24);
  assert.equal(first.height,64);
  assert.equal(calls.length,2);
  assert.equal(JSON.stringify(s),before);
  const [moved]=draw(ctx,s,x=>x+55,y=>y-9,box,{noFlash:true});
  assert.equal(moved.x-first.x,55);
  assert.equal(first.bottom-moved.bottom,9);
  s.a.f.height=572;
  s.a.x=1278;
  const [giant]=frame();
  assert.ok(giant.bottom-giant.height>=126);
  assert.ok(giant.x+giant.height/3<=1280);
  const [picture]=calls[0];
  picture.complete=false;
  try{assert.equal(frame().length,0);}finally{picture.complete=true;}
});

test('Dojo follows a real fuse after floor and wall ricochets without mutating play',()=>{
  const {trajectory}=scope.CQC_SIGNALS;
  const s={spatialArena:{left:-1200,right:1850}};
  const q={x:1882,y:556,vx:6,vy:2,age:1,life:66,bounces:1,owner:1,
    def:{fuse:4,gravity:.25,radius:81,tag:'explosive'}};
  const before=JSON.stringify(q),t=trajectory(s,q,568);
  assert.equal(t.ticks,3);assert.equal(t.radius,81);
  assert.equal(t.points[0].bounce,true);
  assert.ok(Math.abs(t.x-(1885-6*.7*2))<1e-8);
  assert.ok(Math.abs(t.y-(558-2.25*.46*2+.25))<1e-8);
  assert.equal(JSON.stringify(q),before);
  assert.equal(trajectory(s,{...q,bounces:0},568),null);
  // A fuse on the last tick detonates before the wall can remove a shell.
  assert.equal(trajectory(s,{...q,age:3,bounces:0},568).x,1888);
  for(const changed of [{delay:2},{age:0},{dead:true},{life:0},{x:NaN},{y:-210}]){
    assert.equal(trajectory(s,{...q,...changed},568),null);
  }
  for(const changed of [{homing:.1},{returnAt:1},{fuse:0},{fuse:700}]){
    assert.equal(trajectory(s,{...q,life:800,def:{...q.def,...changed}},568),null);
  }
});

test('Dojo uses live smoke dimensions, groups simultaneous labels and projects through the camera',()=>{
  const s=bout();
  runInNewContext(read('src/cqc-pass19-smoke-mechanics.js'),scope);
  const shot={age:1,life:90,x:600,y:440,owner:0,vx:10,vy:-2,def:{tag:'smoke',kind:'projectile',smokeRadius:200,fuse:31}};
  s.projectiles=[shot,{...shot,x:601},{...shot,delay:1},{...shot,age:0}];
  const before=JSON.stringify(s),ellipses=[],labels=[];
  const c={canvas:{width:1280,height:720},save(){},restore(){},beginPath(){},arc(){},fill(){},stroke(){},setLineDash(){},
    moveTo(){},lineTo(){},fillRect(){},ellipse(...a){ellipses.push(a);},fillText(...a){labels.push(a);}};
  const view={toX:x=>x*.5+90,toY:y=>y*.5+110,zoom:.5};
  const guides=scope.CQC_SIGNALS.drawTrajectories(c,s,view,568);
  assert.equal(guides.length,2);assert.equal(guides[0].radius,180);
  assert.equal(ellipses.length,1);assert.deepEqual(ellipses[0].slice(0,4),[540,300,90,90*1.15]);
  assert.equal(labels.length,1);assert.equal(labels[0][0],'J1 · 0,50 s');
  assert.equal(JSON.stringify(s),before);
});

test('The three box crews seat each native tube on the same axis used for emission',()=>{
  const local={};
  runInNewContext(read('src/cqc-pass35-pw-box-articulation.js'),local);
  const rig=local.CQC_PASS35_PW_BOX_ARTICULATION;
  const layouts=rig.layouts().filter(row=>row.barrel?.emitterAdmitted);
  assert.equal(layouts.length,4);
  for(const row of layouts){
    const [file,str]=row.key.split('#'),rect=str.split(',').map(Number);
    const frame={file,rect,pivot:row.sourcePivot,sha256:row.sha256};
    for(const uid of rig.tankUIDs){
      const pose={boxFireAge:0,attackPhase:'active'},factor=.54;
      const shot=rig.inspect(uid,frame,pose,{factor,requested:'shoot'});
      const point=rig.weaponPoint(uid,frame,pose,factor),tube=shot.parts.find(p=>p.id==='cardboard_cannon_tube');
      const [x,y]=tube.pivot,[dx,dy]=tube.translation,cs=Math.cos(tube.rotation),sn=Math.sin(tube.rotation);
      const project=([u,v])=>[(x+(u-x)*cs-(v-y)*sn+dx-rect[2]*frame.pivot[0])*factor,
        (y+(v-y)*cs+(u-x)*sn+dy-rect[3]*frame.pivot[1])*factor];
      const [tx,ty]=project(row.barrel.tip),[bx,by]=project(row.barrel.base);
      assert.ok(Math.hypot(tx-point.x,ty-point.y)<1e-8);
      assert.ok(Math.abs(Math.sin(Math.atan2(ty-by,tx-bx)-point.angle))<1e-8);
      assert.ok(Math.abs(Math.sin(point.angle))<.035);
      assert.equal(Math.sign(Math.cos(point.angle)),row.side==='right'?1:-1);
      const still=rig.inspect(uid,frame,{...pose,hit:true},{requested:'shoot'});
      assert.equal(still.barrel.recoil,0);assert.equal(still.barrel.rotation,0);
      assert.equal(rig.weaponPoint(uid,frame,{...pose,ko:true},factor),null);
      assert.equal(rig.weaponPoint(uid,{...frame,sha256:'other'},pose,factor),null);
    }
  }
});

test('All 21 alternate Box Tank mounts retain the native release, the selected sheet and the same planted feet',()=>{
  const local={window:{}};
  runInNewContext(read('src/cqc-pass35-pw-box-articulation.js'),local);
  const rig=local.CQC_PASS35_PW_BOX_ARTICULATION;
  local.CQC_COMBAT_SPRITE_CATALOG={entries:Object.fromEntries(rig.tankUIDs.map(uid=>[uid,{}]))};
  runInNewContext(read('src/cqc-pass20-pw-box-corrections.js'),local);
  runInNewContext(read('src/cqc-releve-actions.js'),local);
  const getEntry=uid=>local.CQC_COMBAT_SPRITE_CATALOG.entries[uid];
  local.CQC_COMBAT_SPRITES={getEntry};
  const costumes=Object.values(local.window).flat().filter(r=>rig.tankUIDs.includes(r.uid));
  assert.equal(costumes.length,21);
  const shafts=new Set();
  for(const {uid,id:costume,sheet} of costumes){
    const base=getEntry(uid),{file,sha256,standingHeight,cells:{guard}}=sheet;
    const frame={file,sha256,pivot:guard.pivot,rect:[guard.x,guard.y,guard.w,guard.h]};
    const entry={uid,facing:1,mirror:true,displayHeight:base.displayHeight,
      sourceFrameHeights:{[file]:standingHeight},actions:{guard:{frames:[frame]}}};
    const m={kind:'projectile',startup:25,count:3,interval:14};
    const a={def:m,t:m.startup};
    const actor={f:{uid,costume},attack:a,hit:0,life:100};
    const pose=()=>({versusMove:m,versusAttack:a,boxFireAge:rig.fireAge(actor)});
    const mount=(face=1,p=pose())=>rig.archiveMount(entry,face,p,costume);
    assert.ok(rig.ownsProjectile(actor,m));
    assert.equal(rig.ownsProjectile({f:{uid,costume:'other'}},m),false);
    assert.equal(rig.ownsProjectile(actor,{kind:'melee'}),false);
    assert.equal(mount(1,{...pose(),hit:true}),null);
    assert.equal(mount(1,{...pose(),ko:true}),null);
    assert.equal(mount(1,{...pose(),getup:true}),null);
    assert.equal(mount(1,{...pose(),versusAttack:{def:{...m},t:a.t}}),null);
    assert.equal(rig.archiveMount(entry,1,pose(),'original'),null);
    frame.sha256='unreviewed';assert.equal(mount(),null);frame.sha256=sha256;
    frame.rect[0]++;assert.equal(mount(),null);frame.rect[0]--;
    for(const face of [-1,1]){
      const group=face===base.facing?base.actions:base.oppositeActions;
      const origin=mount(face).pivot;
      let release;
      for(let tick=12;tick<=58;tick++){
        a.t=tick;
        const p=pose(),value=mount(face,p),{point,pivot,joint,rotation,factor,sourceTipXY}=value;
        const elapsed=tick-m.startup;
        assert.equal(p.boxFireAge,elapsed<0||elapsed%14>8?null:elapsed%14);
        assert.equal(point.sourceFile,file);
        assert.equal(point.sourceSHA256,sha256);
        assert.deepEqual(pivot,origin);
        assert.deepEqual(frame.rect,[guard.x,guard.y,guard.w,guard.h]);
        const [u,v]=sourceTipXY.map((n,i)=>(n-frame.rect[i+2]*frame.pivot[i])*factor-pivot[i]);
        const x=joint[0]+u*Math.cos(rotation)-v*Math.sin(rotation);
        const y=joint[1]+u*Math.sin(rotation)+v*Math.cos(rotation);
        assert.ok(Math.hypot(x-face*point.x,y-point.y)<1e-10);
        assert.ok(Math.abs(Math.sin(Math.atan2(y-joint[1],face*(x-joint[0]))-point.angle))<1e-10);
        if(p.boxFireAge===0){
          const f=group.shoot.frames[tick===m.startup?1:2];
          const target=rig.weaponPoint(uid,f,p,base.displayHeight/base.sourceFrameHeights[f.file]);
          assert.equal(point.x,target.x);assert.equal(point.y,target.y);assert.equal(point.angle,target.angle);
          release=point.recoil;
          assert.ok(release>0);
        }
        if(p.boxFireAge===1)assert.ok(point.recoil<release&&point.recoil>0);
      }
    }
    shafts.add(file);
    actor.hit=1;assert.equal(rig.fireAge(actor),null);
    actor.hit=0;actor.life=0;assert.equal(rig.fireAge(actor),null);
  }
  assert.equal(shafts.size,21);
});
