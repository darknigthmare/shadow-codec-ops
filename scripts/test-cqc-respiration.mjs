import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const versus=read('modules/unified-versus-v055.html');
const h={};
h.window=h;
for(const name of ['gestes','cadence'])runInNewContext(read('src/cqc-'+name+'.js'),h);
const {score,register,lookup,draw,sustain}=h.CQC_CADENCE;
const pose=(t,more={})=>({restFrame:t,nativeSpriteMotion:{worldX:420,velocityX:0},...more});
const idle=(uid,t,kind='roll')=>score(uid,pose(t),null,kind);
// Includes late registration of 27 assemblies and the extra infantry slot.
const roster=Object.keys(h.CQC_GESTES);
const actor=roster[0];

test('Standing poses load once in Versus and Core without hiding a contact',()=>{
  for(const page of [versus,read('modules/core-v032.html')]){
    const tag='../src/cqc-cadence-repos.js';
    assert.equal(page.split(tag).length,2);
    assert.ok(page.indexOf(tag)>page.indexOf('../src/cqc-cadence-reperes.js'));
  }
  let poses;
  runInNewContext(read('src/cqc-cadence-repos.js'),{CQC_CADENCE:{register(rows,restOnly){
    assert.equal(restOnly,true);
    poses=rows;
  }}});
  const seen=new Set();
  let collars=0,devices=0,cords=0;
  for(const [sha,sign,kind,...rows] of poses){
    assert.match(sha,/^[a-f0-9]{64}$/);assert.ok(sign===1||sign===-1);assert.ok(kind);
    assert.ok(rows.length>0);
    for(const [x,y,w,height,body,neck] of rows){
      const key=[sha,x,y,w,height].join(':');
      assert.ok(!seen.has(key),key);seen.add(key);
      assert.ok(x>=0&&y>=0&&w>0&&height>0,key);
      const [cx,cy,r,seam,gain]=body;
      assert.ok([cx,cy,r,gain,...seam,...(neck||[])].every(Number.isFinite),key);
      assert.ok(seam.length%2===0&&gain>0&&gain<=50,key);
      if(neck)collars++;
      if(body[5]){
        devices++;
        assert.equal(body[5].length,2,key);
        for(const [x0,y0,jx,jy,radius,path,sole,tips] of body[5]){
          cords++;
          assert.ok([x0,y0,jx,jy,radius,sole,...path,...tips].every(Number.isFinite),key);
          assert.ok(radius>0&&jy>y0&&sole>jy&&sole<=200,key);
          assert.ok(path.length>=6&&path.length%2===0&&tips.length>=2&&tips.length%2===0,key);
        }
      }
    }
  }
  assert.equal(new Set(poses.map(row=>row[0])).size,1889);
  assert.equal(seen.size,4802);
  assert.equal(collars,2857);
  assert.equal(devices,20);
  assert.equal(cords,40);
});

test('Local stances hold four ticks, loop, and are independent of seek order',()=>{
  const patterns=new Set();
  for(const uid of roster){
    const steps=[];
    for(let i=0;i<20;i++){
      const n=4*i;
      const v=idle(uid,n);
      assert.deepEqual(v,idle(uid,n+3),uid);
      assert.ok(Object.values(v).every(Number.isFinite));
      assert.ok(Math.abs(v.tilt)<4&&v.drop>=0&&v.drop<3.6);
      steps.push(JSON.stringify(v));
    }
    assert.ok(new Set(steps).size>=18,uid);
    patterns.add(steps.join());
    for(const i of [19,1,7,0])assert.equal(JSON.stringify(idle(uid,i*4)),steps[i]);
    const cycle=h.CQC_CADENCE.restTicks(uid);
    assert.ok(cycle%8===0&&cycle>=8*26&&cycle<=8*50);
    for(const n of [0,1,7,19])assert.equal(JSON.stringify(idle(uid,cycle+4*n)),steps[n],uid);
  }
  assert.equal(roster.length,382);
  assert.ok(patterns.size>40);
});

test('Actuators retain the weapon bearing and animals use a shorter head movement',()=>{
  for(const t of [0,32,64,92,136,224]){
    const servo=idle(actor,t,'metal');
    assert.equal(servo.nod,0);assert.equal(servo.arm,0);
    assert.notDeepEqual(servo,idle(actor,t,'fauna'));
    assert.notDeepEqual(servo,idle(actor,t));
  }
});

test('No ambient clock in previews, jump, walk, rituals, recovery or reduced motion',()=>{
  for(const more of [{nativeSpriteMotion:null},{restFrame:NaN},{restFrame:-1},{restFrame:Infinity},
    {ko:true},{getup:true},{jump:true},{walk:true},{ritual:{}},{attack:true},{moveSlot:'throw'},
    {motion:false},{reducedMotion:true},{hit:true},{guard:true},{crouch:true}]){
    assert.equal(score(actor,pose(20,more)),null,JSON.stringify(more));
  }
  const action={hit:true,hitTime:4/60};
  assert.deepEqual(score(actor,pose(192,action)),score(actor,action));
  assert.deepEqual(score(actor,pose(120,{frame:6,guard:true})),score(actor,pose(24,{frame:6,guard:true})));
});

test('Ambient-only cells cannot replace a firing or contact cell, even with an identical rectangle',()=>{
  const sha='a'.repeat(64),rect=[1,1,100,100];
  const frame=()=>({sha256:sha,rect});
  const sheet=(height)=>[[sha,1,'roll',[...rect,[100,height,16,[55,80,145,80],36]]]];
  register(sheet(79),true);
  const a=frame();
  assert.equal(lookup(a).restOnly,true);
  const b={frame:a},active={animationActive:true,attackPhase:'active',phaseProgress:0,attack:true};
  assert.equal(draw({}, {uid:actor},b,{},1,pose(8,active)),false);
  assert.equal(draw({}, {uid:actor},b,{},1,pose(8,{frame:6,guard:true})),false);
  assert.equal(lookup({...a,rect:[1,2,100,100]}),null);
  const original={frame:frame()};
  const burst={...active,versusMove:{kind:'projectile',count:3,interval:7,recovery:24,active:1},
    moveSlot:'special',attackPhase:'recovery',phaseProgress:1/24};
  assert.equal(sustain({uid:actor},burst,original,()=>b),original);
  register(sheet(80));register(sheet(81),true);
  assert.equal(lookup(frame()).body[1],80);
  assert.equal(lookup(frame()).restOnly,false);
});

test('Core idle uses the simulation owner only while rendering a live duel',()=>{
  const g={};g.window=g;
  for(const name of ['sprite-renderer','cadence','pass16-core-sprites']){
    runInNewContext(read('src/cqc-'+name+'.js'),g);
  }
  const fighter={id:'solid',x:370,vx:0,health:9000,vigilance:10000,animFrame:68,animKey:'idle'};
  const get=(patch={},renderOptions={},state={phase:'fight'})=>g.CQC_PASS16_CORE_SPRITES.poseFor(
    {...fighter,...patch},23,state,{renderOptions});
  assert.equal(get().restFrame,68);
  assert.equal(get().nativeSpriteMotion.worldX,370);
  for(const patch of [{health:0},{animKey:'jumpRise'},{animKey:'hurt'},{animKey:'walkForward'},
    {crouch:true},{blocking:true},{animKey:'guard'},{animKey:'getup'},{blockstun:3}]){
    assert.equal(get(patch).restFrame,undefined);
  }
  for(const opts of [{preview:true},{reducedMotion:true},null])assert.equal(get({},opts).restFrame,undefined);
  assert.equal(get({},{},{phase:'win'}).restFrame,undefined);
});
