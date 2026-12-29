import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext,runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const script=name=>read('src/cqc-'+name+'.js');
const versus=read('modules/unified-versus-v055.html');
const roster=JSON.parse(versus.split('const FIGHTERS=')[1].split('];')[0]+']');
const host=createContext({});
for(const name of ['gestes','cadence','pass35-pw-box-articulation','pass8-combat-engine','appuis','envol']){
  runInContext(script(name),host,{filename:name+'.js'});
}
const E=host.CQCCombat048Pass8,air=host.CQC_ENVOL;
const renderer=script('sprite-renderer');
// Exercise the same joint math as the renderer, with no DOM, texture or synthetic solver.
runInContext(renderer.slice(renderer.indexOf('  function rollFoot('),renderer.indexOf('  function drawStride(')),host);
const close=(a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)>1e-6)assert.fail(a+' vs '+b);};
const speed=(tick,vx=0)=>({jump:true,airSpeed:12.6,airVelocity:.72*tick-12.6,nativeSpriteMotion:{worldX:500,velocityX:vx}});
const steps=[1,2,3,4,6,8,10,12,14,16,19,21,23,25,27,29,31,32,33];

test('The two battle pages install air motion once and load its pivots after the attack and idle registries',()=>{
  for(const page of [versus,read('modules/core-v032.html')]){
    let pos=-1;
    for(const name of ['cadence','cadence-reperes','cadence-repos','envol','envol-reperes']){
      const tag='/cqc-'+name+'.js';
      assert.equal(page.split(tag).length,2,name);
      assert.ok(page.indexOf(tag)>pos,name);
      pos=page.indexOf(tag);
    }
  }
  assert.equal(versus.split('/cqc-envol-machines.js').length,2);
});

test('Flight follows the live jump, including a reverse seek and both travel signs',()=>{
  const uid=roster[0].uid;
  for(const sign of [-1,0,1])for(const side of [0,1]){
    const state=E.create(roster[0],roster[0],{training:true});
    const p=side?state.b:state.a,face=p.face,actions=[];
    const quiet=E.empty(),direction=face*sign;
    for(let i=1;i<=34;i++){
      const input={...quiet,jump:i===1,left:direction<0,right:direction>0};
      E.step(state,side?[quiet,input]:[input,quiet]);
      close(p.y,568-.36*i*(34-i));assert.equal(p.onGround,i===34);
      const q=Object.freeze({...speed(i,p.vx),airVelocity:p.vy,jump:!p.onGround});
      const result=air.sample(uid,q,face);
      if(i===34){assert.equal(result,null);continue;}
      assert.equal(Math.sign(result.travel)||0,sign);
      assert.equal(result.at,steps.filter(t=>t<=i).length);
      actions.push([q,JSON.stringify(result)]);
    }
    assert.equal(new Set(actions.map(x=>x[1])).size,19);
    for(const [pose,result]of actions.reverse()){
      assert.equal(JSON.stringify(air.sample(uid,{...pose,time:471,frame:999},face)),result);
    }
  }
});

test('A strike, throw, ritual, block, stun or reduced motion owns its own pose',()=>{
  const uid=roster[0].uid,top=speed(17);
  for(const flag of ['animationActive','attack','moveSlot','hit','ko','getup','ritual','guard','crouch','reducedMotion']){
    assert.equal(air.sample(uid,{...top,[flag]:true},1),null,flag);
  }
  for(const extra of [{jump:false},{motion:false},{airVelocity:NaN},{airSpeed:0},{airSpeed:Infinity}]){
    assert.equal(air.sample(uid,{...top,...extra},1),null);
  }
  const styles=new Set(roster.map(f=>JSON.stringify(steps.map(t=>air.sample(f.uid,speed(t),1).upper))));
  assert.ok(styles.size>=75,'styles '+styles.size);
});

test('New airborne cuts are pinned to a single native cell, never replacing an existing action',()=>{
  const cadence=host.CQC_CADENCE;
  for(const name of ['cadence-reperes','cadence-repos'])runInContext(script(name),host);
  let rows,rest;
  runInNewContext(script('envol-reperes'),{CQC_CADENCE:{register(r,flag){rows=r;rest=flag;}}});
  assert.equal(rest,true);
  const old=new Map(),seen=new Set();
  for(const [sha,sign,,...cells]of rows){
    assert.match(sha,/^[a-f0-9]{64}$/);assert.equal(Math.abs(sign),1);
    for(const cell of cells){
      const rect=cell.slice(0,4),id=sha+'/'+rect;
      assert.ok(rect.every(Number.isInteger)&&rect[2]>0&&rect[3]>0);
      assert.ok(!seen.has(id),id);seen.add(id);
      const previous=cadence.lookup({sha256:sha,rect});
      if(previous)old.set(id,previous);
    }
  }
  assert.equal(seen.size,738);assert.equal(old.size,0);
  runInContext(script('envol-reperes'),host);
  for(const [sha,sign,,...cells]of rows)for(const cell of cells){
    const model=cadence.lookup({sha256:sha,rect:cell.slice(0,4)});
    assert.equal(model.sign,sign);assert.ok(model.restOnly);
    assert.ok(model.body.slice(0,3).every(Number.isFinite));
  }
});

