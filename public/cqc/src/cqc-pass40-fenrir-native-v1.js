/* Isolated QA candidate. This file is not installed in either delivered game. */
(function(root){'use strict';
 const emptyBridge=()=>({physical:()=>null,has:()=>false,hasComposite:()=>false,ready:()=>false,whenReady:async()=>true,whenReadyComposite:async()=>true,drawPlayable:()=>false,drawFitted:()=>false,drawPortrait:()=>false,cancelPortrait:()=>{},bounds:()=>null,status:()=>({machines:[]}),motionContext:()=>null,inspectPlayablePose:()=>null,playableSourcePoint:()=>null});
 const UID='pass19__fenrir_mgr',data=root.CQC_PASS40_FENRIR_DATA,parts=root.CQC_MACHINE_PARTS,bridge=root.CQC_PASS18_MACHINES||(root.CQC_PASS18_MACHINES=emptyBridge()),controller=root.FENRIR_V3_CONTROLLER;
 const approval=root.CQC_PASS40_FENRIR_ADMISSION,approvedAdmission=approval?.approved===true&&approval.uid===UID&&/^[0-9a-f]{64}$/.test(approval.rootReviewSHA256||'');
 if((root.CQC_PASS40_FENRIR_QA_CANDIDATE!==true&&!approvedAdmission)||!data||!parts||!bridge||!controller)throw Error('Reviewed Fenrir admission required');
 const catalog=data.catalog,model=controller.create(data.map),registry=parts.create(catalog,{baseURL:new URL('../',document.baseURI).href}),rigs=parts.normalizeCatalog(catalog),sessions=new Map(),loads=new Map(),portraits=new WeakMap();
 const ids=['pass19__fenrir_mgr:left','pass19__fenrir_mgr:right'],old={},counters={draws:0,origins:0,profileRegistrations:0,loadingDraws:0},samples=new Map();
 const privateNative=value=>value&&typeof value==='object'&&value.costume&&value.costume!=='original'&&root.CQC_NATIVE_WARDROBE?.known(value.uid,value.costume)===true;
 const own=value=>!privateNative(value)&&((typeof value==='object'?value?.uid:value)===UID||ids.includes(value)),faceOf=value=>typeof value==='string'&&value.endsWith(':left')?-1:1,id=face=>UID+':'+(face===-1?'left':'right'),finite=(v,d=0)=>Number.isFinite(v)?v:d;
 // The archive supplies only the artwork. Fenrir keeps its physical and
 // simulation ownership even when its native body is hidden.
 const archived=value=>value?.uid===UID&&value.costume&&value.costume!=='original'&&
  !!root.CQC_ZOMBIE_ARCHIVE?.optionFor(UID,value.costume);
 const calibrationHeight=data.nativeCalibrationHeight;if(!Number.isFinite(calibrationHeight)||calibrationHeight<=0)throw Error('Native calibration height required');
 const height=()=>root.CQC_PASS19_WORLD_SCALE?.height({uid:UID}).pixels||1.25*220/1.82;
 const neutral=new Map();for(const face of[-1,1]){const p=model.sample({facing:face===1?'right':'left',time:0,position:[0,0]}),rig=rigs.get(id(face)),poses=parts.pose(rig,{origin:[0,0],channels:model.channels(p)});let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;for(const q of poses.values()){const r=q.rect,m=q.matrix;for(const [u,v]of[[0,0],[r[2],0],[r[2],r[3]],[0,r[3]]]){const x=(u-q.pivot[0])*q.imageScale,y=(v-q.pivot[1])*q.imageScale,px=m[0]*x+m[2]*y+m[4],py=m[1]*x+m[3]*y+m[5];left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);}}neutral.set(face,{left,top,right,bottom,width:right-left,height:bottom-top});}
 const physical=(value,face=-1)=>own(value)?id(face):old.physical(value,face);
 function ready(value,options={}){const key=typeof value==='object'?value?.uid:value;return ids.includes(key)?registry.ready(key):key===UID?ids.every(x=>registry.ready(x)):old.ready(value,options);}
 async function ensure(value){const needed=ids.includes(value)?[value]:ids;for(const key of needed){if(!loads.has(key))loads.set(key,registry.load(key).catch(e=>{loads.delete(key);throw e;}));await loads.get(key);}return true;}
 function currentActor(pose){const s=root.__CQC053Versus?.getState?.();if(!s)return null;if(pose?.entityKey==='player-0')return s.a;if(pose?.entityKey==='player-1')return s.b;return null;}
 // Both paws of each diagonal share a world-space step offset. Supply
 // their contact targets before the native solver positions any limb.
 const trails=new WeakMap(),pads={};
 const smooth=t=>t*t*(3-2*t);
 function flight(pair,i,start,dir){
  const {x:from,h:rise}=pair[i],support=pair[1-i].x,to=support+dir*50;
  // Nominal landing is 19 units beyond the support. A half-completed
  // halt can shorten the run-up. Keep enough travel for a smooth return
  // within the 42-unit extension available to the shortest rear link.
  const room=dir*(support-start);
  const span=Math.max(8,Math.min(room+39,Math.max(room+19,.38*Math.abs(to-from))));
  return {i,from,to,start,span:dir*span,rise};
 }
 function stride(s,x){
  const dir=Math.sign(x-s.x),pair=s.pair;
  if(s.stop){
   const i=pair.findIndex(v=>v.h>0);
   if(i>=0)s.swing=flight(pair,i,s.x,dir);
   s.stop=null;
  }
  // The authored stride is 100 native units. At steady speed a diagonal
  // supports for 62, swings for 38, and trails the other by half a stride.
  // Comparing against world coordinates keeps the same feet planted when
  // the user reverses direction, repeats a frame or skips a drawing.
  for(;;){
   if(!s.swing){
    const i=dir*(pair[1].x-pair[0].x)>=0?0:1;
    const from=pair[i].x,support=pair[1-i].x;
    const gate=from+.62*(support-from);
    if(dir*(x-gate)<=1e-8)return;
    s.swing=flight(pair,i,dir*(s.x-gate)>0?s.x:gate,dir);
   }
   const {i,from,to,start,span,rise}=s.swing,t=(x-start)/span;
   if(t>0&&t<1){
    const u=smooth(t),lift=Math.min(29-.6*rise,.29*Math.abs(to-from));
    pair[i]={x:from+(to-from)*u,h:rise*(1-u)+lift*Math.sin(Math.PI*t)**2};
    return;
   }
   pair[i]={x:t>=1?to:from,h:0};
   s.swing=null;
  }
 }
 function land(s,time){
  // Let the moving pair land first. The second pair can now recover
  // without dragging either of its paws along the floor.
  if(!s.stop){
   const first=s.swing?.i??(Math.abs(s.pair[0].x-s.x)>=Math.abs(s.pair[1].x-s.x)?0:1);
   s.stop={start:s.time,first,pair:s.pair};s.swing=null;
  }
  const elapsed=(time-s.stop.start)*12;
  s.pair=s.stop.pair.map(({x,h},i)=>{
   const t=Math.max(0,Math.min(1,elapsed-(i===s.stop.first?0:1)));
   if(t<1e-8)return {x,h};
   if(t>1-1e-8)return {x:s.x,h:0};
   const u=smooth(t),delta=s.x-x;
   return {x:x+delta*u,h:h*(1-u)+Math.min(7,Math.abs(delta)*.35)*Math.sin(Math.PI*t)**2};
  });
  if(elapsed>2-1e-8)s.parked=true;
 }
 // Horizontal drive and suspension in native units, two neck hinges in
 // degrees, and the reach and clearance of the main striking paw.
 const gestures={
  light:[7,4,-3,8,36,37],heavy:[16,12,16,19],low:[9,17,7,10,46,16],
  throw:[11,8,-14,-13,28,47],special:[0,0,9,6],specialDown:[-4,12,11,15],
  specialForward:[9,10,-8,-6],specialBack:[-6,9,3,-11],super:[0,0,16,9],utility:[-4,7,-9,-17]
 };
 // The forward paw clears the victim. The far wrist takes one short
 // step under the shoulder and rests there for all three active ticks.
 // Both hind supports remain under load. Keep the chassis and rail trajectories.
 function grip(input,pose,motion){
  const m=pose.versusMove;
  if(pose.moveSlot!=='throw'||m?.kind!=='melee'||m.level!=='throw'||!(m.reach>0)||
     !pose.animationActive||pose.hit||pose.ko||input.airborne||!Number.isFinite(pose.phaseProgress))return;
  const t=pose.phaseProgress;
  const age=pose.attackPhase==='startup'?(1-t)*m.startup:pose.attackPhase==='active'?0:
   pose.attackPhase==='recovery'?t*m.recovery+1:6;
  if(!(age>=0&&age<6))return;
  const {facing,position:[x,y]}=input,side=facing==='right'?1:-1;
  pads[facing]??=model.sample({position:[0,0],facing}).feet;
  const [sole]=pads[facing].find(f=>f.name==='front_far').foot;
  const weight=smooth(1-age/6),distance=motion?24:22;
  const lift=(motion?36:12)*weight*(1-weight);
  return {position:[x+sole-side*distance*weight,y-lift],contact:lift<1e-8};
 }
 function gesture(input,pose,motion,hold){
  const [drive,drop,bow,nod,reach=0,rise=0]=gestures[pose.moveSlot];
  const {facing,position:[x,y]}=input,side=facing==='right'?1:-1;
  const stride=root.CQC_MACHINES_SIGNAUX.transfer(motion,35,23);
  const feet={};
  pads[facing]??=model.sample({position:[0,0],facing}).feet;
  for(const {name,foot} of pads[facing]){
   if(hold&&name==='front_far'){feet[name]=hold;continue;}
   const front=name.startsWith('front'),primary=name==='front_near';
   const step=stride?.[front!==name.endsWith('far')?0:1];
   const lift=step?step.lift:primary?rise*motion.arm:0;
   const shift=step?step.shift:primary?side*reach*motion.tip:0;
   feet[name]={position:[x+foot[0]+shift,y-lift],contact:lift<1e-8};
  }
  // Ask the native leg solver for these endpoints. Anchor its answer to
  // the actor so a shoulder lunge cannot translate all four planted paws.
  // The firing gestures leave the rail and its support geometry untouched.
  const body=[x+side*drive*motion.arm,y+drop*motion.load];
  const p=model.sample({...input,position:body,action:'idle',feet});
  const neck=p.parts.get('neck'),head=p.parts.get('head');
  neck.angle+=side*bow*motion.tool*Math.PI/180;
  head.position=controller.transformPoint(neck,neck.spec.nativeEnd);
  head.angle+=side*nod*motion.tip*Math.PI/180;
  return {...p,root:input.position.slice(),action:input.action,canFire:input.action!=='guard',
   flags:{},debris:[],reachLimitedFeet:p.feet.filter(f=>f.reachLimited).map(f=>f.name),
   gaitPhase:motion.progress||0,authoritativePosition:input.position.slice()};
 }
 function grounded(session,input,pose,actor,scale){
  // At both contacts the viewer can arrive directly from any tick.
  // Never solve a fictitious ground step across the entire jump.
  if(pose.codexJump&&!input.airborne&&!actor){
   trails.delete(session);
   session.reset();
  }
  if(input.airborne&&!actor?.attack){
   const air=root.CQC_ENVOL_MACHINES?.take?.(UID,pose,input.facing==='right'?1:-1);
   if(air){
    trails.delete(session);
    session.sample(input);
    const side=input.facing;
    pads[side]??=model.sample({position:[0,0],facing:side}).feet;
    return root.CQC_ENVOL_MACHINES.paws(model,input,air.machineAir,pads[side]);
   }
  }
  const motion=pose.versusMove&&root.CQC_MACHINES_SIGNAUX?.command({...pose,face:input.facing==='right'?1:-1});
  const hold=grip(input,pose,motion);
  if(motion&&!input.airborne){
   trails.delete(session);
   session.sample(input);
   return gesture(input,pose,motion,hold);
  }
  if(hold){
   // The reduced session also owns the other three supports. Replace only
   // the closed chain solved for this grip. Leave its cached pose intact.
   const base=session.sample(input);
   const solved=model.sample({...input,feet:{front_far:hold}});
   const parts=new Map(base.parts);
   for(const name of ['front_far_upper','front_far_lower','front_far_paw'])parts.set(name,solved.parts.get(name));
   const feet=base.feet.map((p,i)=>p.name==='front_far'?solved.feet[i]:p);
   return {...base,parts,feet,reachable:feet.every(f=>!f.reachLimited),reachLimitedFeet:feet.filter(f=>f.reachLimited).map(f=>f.name)};
  }
  const brace=!input.airborne&&(pose.hit&&pose.impact?root.CQC_CHOC?.bearing(pose.impact):
   !input.velocityX&&pose.defense&&root.CQC_GARDE?.bearing(pose.defense));
  if(brace){
   // Anchor all four paws before lowering the shoulders. Keep the true
   // world target so the rail and its support still turn together.
   const {facing,position:[x,y]}=input;
   trails.delete(session);
   session.sample(input);
   pads[facing]??=model.sample({position:[0,0],facing}).feet;
   const feet={};
   for(const {name,foot} of pads[facing])feet[name]={position:[x+foot[0],y],contact:true};
   const bend=11*brace.high+17*brace.low+13*brace.duck+2.6*brace.pulse+1.15*brace.sway;
   const p=model.sample({...input,position:[x,y+bend],action:'idle',feet});
   const neck=p.parts.get('neck'),head=p.parts.get('head');
   neck.angle+=brace.face*brace.sight*Math.PI/180;
   head.position=controller.transformPoint(neck,neck.spec.nativeEnd);
   head.angle-=brace.face*brace.grip*.08;
   return {...p,root:input.position.slice(),action:input.action,canFire:input.action!=='guard'&&input.action!=='stagger',
    flags:{},debris:[],reachLimitedFeet:p.feet.filter(f=>f.reachLimited).map(f=>f.name),
    gaitPhase:0,authoritativePosition:input.position.slice()};
  }
  // Stop decorative suspension and head corrections, not the clock that
  // owns the feet, the target vector, shot origins or hit reactions.
  if((input.action==='idle'||input.action==='guard')&&(!pose.action||pose.action==='idle')&&!pose.machineAim&&
     !input.airborne&&!input.velocityX&&!actor?.attack&&!pose.animationActive&&
     !pose.walk&&!pose.attack&&(!(pose.crouch||pose.guard)||pose.reducedMotion)&&!pose.versusMove&&!Number.isFinite(pose.cueLevel)&&
     (pose.reducedMotion||pose.motion===false||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false))
   input={...input,stillIdle:true};
  const {time,position:[x,y],facing}=input,speed=Math.abs(input.velocityX*scale/60);
  let s=trails.get(session);
  const moving=speed>1e-5&&(pose.walk||actor?.state==='walk'||pose.crouch||pose.guard);
  // The engine caps walking speed at 4.4 × 1.2. A dash keeps its
  // cooldown during deceleration and must preserve its aerial phase.
  const allowed=!input.airborne&&!actor?.cool&&!actor?.attack&&!pose.animationActive&&!pose.hit&&!pose.ko&&
   !pose.attack&&actor?.onGround!==false&&speed<=4.4*1.2+1e-7;
  if(s&&(time<s.time||Math.abs(x-s.x)>100||s.facing!==facing)){
   trails.delete(session);s=null;
  }
  if(!allowed||(!moving&&(!s||Math.abs(x-s.x)>1e-6))){
   trails.delete(session);
   return session.sample(input);
  }
  if(!s){
   const last=session.diagnostics().last,a=last?.position[0];
   const start=last&&!last.airborne&&time>=last.time&&Math.abs(x-a)<40?a:x;
   s={x:start,facing,time,pair:[{x:start,h:0},{x:start,h:0}],travel:0};
   trails.set(session,s);
  }
  // Keep the native history continuous for the next dash, jump or hit.
  // The walk is solved separately from its own four contact targets.
  session.sample(input);
  if(x!==s.x){stride(s,x);s.parked=false;}
  else if(time>s.time&&!s.parked)land(s,time);
  s.travel+=Math.abs(x-s.x)/100;s.x=x;s.time=time;
  const feet={},low=pose.reducedMotion||root.CQC_COMBAT_SPRITES?.strideEnabled?.()===false;
  pads[facing]??=model.sample({position:[0,0],facing}).feet;
  for(const {name,foot} of pads[facing]){
   const front=name.startsWith('front'),pair=s.pair[front!==name.endsWith('far')?0:1];
   const lift=pair.h*(front?1:26/29)*(low ? .22 : 1);
   feet[name]={position:[pair.x+foot[0],y-lift],contact:pair.h===0};
  }
  const p=model.sample({...input,feet});
  return {...p,flags:{},debris:[],reachLimitedFeet:p.feet.filter(f=>f.reachLimited).map(f=>f.name),
   gaitPhase:s.travel,authoritativePosition:input.position.slice()};
 }
 function sample(owner,face,pose={},actor=null){const key=owner||'preview';let session=sessions.get(key);if(!session){session=model.createSession();sessions.set(key,session);}const base=neutral.get(face),nativeScale=finite(pose.fenrirNativeScale,height()*1.12/calibrationHeight),worldX=finite(actor?.x,finite(pose.machineMotion?.worldX,finite(pose.nativeSpriteMotion?.worldX))),worldY=finite(actor?.y,568),time=finite(pose.frame,finite(pose.time)*60)/60;
  let action=pose.ko?'defeated':pose.hit?'stagger':(pose.guard&&!pose.animationActive||pose.moveTag==='armor'&&pose.animationActive)?'guard':pose.attack&&pose.moveKind==='melee'?'melee':'idle';const targetActor=actor&&root.__CQC053Versus?.getState?.()?.[actor.slot?'a':'b'];
  const target=targetActor?[(targetActor.x-worldX)/nativeScale,(targetActor.y-worldY-(root.CQC_PASS19_WORLD_SCALE?.height(targetActor.f)?.pixels||220)*.60)/nativeScale]:[face*600,-210];
  const sampled=grounded(session,{position:[worldX/nativeScale,worldY/nativeScale],facing:face===1?'right':'left',time,velocityX:finite(actor?.vx,finite(pose.nativeSpriteMotion?.velocityX))*60/nativeScale,action,actionAge:finite(pose.attackTime),target:[worldX/nativeScale+target[0],worldY/nativeScale+target[1]],airborne:!!pose.jump,destroyedParts:[]},pose,actor,nativeScale);
  samples.set(key,{face,worldX,worldY,nativeScale,root:sampled.root.slice(),feet:sampled.feet.map(f=>({name:f.name,position:f.foot.slice(),contact:f.contact})),reachable:sampled.reachable,reachLimitedFeet:sampled.reachLimitedFeet||[],jointMaxGap:Math.max(...sampled.feet.map(ft=>{const part=sampled.parts.get(ft.name+'_lower'),end=controller.transformPoint(part,part.spec.nativeEnd),paw=sampled.parts.get(ft.name+'_paw');return Math.hypot(end[0]-paw.position[0],end[1]-paw.position[1]);})),gunAim:sampled.gunAim,muzzle:sampled.muzzle?.slice(),canFire:sampled.canFire,frame:pose.frame,action});return sampled;
 }
 function draw(ctx,f,x,y,face,scale=1,pose={}){if(archived(f))return false;if(!own(f))return old.drawPlayable(ctx,f,x,y,face,scale,pose);if(![x,y,scale].every(Number.isFinite)||scale<=0)return false;if(!ready(id(face))){counters.loadingDraws++;ensure(id(face)).catch(()=>{});return true;}const actor=currentActor(pose)||pose.fenrirActor||null,owner=pose.entityKey||(actor?'player-'+actor.slot:f),p=sample(owner,face,pose,actor),base=neutral.get(face),sc=height()*scale/calibrationHeight;ctx.save();try{ctx.translate(x,y);ctx.scale(sc,sc);
  // The channels are already local. Avoid cancelling two large world
  // translations in float canvas coordinates on each held exposure.
  const local=p.machineAir===true;
  if(!local)ctx.translate(-p.root[0],-p.root[1]);
  const channels=model.channels(p);
  // Drop only floating point residue from subtracting world positions.
  // Targeting, attack poses and the simulation sample remain unchanged.
  if(local)for(const key in channels)channels[key]=Math.round(channels[key]*1e7)/1e7;
  const rig={origin:local?[0,0]:[p.root[0],-p.root[1]],channels,flags:p.flags,frame:pose.frame};
  const ok=registry.draw(ctx,id(face),rig);
  if(ok&&pose.nativeSpriteMotion&&pose.attackPhase==='active'&&pose.versusMove?.kind==='melee')
   root.CQC_FRAPPE_MACHINES?.capture(ctx,{...pose,face},rigs.get(id(face)),parts,rig);
  if(ok&&pose.nativeSpriteMotion){
   if(pose.walk&&!local&&!pose.jump&&!pose.animationActive){
    // Each front paw lands with the opposite rear paw.
    let mask=0;
    for(const paw of p.feet)if(paw.contact&&paw.name.startsWith('front'))mask|=paw.name.endsWith('far')?2:1;
    if(mask)root.CQC_BRUITAGES?.markSupport?.(pose.nativeSpriteMotion,mask);
   }
   const [x0,y0]=p.root,gun=p.parts.get('railgun').position,end=p.muzzle||gun;
   const pin=name=>{const [u,v]=p.parts.get(name).position;return [u-x0,v-y0];};
   root.CQC_MACHINES_DEGATS?.capture?.(pose.nativeSpriteMotion,calibrationHeight,[
    [(gun[0]+end[0])*.5-x0,(gun[1]+end[1])*.5-y0,p.gunAim-(face<0?Math.PI:0)],pin('hind_near_lower'),pin('hull')]);
  }
  if(ok)counters.draws++;return ok;}finally{ctx.restore();}}
 function drawFitted(ctx,value,box,face=-1,pose={}){if(archived(value))return false;if(!own(value))return old.drawFitted(ctx,value,box,face,pose);const b=neutral.get(face),pad=finite(box.padding,7),sc=Math.min((box.width-pad*2)/b.width,(box.height-pad*2)/b.height),x=box.x+box.width/2-sc*(b.left+b.width/2),y=box.y+box.height-pad-sc*b.bottom;return draw(ctx,{uid:UID},x,y,face,sc*calibrationHeight/height(),{...pose,entityKey:'preview-'+face});}
 function drawPortrait(canvas,value,repaint,options={}){if(archived(value))return false;if(!own(value))return old.drawPortrait(canvas,value,repaint,options);const face=options.face===1?1:-1,ticket={};portraits.set(canvas,ticket);const paint=notify=>{if(portraits.get(canvas)!==ticket)return;const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);drawFitted(c,UID,{x:0,y:0,width:canvas.width,height:canvas.height,padding:7},face,{time:0});if(notify)repaint?.();};if(ready(UID))paint(false);else ensure(UID).then(()=>paint(true),()=>{});return true;}
 function sourcePoint(actor,face,pose={}){const p=sample(pose.entityKey||'player-'+actor.slot,face,pose,actor),b=neutral.get(face),sc=height()/calibrationHeight;if(!p.muzzle||!p.canFire)return null;const source=rigs.get(id(face)).sources.get(face===1?'right':'left');return{x:(p.muzzle[0]-p.root[0])*sc,y:(p.muzzle[1]-p.root[1])*sc,visible:true,sourceSHA256:source.sha256,sourceFile:source.file,sourcePart:'railgun',sourceNativeXY:data.map.facings[face===1?'right':'left'].find(p=>p.id==='railgun').nativeEnd,angle:p.gunAim,facingQualification:'independent native '+(face===1?'right':'left')+' drawing; lateral details interpreted',pinsVerified:true,canFire:p.canFire};}
 for(const name of['physical','has','hasComposite','ready','whenReady','whenReadyComposite','drawPlayable','drawFitted','drawPortrait','cancelPortrait','bounds','status','motionContext','inspectPlayablePose','playableSourcePoint','originalRigSnapshot'])if(typeof bridge[name]==='function')old[name]=bridge[name].bind(bridge);
 bridge.originalRigSnapshot=value=>{
  if((typeof value==='object'?value?.uid:value)!==UID)return old.originalRigSnapshot?.(value)||null;
  return JSON.parse(JSON.stringify({schema:'cqc.p46.original-rig-snapshot/1',uid:UID,cameras:[-1,1].map(face=>{
   const machine=rigs.get(id(face));return{face,sourceRigID:machine.id,
    displayHeight:root.CQC_PASS19_WORLD_SCALE?.height({uid:UID,costume:'original'}).originalPixels||288,
    definition:{id:machine.id,edition:machine.edition,origin:machine.origin,scale:machine.scale,
     sources:Array.from(machine.sources.values()),parts:machine.parts,
     order:machine.order.map(part=>part.id),paintOrder:machine.paintOrder.map(part=>part.id)},
    state:{kind:'fenrir-authoritative-quadruped',nativeCalibrationHeight:calibrationHeight,motionMap:data.map,
     sourceAdmissionSHA256:approval.rootReviewSHA256,renderHeightPixels:height()}};
  })}));
 };
 bridge.physical=physical;for(const name of['has','hasComposite'])bridge[name]=(value,...args)=>name==='hasComposite'&&archived(value)?false:own(value)?true:old[name](value,...args);
 bridge.ready=ready;for(const name of['whenReady','whenReadyComposite'])bridge[name]=(value,...args)=>Array.isArray(value)&&value.some(own)?Promise.all(value.map(v=>own(v)?ensure(v):old[name](v,...args))).then(v=>v.every(Boolean)):own(value)?ensure(value):old[name](value,...args);
 bridge.drawPlayable=draw;bridge.drawFitted=drawFitted;bridge.drawPortrait=drawPortrait;bridge.cancelPortrait=canvas=>{portraits.delete(canvas);old.cancelPortrait(canvas);};
 bridge.bounds=value=>ids.includes(value)?neutral.get(faceOf(value)):old.bounds(value);
 bridge.status=(value,...args)=>own(value)?(ids.includes(value)?registry.status(value):{id:UID,state:ready(UID)?'ready':'candidate-loading',pins:ids.map(x=>registry.status(x))}):old.status(value,...args);
 bridge.motionContext=(actor,multiplier=1.12)=>own(actor?.f||actor)?{worldX:actor.x,travelX:actor.x/(height()*multiplier/calibrationHeight),nativeWorldScale:height()*multiplier/calibrationHeight,source:'fenrir-authoritative-engine-actor'}:old.motionContext(actor,multiplier);
 bridge.inspectPlayablePose=(actor,face=-1,scale=1,pose={},options={})=>own(actor)?sample(pose.entityKey||'inspection',face,pose,actor.f?actor:null):old.inspectPlayablePose(actor,face,scale,pose,options);
 bridge.playableSourcePoint=(value,slot,x,y,face=-1,scale=1,pose={},options={})=>{if(!own(value))return old.playableSourcePoint(value,slot,x,y,face,scale,pose,options);if(!['rail','ballistic'].includes(slot))return null;const actor=currentActor(pose)||{slot:0,x:0,y:0,f:{uid:UID},face,vx:0},p=sourcePoint(actor,face,pose);return p?{...p,x:x+p.x*scale,y:y+p.y*scale}:null;};
 const spatial=root.CQC_PASS19_VERSUS_SPATIAL,previousOrigin=spatial?.projectileOrigin.bind(spatial),previousPoint=spatial?.projectilePoint.bind(spatial);
 function origin(actor,move,body,options={}){if(!own(actor.f))return previousOrigin(actor,move,body,options);if(move.kind!=='projectile'||move.tag!=='rail')throw Error('Fenrir projectile is not its railgun');const pose=spatial.poseFor(actor,finite(options.frame)),p=sourcePoint(actor,actor.face,pose);if(!p)throw Error('Fenrir native railgun unavailable');counters.origins++;return{forward:p.x*actor.face*1.12,height:-p.y*1.12,evidence:'candidate-native-fenrir-railgun',sourceFile:p.sourceFile,sourceSHA256:p.sourceSHA256,sourcePart:p.sourcePart,sourceNativeXY:p.sourceNativeXY,coordinateSpace:'world',sourceScaleAppliedOnce:true,finalSharedPose:true,absolute1to1Certified:false};}
 if(spatial){spatial.projectileOrigin=origin;spatial.projectilePoint=(actor,move,body,options={})=>{if(!own(actor.f))return previousPoint(actor,move,body,options);const o=origin(actor,move,body,options);return{x:actor.x+actor.face*o.forward,y:actor.y-o.height,origin:o};};}
 const aim=root.CQC_PASS19_NATIVE_AIM;
 function solveAim(actor,move,options={}){if(!own(actor?.f)||move?.kind!=='projectile'||move.tag!=='rail'||!actor.attack)return null;const frame=finite(options.frame),a=actor.attack,active=a.t>=move.startup&&a.t<move.startup+move.active,pose={frame,time:frame/60,attack:active,moveSlot:a.name,moveKind:move.kind,moveTag:move.tag,attackTime:a.t/60,ko:actor.life<=0,hit:actor.hit>0,jump:actor.y<567},p=sourcePoint(actor,actor.face,pose);if(!p)return null;const speed=move.speed||15;return{valid:true,frame,weaponAim:p.angle*180/Math.PI,mouth:{x:actor.x+p.x*1.12,y:actor.y+p.y*1.12},velocity:{valid:true,vx:Math.cos(p.angle)*speed,vy:Math.sin(p.angle)*speed,speed,limitedToNativeBore:true},sourceKind:'candidate-native-fenrir-railgun',originalSpeedPreserved:true};}
 if(aim)root.CQC_PASS19_NATIVE_AIM=Object.freeze({...aim,solve:(actor,move,options={})=>own(actor?.f)?solveAim(actor,move,options):aim.solve(actor,move,options),prepare:(actor,move,targetBox,options={})=>own(actor?.f)?solveAim(actor,move,options):aim.prepare(actor,move,targetBox,options),weaponAim:(actor,move,options={})=>own(actor?.f)?solveAim(actor,move,options)?.weaponAim:aim.weaponAim(actor,move,options)});
 function profile(ref){const moves={},inputs={light:'J',heavy:'K',low:'↓ + J',throw:'U',special:'I',specialDown:'↓ + I',specialForward:'AVANT + I',specialBack:'ARRIÈRE + I',super:'O',utility:'L'};
  const put=(slot,p)=>moves[slot]={id:UID+'::'+slot,slot,name:'',kind:'melee',tag:'strike',level:'mid',startup:14,active:4,recovery:26,damage:0,cost:0,meter:0,reach:95,travel:0,input:inputs[slot],lore:'adaptation',counterplay:'Garde ou quitte la portée puis punis la récupération.',...p};
  put('light',{name:'Coup de patte',startup:10,active:4,recovery:20,damage:320,reach:95});put('heavy',{name:'Percussion du châssis',startup:23,active:5,recovery:32,damage:720,reach:135});put('low',{name:'Balayage avant',level:'low',damage:390,reach:116,height:45});put('throw',{name:'Renversement mécanique',tag:'grapple',level:'throw',startup:13,active:3,recovery:36,damage:750,reach:90});
  put('special',{name:'Railgun LQ-84',kind:'projectile',tag:'rail',startup:27,active:1,recovery:36,damage:820,cost:25,speed:24,life:55,height:110,reach:0,telegraph:true});put('specialDown',{name:'Ancrage défensif',kind:'buff',tag:'armor',buff:'armor',startup:22,active:1,recovery:27,cost:21,duration:100,hits:1});put('specialForward',{name:'Ruée du châssis',startup:18,active:6,recovery:32,damage:650,cost:19,reach:118,travel:3});put('specialBack',{name:'Décrochage',kind:'mobility',tag:'movement',startup:9,active:15,recovery:25,cost:15,reach:0,travel:-4});put('super',{name:'Décharge du railgun',kind:'projectile',tag:'rail',startup:40,active:1,recovery:47,damage:1650,meter:50,speed:27,life:55,height:110,reach:0,telegraph:true});put('utility',{name:'Régulation du châssis',kind:'recover',tag:'recovery',startup:48,active:1,recovery:27,reach:0,restore:28});
  return{uid:UID,id:'fenrir_mgr',name:'LQ-84 FENRIR',ep:'MGR',source:'DOSSIERS DE TERRAIN',role:'CHÂSSIS AUTONOME',archetype:'zoner',power:1.04,speed:.94,reach:1,color:'#797568',accent:'#b59f71',bonus:true,canonical:true,playableAdaptation:true,pass19:true,pass19Reference:ref,visual:{kind:'machine',body:'quadruped',weapon:'railgun',primary:'#797568',accent:'#b59f71',variant:UID,signatureLabel:'LQ-84 FENRIR'},combat:{uid:UID,key:'stock_fenrir_railgun',fighterName:'LQ-84 FENRIR',incarnation:'MGR',role:'Quadrupède à railgun',weapon:'stock-LQ84-railgun',evidence:'adaptation',resource:{kind:'energy',label:'ÉNERGIE',max:100,regen:.10,reload:58},passive:{id:'stock-unmanned-chassis',name:'Châssis autonome',machine:true,guardRegen:.08,desc:'Châssis stock à railgun ; aucune capacité propre à LQ-84i.'},simulationVisualKind:'machine',simulationBody:{width:330,height:288,crouchHeight:220},basis:'LQ-84 stock de Revengeance, railgun dorsal et quatre membres articulés.',scope:'Déplacements, contacts et puissance adaptés aux duels CQC.',sources:[ref?.referenceIds?.map(x=>root.CQC_PASS19_ROSTER_ADDITIONS.registry.references[x]?.url)].flat().filter(Boolean),limitations:['Détails latéraux et surfaces cachées interprétés à partir de la référence conservée.','Hauteur1,25m estimée ; aucune certification1:1.','Aucun profil, IA ou tronçonneuse de Blade Wolf LQ-84i repris.'],counterplay:Object.values(moves).map(x=>x.counterplay),links:[],moves}};
 }
 const combat=root.CQC_PASS19_COMBAT_ADDITIONS,priorPrepare=combat.prepare.bind(combat);combat.prepare=function(baseline,options={}){return priorPrepare(baseline,options).map(f=>f.uid===UID?profile(f.pass19Reference):f);};
 const roster=root.CQC_PASS19_ROSTER_NATIVE,priorInstall=roster?.install.bind(roster);if(roster)roster.install=function(fighters){const before=fighters.find(f=>f.uid===UID),result=priorInstall(fighters);if(!before){const n=fighters.findIndex(f=>f.uid===UID);if(n>=0){fighters[n]=profile(fighters[n].pass19Reference);counters.profileRegistrations++;}}return result;};
 root.CQC_PASS19_WORLD_SCALE?.configure({[UID]:{metres:1.25,evidence:'estimated-source-incarnation-display',sources:[],scope:'Qualified CQC estimate, not an official LQ84 metric',absoluteHeightCertified:false}});
 root.CQC_PASS40_FENRIR_CANDIDATE={uid:UID,status:()=>({status:approvedAdmission?'reviewed-native-fenrir':'isolated-qa-candidate',approved:approvedAdmission,sourcePixelsChanged:false,globalCatalogChanged:false,counters:{...counters},samples:Object.fromEntries(samples),ready:ready(UID)}),profile,calibrationHeight,neutralBounds:face=>({...neutral.get(face)}),sourcePoint,sample,ensure,controller:model};
})(globalThis);