test('Calibrated legs fold without length changes and no screen position moves a wrist',()=>{
  const direct=runInContext(renderer.slice(renderer.indexOf('  const strides = new Map(['),
    renderer.indexOf('  const strideBounds = new WeakMap')).trim()+'\nstrides',host);
  const all=new Map([...host.CQC_APPUIS,...direct]);
  let total=0,bipeds=0,devices=0,animals=0,bones=0;
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const check=(points,joints)=>{
    assert.equal(joints.length,points.length);
    for(let i=1;i<points.length;i++){
      close(length(points[i],points[i-1]),length(joints[i],joints[i-1]));bones++;
    }
  };
  for(const [id,entry]of all)for(const model of [entry,entry.opposite].filter(Boolean)){
    const rig=model.rig,profile=rig[6]||{},uid=id.split(':')[0];total++;
    if(profile.metal)devices++;
    else if(profile.fauna){
      animals++;
      for(const vx of [-6,0,6]){
        let last;
        for(const t of steps){
          const m=air.sample(uid,speed(t,vx),1);
          const {chains}=air.fauna(profile.fauna,m,host.strideTurn);
          if(last)for(let i=0;i<chains.length;i++){
            const a=last[i].joints,b=chains[i].joints;
            // Keep a trailing paw from swapping sides of a vertical leg
            // when its toe just clears the ground on the next exposure.
            for(let j=0;j<a.length;j+=2){
              if(Math.hypot(a[j]-b[j],a[j+1]-b[j+1])>25)assert.fail(id+' '+vx+' '+t+' '+i);
            }
          }
          last=chains;
        }
      }
    }
    else if(profile.brace||profile.propulse)continue;
    else bipeds++;
    for(const t of steps){
      const m=air.sample(uid,speed(t,t%3===0?6:t%3===1?-6:0),1);
      if(profile.metal){
        const {legs}=air.metal(profile.metal,m,host.strideTurn);
        profile.metal.legs.forEach((v,i)=>check(v.p,legs[i].joints));
      }else if(profile.fauna){
        const {chains,y,pitch}=air.fauna(profile.fauna,m,host.strideTurn);
        profile.fauna[5].forEach(([p,,,,,,,,,,,,ox=0,oy=0],i)=>{
          const at=host.strideTurn([100,100],[p[0]+ox,p[1]+oy],[100,100+y],pitch);
          close(chains[i].joints[0],at[0]);close(chains[i].joints[1],at[1]);
          const a=[],b=[];
          for(let j=0;j<p.length;j+=3)a.push(p.slice(j,j+2));
          for(let j=0;j<chains[i].joints.length;j+=2)b.push(chains[i].joints.slice(j,j+2));
          check(a,b);
        });
      }else{
        const {joints}=air.tuck(rig,host.walkBones(rig,0,196),m);
        for(const v of joints)if(!v.partial){
          close(Math.hypot(v.jx-v.hx,v.jy-v.hy),v.a);
          close(Math.hypot(v.tx-v.jx,v.ty-v.jy),v.b);
          bones+=2;
        }
        if(profile.staff){
          const [x,y,h,k,u,v]=profile.staff;
          const arm=air.staff(rig,m.lean,m,host.strideTurn);
          check([[x,y],[h,k],[u,v]],[[arm.x,arm.y],[arm.hx,arm.hy],[arm.tx,arm.ty]]);
        }
      }
    }
  }
  assert.equal(all.size,2704);assert.equal(total,2711);
  assert.ok(devices>400&&bipeds>2000&&animals>=70&&bones>=194000,[devices,bipeds,animals,bones].join());
});

test('Box shells react to free ascent while their operator and the locked muzzle stay separate',()=>{
  const boxes=host.CQC_PASS35_PW_BOX_ARTICULATION;
  let depth=0,images=0,turns=[];
  const finite=(...args)=>{if(!args.every(Number.isFinite))assert.fail('nonfinite');};
  const ctx={save(){depth++;},restore(){depth--;},rotate(a){finite(a);turns.push(a);},
    beginPath(){},clip(){},moveTo:finite,lineTo:finite,closePath(){},translate:finite,
    drawImage(_,...coords){finite(...coords);images++;}};
  const owners=new Set();
  for(const row of boxes.layouts()){
    if(row.ko)continue;
    const uid=row.uids[0],[file,box]=row.key.split('#');
    const frame={file,sha256:row.sha256,rect:box.split(',').map(Number),pivot:row.sourcePivot};
    const args={cadence:host.CQC_CADENCE,frame,image:{},factor:.7,requested:'jump',entry:{uid}};
    for(const flags of [{},{reducedMotion:true},{boxFireAge:0}]){
      turns=[];images=0;
      const pose={...speed(16),...flags},m=air.sample(uid,pose,1);
      assert.equal(boxes.drawSourceParts(ctx,{...args,pose,air:m}),true);
      assert.equal(depth,0);
      if(flags.reducedMotion||flags.boxFireAge===0){assert.equal(turns.length,0);continue;}
      assert.equal(images,2);assert.equal(turns.length,1);
      assert.ok(Math.abs(turns[0])<=.028*frame.rect[3]/frame.rect[2]);
    }
    turns=[];
    for(const tick of steps){
      const pose=speed(tick),direction=row.side==='left'?-1:1;
      boxes.drawSourceParts(ctx,{...args,pose,air:air.sample(uid,pose,direction)});
    }
    assert.equal(depth,0);
    assert.equal(turns.length,steps.length);
    assert.ok(turns.every(n=>Math.abs(n)<=.028*frame.rect[3]/frame.rect[2]));
    assert.ok(turns[steps.indexOf(14)]*turns[steps.indexOf(19)]<0);
    for(const id of row.uids)owners.add(id);
  }
  assert.equal(owners.size,9);
});
