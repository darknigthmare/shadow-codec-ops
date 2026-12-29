/* Native light-machine articulation: fixed bearings, rigid links and source-native bores.
 * Original PNG bytes, opposite native cameras, health and engine clocks stay authoritative.
 */
(function(root){'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v)),DEG=Math.PI/180,finite=Number.isFinite,
 clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),value=v=>finite(v)?v:0,wrap=v=>((v+180)%360+360)%360-180,
 mod=(v,n)=>(v%n+n)%n;
 const ids=Object.freeze(['gekko_mgs4_ps3_2008','gekko_mgs4_right','dwalker_mgsv2015','dwalker_mgsv_right','walker_gear_mgsv2015','walker_gear_mgsv_right','battle_gear_mgsv2015','pass19__gekko_suicide_mgs4','pass19__gekko_missile_mgs4','pass19__gekko_mgr','pass19__gekko_suicide_mgs4_right','pass19__gekko_missile_mgs4_right','pass19__gekko_mgr_right']);
 const limits=Object.freeze([
  'Native source cameras and independent opposite-view art are preserved. Source-led 2D rigging is not extracted original-game animation or certified absolute 1:1.',
  'An explicit machineMotion.travelX in native rig units locks stance to actual root displacement. Callers without displacement receive an engine-frame analytic treadmill presentation, not certified world-ground contact.',
  'D-Walker and Walker Gear use the visible hub as a fixed bearing over the rotating thigh. The supplied plates overlap at the joint.',
  'D-Walker left formerly sampled its pilot seat as its gun. The corrected actual gatling comes from the existing unchanged atlas; the seat source remains admitted in that atlas.',
  'Gekko organic muscles and toes remain rigid source regions; no fake mechanical knee cap, independent toe surface or humanoid arm is invented.',
  'Presentation corrects the Walker knee and ankle sockets, the Gekko cuff seams and the Battle Gear sole. Existing target flags, HP, destruction clocks and uniform body scales stay intact.',
  'Battle Gear upper and lower joints previously used generic crop percentages: source-native hip bearings and distal fork axes now register the lower trunnions without stretching textures. The rear-near trunnion is partly occluded, so its projected axis remains a source-led 2D registration, not an extracted 3D certificate. Locomotion lowers the hull before IK to keep the admitted links and sole contacts reachable.',
  'Battle Gear historical feet sampled a turret ring, armor panels and exposed chassis. Each admitted lower already contains its real sole: complementary native source partitions now share one rigid lower-leg transform. No ankle joint or hidden surface is invented. Terminal IK uses the visible native sole contact; sole debris inherits its lower-leg damage group, clock, trajectory and fade.',
  'Independent missile-pod legacy aim/recoil channels are preserved; their native sockets remain distinct from the newly articulated gun. Weapon angular limits, reaction and strides are authored presentation limits. The suicide Gekko gains no fabricated muzzle; the Battle Gear rail only articulates its admitted barrel.',
  'Reduced motion suppresses idle and analytic decorative gait. Real-displacement locomotion, aiming, recoil and signalled stomp/kick remain readable; pause reads the frozen engine frame and displacement without any wall-clock update.'
 ]);
 const axis=(part,jointPart,baseNativeXY,tipNativeXY,minDegrees=-28,maxDegrees=32)=>Object.freeze({part,jointPart,baseNativeXY,tipNativeXY,minDegrees,maxDegrees,channel:'pass34LightAim',qualification:'visible native 2D bore, not extracted original 3D socket'});
 const nativeAxes=Object.freeze({
  gekko_mgs4_ps3_2008:axis('gun','gun',[1072,129],[953,99],-28,51),gekko_mgs4_right:axis('gun','gun',[1095,133],[1222,104]),
  dwalker_mgsv2015:axis('gun_barrel_pass34','gun',[166,1059],[47,1041]),dwalker_mgsv_right:axis('gun_barrel_pass34','gun',[1010,219],[1117,220]),
  walker_gear_mgsv2015:axis('gun_barrel_pass34','gun',[168,1048],[47,1060]),walker_gear_mgsv_right:axis('gun_barrel_pass34','gun',[1300,216],[1410,220]),
  battle_gear_mgsv2015:axis('railgun_barrel_pass34','railgun',[985,157],[751,218],-22,28),
  pass19__gekko_missile_mgs4:axis('machinegun','machinegun',[1061,118],[955,88]),pass19__gekko_mgr:axis('machinegun','machinegun',[1061,119],[920,86]),
  pass19__gekko_missile_mgs4_right:axis('machinegun','machinegun',[1121,100],[1230,69]),pass19__gekko_mgr_right:axis('machinegun','machinegun',[1198,101],[1370,83])
 });
 const weaponPivots=Object.freeze({gekko_mgs4_ps3_2008:[1116,197],gekko_mgs4_right:[1028,232],dwalker_mgsv2015:[304,1087],dwalker_mgsv_right:[858,247],walker_gear_mgsv2015:[292,1068],walker_gear_mgsv_right:[1133,232],battle_gear_mgsv2015:[1064,169],pass19__gekko_missile_mgs4:[1163,205],pass19__gekko_mgr:[1163,217],pass19__gekko_missile_mgs4_right:[1030,229],pass19__gekko_mgr_right:[1124,216]});
 const aimAxes=Object.freeze(Object.fromEntries(Object.entries(nativeAxes).map(([id,a])=>[id,Object.freeze({byAttackKind:Object.freeze(id==='battle_gear_mgsv2015'?{shot:a,beam:a,rail:a}:{shot:a,gun:a,gatling:a,volley:a})})])));
 const sourcePoints=Object.freeze(Object.fromEntries(Object.entries(nativeAxes).map(([id,a])=>[id,Object.freeze({primary:Object.freeze({part:a.part,nativeXY:a.tipNativeXY}),[id==='battle_gear_mgsv2015'?'rail':'ballistic']:Object.freeze({part:a.part,nativeXY:a.tipNativeXY})})])));
 const weaponPoints=Object.freeze(Object.fromEntries([['gekko','gekko_mgs4_ps3_2008'],['dwalker','dwalker_mgsv2015'],['walker_column','walker_gear_mgsv2015'],['battle_gear','battle_gear_mgsv2015']].map(([name,id])=>[name,Object.freeze({part:nativeAxes[id].part,point:nativeAxes[id].tipNativeXY})])));
 const definitions=new Map(),chains=new Map(),part=id=>id==='gekko_mgs4_right'?'near_foot_other':'near_foot';
 function get(m,id){const p=m.parts.find(p=>p.id===id);if(!p)throw Error('Light native part unavailable: '+m.id+'/'+id);return p;}
 function binding(p,key,channel,factor=1){p.channels={...(p.channels||{})};p.channels[key]=[...(p.channels[key]||[]).filter(b=>b.channel!==channel),{channel,factor}];}
 function remove(p,names){for(const [key,rows]of Object.entries(p.channels||{})){const kept=rows.filter(b=>!names.includes(b.channel));if(kept.length)p.channels[key]=kept;else delete p.channels[key];}}
 const transform=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
 function inverse(m,p){const x=p[0]-m[4],y=p[1]-m[5],d=m[0]*m[3]-m[1]*m[2];return[(m[3]*x-m[2]*y)/d,(-m[1]*x+m[0]*y)/d];}
 function normalize(m){return root.CQC_MACHINE_PARTS.normalizeCatalog({schema:'cqc.machine-parts/1',machines:[m]}).get(m.id);}
 function sourceXY(pos,xy){const a=(xy[0]-pos.rect[0]-pos.pivot[0])*pos.imageScale,b=(xy[1]-pos.rect[1]-pos.pivot[1])*pos.imageScale,t=value(pos.textureRotation)*DEG;return transform(pos.matrix,[a*Math.cos(t)-b*Math.sin(t),a*Math.sin(t)+b*Math.cos(t)]);}
 function rebase(m,points,edits){
  if(!points||!Object.keys(points).length)return;
  const definition=normalize(m),poses=root.CQC_MACHINE_PARTS.pose(definition,{origin:[0,0],channels:{},flags:{}}),desired=new Map([...poses].map(([id,p])=>[id,p.matrix.slice()]));
  for(const [id,xy]of Object.entries(points)){const p=get(m,id),old=poses.get(id),q=sourceXY(old,xy),d=desired.get(id);d[4]=q[0];d[5]=q[1];p.pivot=[xy[0]-p.rect[0],xy[1]-p.rect[1]];edits.push({part:id,kind:'visible-native-bearing',nativeXY:xy,neutralTexturePreserved:true});}
  const base=[definition.scale[0],0,0,definition.scale[1],0,0];
  for(const p of m.parts){const parent=p.parent?desired.get(p.parent):base,q=inverse(parent,[desired.get(p.id)[4],desired.get(p.id)[5]]);p.offset=[q[0],-q[1]];}
 }
 function halfPlane(poly,cut,axisIndex,above){const r=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=above?a[axisIndex]<=cut:a[axisIndex]>=cut,ib=above?b[axisIndex]<=cut:b[axisIndex]>=cut;if(ia)r.push(a.slice());if(ia!==ib){const t=(cut-a[axisIndex])/(b[axisIndex]-a[axisIndex]);r.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}if(r.length<3||r.length>64)throw Error('Invalid complementary native light clip');return r;}
 function polygon(p){const[x,y,w,h]=p.rect;return p.sourceClipPolygonNativeXY||[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];}
 // The circular bearing on each supplied limb is the coupling point. Each
 // leg uses its own two drawings; the camera changes their handedness.
 // Hip, distal knee, proximal knee, distal ankle, foot pin (atlas px),
 // followed by hip X, depth below hull and knee bend (local units).
 const walkerLinks={
  dwalker_mgsv2015:{
   near:[[250,404],[243,593],[594,372],[451,606],[855,430],-57,75,29],
   far:[[220,740],[259,933],[446,685],[592,928],[803,776],55,72,26]
  },
  dwalker_mgsv_right:{
   near:[[119,483],[129,693],[470,457],[657,703],[870,556],-56,75,-29],
   far:[[217,855],[143,1053],[508,789],[709,1049],[993,890],57,72,-26]
  },
  walker_gear_mgsv2015:{
   near:[[224,357],[182,572],[469,354],[545,579],[837,476],-42,36,-32],
   far:[[230,661],[203,879],[455,640],[548,884],[848,812],51,42,-32]
  },
  walker_gear_mgsv_right:{
   near:[[303,424],[262,673],[560,433],[675,668],[981,599],-51,45,-34],
   far:[[318,758],[268,1000],[601,769],[721,999],[976,919],51,42,-34]
  }
 };
 const pivots=Object.fromEntries(Object.entries(walkerLinks).map(([id,legs])=>{
  const points={};
  for(const [side,[hip,,socket,,heel]] of Object.entries(legs)){
   points[side+'_upper']=hip;points[side+'_lower']=socket;points[side+'_foot']=heel;
  }
  return [id,points];
 }));
 function registerWalker(m,edits){
  if(!walkerLinks[m.id])return;
  const hull=get(m,'hull');
  function span(p,start,end,x,y){
   const a=end[0]-start[0],b=end[1]-start[1];
   p.textureRotation=wrap((Math.atan2(y,x)-Math.atan2(b,a))/DEG);
   p.imageScale=Math.hypot(x,y)/Math.hypot(a,b);
  }
  for(const [side,[hip,knee,socket,ankle,heel,x,y,bend]] of Object.entries(walkerLinks[m.id])){
   const upper=get(m,side+'_upper'),lower=get(m,side+'_lower'),foot=get(m,side+'_foot');
   // Both plates touch the same floor. A small depth allowance places the
   // rear tread just inside its projected contact line.
   const rear=side==='far',sole=foot.rect[1]+foot.rect[3],reach=hull.offset[1]-y-(sole-heel[1])*foot.imageScale-(rear?4:0);
   const thigh=reach*(m.id.startsWith('walker_gear_') ? .45 : .49),calf=reach-thigh;
   upper.offset=[x-hull.offset[0],-y];lower.offset=[bend,-thigh];foot.offset=[-bend,-calf];
   span(upper,hip,knee,bend,thigh);
   span(lower,socket,ankle,-bend,calf);
   // D-Walker's isolated lower links still carry part of a second sole.
   // Clip that corner in the atlas plane while retaining the axle.
   if(m.id.startsWith('dwalker_')){
    const right=m.id.endsWith('_right'),slope=!rear&&!right?1:-1;
    const edge=right?(rear?407:108):(rear?377:1093);
    const tilted=polygon(lower).map(([u,v])=>[u,v+slope*u]);
    lower.sourceClipPolygonNativeXY=halfPlane(tilted,edge,1,true).map(([u,v])=>[u,v-slope*u]);
   }
   edits.push({parts:[upper.id,lower.id,foot.id],kind:'walker-joint-registration',hip,knee,socket,ankle,heel});
  }
 }
 // Keep a small fixed socket over the rotating cheek. A straight, horizontal
 // slice across the entire thigh used to leave a triangular gap in a step.
 function splitHip(m,side,edits){
  const p=get(m,side+'_upper'),[x,y]=walkerLinks[m.id][side][0];
  const gear=m.id.startsWith('walker_gear_'),rx=gear?40:30,ry=gear?10:30;
  const cover=Array.from({length:20},(_,i)=>[x+rx*Math.cos(Math.PI*i/10),y+ry*Math.sin(Math.PI*i/10)]);
  const cap={...clone(p),id:side+'_hip_bearing_pass34',z:p.z+.001,channels:{},sourceClipPolygonNativeXY:cover};
  m.parts.push(cap);
  edits.push({parts:[p.id,cap.id],kind:'fixed-bearing-mobile-thigh',centerNative:[x,y],sourcePixelsChanged:false});
 }

 function splitBarrel(m,id,cut,keepLeft,edits){const p=get(m,id),whole=clone(p),poly=polygon(p),barrel={...whole,id:id+'_barrel_pass34',parent:id,offset:[0,0],rotation:0,z:p.z+.001,channels:{},sourceClipPolygonNativeXY:halfPlane(poly,cut,0,keepLeft)};delete barrel.detachment;p.sourceClipPolygonNativeXY=halfPlane(poly,cut,0,!keepLeft);m.parts.push(barrel);edits.push({parts:[p.id,barrel.id],kind:'complementary-native-receiver-barrel',cutNativeX:cut,sourceRegionPartition:true,newDamageGroup:false});}
 // Contact lies on the lowest admitted alpha>=16 sole boundary in each unchanged lower source.
 // This is a rigid source partition, not an invented independently rotating ankle.
 const battleSoles=Object.freeze({front_near:{cutY:550,contact:[419.5,610]},front_far:{cutY:560,contact:[1045.5,619]},rear_near:{cutY:920,contact:[423.5,967]},rear_far:{cutY:927,contact:[1047.5,975]}});
 const battleSockets=Object.freeze({front_near:{hip:[315,352],fork:[110,553],knee:[575,392]},front_far:{hip:[903,353],fork:[694,559],knee:[1170,399]},rear_near:{hip:[329,683],fork:[124,901],knee:[570,739]},rear_far:{hip:[960,692],fork:[699,904],knee:[1175,728]}});
 function alignBattleSockets(m,edits){if(m.id!=='battle_gear_mgsv2015'||m.pass35BattleGearSockets===true)return;const points={};
  for(const [key,socket]of Object.entries(battleSockets)){points[key+'_upper']=socket.hip;points[key+'_lower']=socket.knee;}
  // Rebasing retains the original upper-leg texture and its visible hull mount.
  rebase(m,points,edits);
  for(const [key,socket]of Object.entries(battleSockets)){const upper=get(m,key+'_upper'),lower=get(m,key+'_lower'),before=clone(lower);
   if(value(upper.textureRotation)!==0)throw Error('Battle Gear fork requires admitted native source basis');
   lower.offset=[(socket.fork[0]-socket.hip[0])*upper.imageScale,-(socket.fork[1]-socket.hip[1])*upper.imageScale];
   edits.push({part:lower.id,parent:upper.id,kind:'native-lower-bearing-seated-in-visible-distal-fork',hipNativeXY:clone(socket.hip),parentForkNativeXY:clone(socket.fork),childBearingNativeXY:clone(socket.knee),before,after:clone(lower),sourceImageScalePreserved:true,qualification:key==='rear_near'?'Projected trunnion axis partly occluded by the admitted cover; no hidden bearing texture invented.':'Visible native bearing and fork axis; authored 2D source registration, not extracted 3D.'});
  }m.pass35BattleGearSockets=true;
 }
 function splitBattleSoles(m,edits){if(m.id!=='battle_gear_mgsv2015'||m.pass35BattleGearSoles===true)return;
  for(const [key,sole]of Object.entries(battleSoles)){const lower=get(m,key+'_lower'),foot=get(m,key+'_foot'),before=clone(foot),whole=polygon(lower),point=sole.contact;
   if(value(lower.textureRotation)!==0||value(lower.rotation)!==0)throw Error('Battle Gear sole requires its admitted unrotated native source basis');
   const offset=[(point[0]-lower.rect[0]-lower.pivot[0])*lower.imageScale,-(point[1]-lower.rect[1]-lower.pivot[1])*lower.imageScale];
   Object.assign(foot,{source:lower.source,rect:clone(lower.rect),pivot:[point[0]-lower.rect[0],point[1]-lower.rect[1]],offset,parent:lower.id,imageScale:lower.imageScale,rotation:0,textureRotation:0,z:lower.z+.001,channels:{},sourceClipPolygonNativeXY:halfPlane(whole,sole.cutY,1,false)});
   // One rigid lower-leg debris transform keeps the complementary pieces joined.
   // The same existing near/far flag and clock remain authoritative on the parent.
   delete foot.detachment;lower.sourceClipPolygonNativeXY=halfPlane(whole,sole.cutY,1,true);
   edits.push({part:foot.id,parent:lower.id,kind:'correct-native-sole-not-turret-or-chassis',before,after:clone(foot),cutNativeY:sole.cutY,contactNativeXY:clone(point),complementaryOriginalLowerPolygon:clone(whole),rigidLowerTransform:true,independentAnkleInvented:false,damageGroupInherited:clone(lower.detachment||null),sourcePNGBytesChanged:false});
  }m.pass35BattleGearSoles=true;
 }
 // The three later Gekko bodies share one set of organic legs per view.
 // Match the width of the foot cuff to the calf, about the sole so its
 // contact line and the parent link's length are both preserved.
 function seatOrganicCuffs(m,edits){
  const right=m.id.endsWith('_right');
  for(const side of ['near','far']){
   const shin=get(m,side+'_lower'),foot=get(m,side+'_foot');
   const scale=1.25,height=foot.rect[3];
   foot.imageScale*=scale;
   foot.pivot[1]=height-(height-foot.pivot[1])/scale;
   if(right)foot.pivot[0]-=(side==='near'?7:9)/foot.imageScale;
   shin.sourceClipPolygonNativeXY=halfPlane(polygon(shin),right?663:668,1,true);
   edits.push({kind:'organic-ankle-registration',parts:[shin.id,foot.id],scale,sourcePixelsChanged:false});
  }
 }
 // The MGS4 ankle cuffs overlap the shin crops at different heights.
 // Rotate the artwork around the knee independently of the ankle.
 function seatGekkoAnkles(m,edits){
  if(m.id.startsWith('pass19__gekko_'))return seatOrganicCuffs(m,edits);
  if(!['gekko_mgs4_ps3_2008','gekko_mgs4_right'].includes(m.id))return;
  // Align the overhanging sprite with the top contour in this camera.
  if(m.id==='gekko_mgs4_right'){
   const top=get(m,'gun');
   top.offset=[top.offset[0]-58,top.offset[1]+6];
   edits.push({kind:'upper-silhouette-alignment',part:top.id,sourcePixelsChanged:false});
  }else{
   // At the historical 75px width the foreshortened foreground toes
   // stopped above the hind foot. Recover its scale about the ankle.
   get(m,'near_foot').imageScale=.375;
   // The rear thigh pulled free in mid-step. Seat both upper ends deeper
   // in this camera and compensate the span up to the same neutral knee.
   for(const side of ['near','far']){
    const thigh=get(m,side+'_upper'),shin=get(m,side+'_lower');
    const length=-shin.offset[1],rise=10;
    thigh.offset[1]+=rise;
    shin.offset[1]-=rise;
    thigh.imageScale*=(length+rise)/length;
    edits.push({kind:'hip-seat',part:thigh.id,rise,sourcePixelsChanged:false});
   }
  }
  for(const [side,footID,angle,shinEdge,footEdge] of m.id==='gekko_mgs4_ps3_2008'?[
   ['far','far_foot',-7.8,915,713],
   ['near','near_foot',-11.9,594,389]
  ]:[
   ['far','far_foot',18.2,949,754],
   ['near','near_foot_other',-2.3,616,738]
  ]){
   const shin=get(m,side+'_lower'),foot=get(m,footID);
   shin.textureRotation=angle;
   shin.sourceClipPolygonNativeXY=halfPlane(polygon(shin),shinEdge,1,true);
   foot.sourceClipPolygonNativeXY=halfPlane(polygon(foot),footEdge,1,false);
   edits.push({kind:'ankle-cuff-alignment',parts:[shin.id,foot.id],angle,shinEdge,footEdge,sourcePixelsChanged:false});
  }
 }
 function remember(m){const keys=m.id==='battle_gear_mgsv2015'?['front_near','front_far','rear_near','rear_far']:['near','far'],legs=[];for(const key of keys){const footID=key==='near'?part(m.id):key+'_foot';legs.push({key,upper:key+'_upper',lower:key+'_lower',foot:footID});}chains.set(m.id,legs);definitions.set(m.id,normalize(m));}
 function apply(catalog){if(catalog?.schema!=='cqc.machine-parts/1'||!Array.isArray(catalog.machines)||!root.CQC_MACHINE_PARTS?.pose)throw Error('Light articulation source catalog unavailable');const next=clone(catalog),changes=[];for(const m of next.machines){if(!ids.includes(m.id))continue;if(m.pass34LightArticulation){remember(m);continue;}const sources=JSON.stringify(m.sources),edits=[];
   if(m.id==='dwalker_mgsv2015'){const gun=get(m,'gun');Object.assign(gun,{rect:[20,989,395,239],pivot:[284,98],imageScale:140/395});delete gun.sourceClipPolygonNativeXY;edits.push({part:'gun',kind:'correct-actual-gatling-not-pilot-seat',nativeRect:gun.rect,sourcePixelsChanged:false});}
   const a=nativeAxes[m.id];rebase(m,{...(pivots[m.id]||{}),...(a?{[a.jointPart]:weaponPivots[m.id]}:{})},edits);alignBattleSockets(m,edits);splitBattleSoles(m,edits);seatGekkoAnkles(m,edits);
   registerWalker(m,edits);
   if(walkerLinks[m.id])for(const side of ['near','far'])splitHip(m,side,edits);
   if(m.id.startsWith('dwalker_'))splitBarrel(m,'gun',m.id.endsWith('right')?995:176,!m.id.endsWith('right'),edits);
   if(m.id.startsWith('walker_gear_'))splitBarrel(m,'gun',m.id.endsWith('right')?1290:176,!m.id.endsWith('right'),edits);
   if(m.id==='battle_gear_mgsv2015')splitBarrel(m,'railgun',1012,true,edits);
   const hull=get(m,'hull');remove(hull,['idleBreath','bodyRoll']);binding(hull,'y','pass34LightCompression',-1);
   const keys=m.id==='battle_gear_mgsv2015'?['front_near','front_far','rear_near','rear_far']:['near','far'];
   for(const key of keys){for(const [i,segment]of ['upper','lower','foot'].entries()){const id=segment==='foot'&&key==='near'?part(m.id):key+'_'+segment,p=get(m,id);remove(p,[key+'Swing',key+'Knee',key+'Foot',key+'Lift']);if(m.id!=='battle_gear_mgsv2015'||segment!=='foot')binding(p,'rotation','pass34Light_'+key+'_'+segment);}}
   if(a){const overridden=new Set([a.part,a.jointPart,...(m.id==='battle_gear_mgsv2015'?['turret']:[])]);for(const p of m.parts)if(overridden.has(p.id))remove(p,['weaponAim','weaponAimDegrees','weaponRecoil']);binding(get(m,a.jointPart),'rotation',a.channel);binding(get(m,a.part),'x','pass34LightRecoilX');binding(get(m,a.part),'y','pass34LightRecoilY');}
   const d=normalize(m),neutral=root.CQC_MACHINE_PARTS.pose(d,{origin:[0,0],channels:{},flags:{}});for(const p of m.parts)if(p.detachment){const t=neutral.get(p.id).matrix;p.detachment.anchor=[t[4]/d.scale[0],-t[5]/d.scale[1]];}
   if(JSON.stringify(m.sources)!==sources)throw Error('Light source pins changed');m.pass34LightArticulation=true;remember(m);changes.push({id:m.id,edits,parts:m.parts.length,sourcePixelsChanged:false,simulationMutation:false});
  }return{catalog:next,changes,limits:[...limits]};}
 function rotations(p,c){return value(p.rotation)+(p.channels.rotation||[]).reduce((n,b)=>n+value(c[b.channel])*b.factor,0);}
 function solve(first,second,target,reference,bend=0){
  const a=Math.hypot(...first),b=Math.hypot(...second),requested=Math.hypot(...target);
  const distance=clamp(requested,Math.abs(a-b)+1e-7,a+b-1e-7);
  const q=[target[0]*distance/(requested||1),target[1]*distance/(requested||1)];
  const base=Math.atan2(q[1],q[0]),spread=Math.acos(clamp((a*a+distance*distance-b*b)/(2*a*distance),-1,1));
  function angles(t){
   const end=[a*Math.cos(t),a*Math.sin(t)],other=Math.atan2(q[1]-end[1],q[0]-end[0]);
   const upper=wrap((Math.atan2(first[1],first[0])-t)/DEG);
   const lower=wrap((Math.atan2(second[1],second[0])-other)/DEG-upper);
   return {upper,lower,error:Math.abs(wrap(upper-reference[0]))+Math.abs(wrap(lower-reference[1]))};
  }
  const choice=bend?angles(base+bend*spread):[angles(base+spread),angles(base-spread)].sort((u,v)=>u.error-v.error)[0];
  return {...choice,clamped:Math.abs(requested-distance)>1e-5,requestedDistance:requested,actualDistance:distance};
 }
 function gait(travel,phaseOffset,stride,lift){const duty=.64,cycle=2*stride/duty,phase=mod(travel/cycle+phaseOffset,1);if(phase<=duty)return{phase,stance:true,shift:cycle*(duty*.5-phase),lift:0,cycle};const t=(phase-duty)/(1-duty),smooth=t*t*(3-2*t);return{phase,stance:false,shift:-stride+2*stride*smooth,lift:Math.sin(Math.PI*t)*lift,cycle};}
 // Suspension travel, elevation at rest relative to the bore, optical
 // head pan, and near-foot reach/lift. Values are in native rig units.
 const commands={
  dwalker:{
   light:[4,-4,4],heavy:[12,-9,11],low:[16,-14,-13,15,7],throw:[8,8,7],
   special:[6,0,-6],specialDown:[14,8,6],specialForward:[10,-6,9,17,14],
   specialBack:[18,-2,-10],super:[15,0,-4],utility:[7,15,15]
  },
  walker:{
   light:[5,-7,-3],heavy:[14,-6,-5,12,16],low:[19,-13,-12,19,6],throw:[11,11,8],
   special:[9,0,-4],specialDown:[15,12,8],specialForward:[10,-4,7,18,14],
   specialBack:[21,-3,-7],super:[16,0,9],utility:[8,14,13]
  },
  gekko:{
   light:[5,-4,0,8,9],heavy:[14,-5,0,17,25],low:[11,-11,0,22,6],throw:[8,7,0,14,11],
   special:[9,0,0],specialDown:[18,-8,0,25,14],specialForward:[15,-3,0,10,26],
   specialBack:[22,-9,0],super:[20,5,0,27,24],utility:[12,12,0]
  },
  demolition:{
   light:[6,0,-8,17,12],heavy:[18,0,9,24,16],low:[13,0,-13,28,5],throw:[10,0,-14,22,24],
   special:[16,0,11,14,9],specialDown:[19,0,-10,11,18],specialForward:[11,0,-6,26,27],
   specialBack:[14,0,15,-9,18],super:[26,0,16],utility:[8,0,-18]
  },
  missile:{
   light:[5,-6,-4,10,13],heavy:[16,-5,6,24,26],low:[18,-13,-13,25,4],throw:[11,8,9,17,19],
   special:[12,4,10],specialDown:[20,-7,7,12,9],specialForward:[14,-5,-5,22,27],
   specialBack:[16,6,11,-7,15],super:[22,-8,-14,31,16],utility:[7,14,17]
  },
  assault:{
   light:[4,-4,-7,11,10],heavy:[21,-9,11,27,31],low:[12,-12,-9,26,9],throw:[9,5,5,25,18],
   special:[18,-11,-7,12,7],specialDown:[17,-4,8,-9,16],specialForward:[11,0,-10],
   specialBack:[14,9,13,-13,21],super:[23,-5,12,27,32],utility:[13,12,7,8,6]
  }
 };
 // Native ankle travel and toe pitch. The classic front support is on
 // the far layer in the right drawing only. The newer long shins have
 // their own sockets and reach, as do the two industrial undercarriages.
 // [reach, lift, degrees, follow-through, drop, knee lift on the way out]
 const kicks={
  gekko:{
   light:[81,58,8,7,4,4],heavy:[110,87,9,12,24,17],low:[91,29,3,8,2,11],
   throw:[86,57,12,6,-6,16],specialDown:[99,35,-1,12,3,21],
   specialForward:[104,81,4,13,28,21],super:[114,92,11,12,30,26]
  },
  missile:{
   light:[99,57,5,7,7,3],heavy:[119,91,9,13,21,17],low:[108,21,2,11,5,10],
   throw:[96,59,15,7,-8,14],specialDown:[104,58,2,12,17,13],
   specialForward:[120,75,5,15,14,19],specialBack:[104,72,8,-12,9,14],
   super:[132,92,6,16,30,25]
  },
  assault:{
   light:[100,62,7,8,4,5],heavy:[124,96,12,13,22,20],low:[111,24,3,10,5,13],
   throw:[101,66,14,3,-12,17],special:[136,91,7,16,17,19],
   specialDown:[105,59,12,8,10,12],specialBack:[111,80,10,-10,14,21],
   super:[134,108,8,15,32,28]
  },
  walker:{heavy:[72,65,6,10,16,12],low:[69,15,4,9,3,12]},
  dwalker:{heavy:[66,56,5,11,14,12],low:[64,16,3,8,5,11]}
 };
 const ease=t=>t*t*(3-2*t);
 // At body contact the engine may cancel part or all of a charge. Read
 // actual displacement from the same attack without writing to the actor.
 // A Codex seek has no live origin and retains the authored open stride.
 const planted=new WeakMap();
 function supportDistance(p,side,start,expected){
  const attack=p.versusAttack,x=p.machineMotion?.travelX;
  if(!attack||typeof attack!=='object'||!finite(x)||p.jump)return expected;
  if(start){planted.set(attack,x);return 0;}
  const origin=planted.get(attack);
  if(!finite(origin))return expected;
  const distance=side*(x-origin);
  return distance+1e-6<Math.abs(expected)?side*Math.max(0,distance):expected;
 }
 function strike(key,p,t,side){
  const stroke=kicks[key]?.[p.moveSlot];
  if(!stroke||p.versusMove.kind!=='melee'||!(p.versusMove.reach>0))return;
  const [reach,lift,roll,follow,drop,fold]=stroke;
  const motion=p.commandMotion,start=p.attackPhase==='startup',active=p.attackPhase==='active';
  const lead=side>0&&(key==='gekko'||key==='walker'||key==='dwalker')?'far':'near';
  // During a travelling blow, keep the supporting foot fixed through
  // impact. Lower the striker first, then bring the support underneath.
  const {active:ticks,recovery,travel}=p.versusMove;
  let advance=motion?.advance||0,progress=motion?.progress||0;
  // A reduced match still moves a charging actor. Keep its rear foot
  // planted even though the follow-through and the extra lift are off.
  if(!motion&&travel&&ticks>0&&p.machineMotion?.nativeWorldScale>0){
   advance=side*travel*ticks/p.machineMotion.nativeWorldScale;
   progress=start?0:active?Math.min(1,t+1/ticks):1;
  }
  const moved=advance?supportDistance(p,side,start,advance*progress):0;
  const landing=advance&&recovery>1?Math.round(.54*recovery)/recovery:1;
  const u=start?t:active?1:Math.max(0,1-t/landing);
  const a=ease(u),curl=motion?4*a*(1-a):0;
  const pass=motion&&!start?(active?ease(t):1):0;
  const back=landing<1&&!start&&!active?ease(Math.max(0,(t-landing)/(1-landing))):0;
  // Do not let closest-angle selection exchange the knee solutions
  // as the ankle crosses the hip. The Walker Gear plates fold on the
  // same side in both drawings, unlike the D-Walker.
  const bend=key==='walker'?1:key==='dwalker'?side:-side;
  return {lead,bend,shift:side*(reach+follow*pass)*a,lift:(lift-drop*pass)*a+fold*curl,
   pitch:side*(roll*a-4*curl),support:-moved*(1-back),
   raise:4*back*(1-back)*Math.min(motion?11:3,Math.abs(moved)*.5)};
 }
 function command(id,p,t){
  if(!p.animationActive||!p.versusMove||!p.attackPhase||p.hit||p.motionEvent||
     p.flags?.part0Destroyed||p.flags?.part1Destroyed)return;
  const key=id.startsWith('walker_gear_')?'walker':id.startsWith('dwalker_')?'dwalker':
   id.startsWith('gekko_mgs4_')?'gekko':id.startsWith('pass19__gekko_suicide_')?'demolition':
   id.startsWith('pass19__gekko_missile_')?'missile':id.startsWith('pass19__gekko_mgr')?'assault':null;
  if(!key||!Object.hasOwn(commands[key],p.moveSlot))return;
  const [travel,angle,pan,step=0,lift=0]=commands[key][p.moveSlot];
  const curve=t*t*(3-2*t),sign=id.endsWith('_right')?1:-1;
  const load=p.attackPhase==='startup'?curve:p.attackPhase==='active'?1:1-curve;
  // A one-frame shot is already braced at contact. Recover the barrel
  // along its own axis during the first six ticks of follow-through.
  const shot=p.versusMove.kind==='projectile';
  const age=p.attackPhase==='active'?0:p.attackPhase==='recovery'?1+t*(p.versusMove.recovery||1):6;
  const impulse=shot?Math.max(0,1-age/6)**2:0;
  const motion=p.commandMotion;
  // Do not move a live muzzle. Sight and chassis follow through on
  // separate hinges. A travelling attack uses the whole step below.
  const brace=!shot&&motion?motion.load:load;
  const aim=!shot&&motion?motion.arm:load;
  const panAmount=motion?.tool??load;
  const reach=motion?.advance?0:step*(motion?.tip??load);
  const missile=key==='missile'&&p.moveSlot==='special';
  return {stroke:strike(key,p,t,sign),compression:brace*travel,aim:sign*angle*aim,pan:sign*pan*panAmount,
   x:sign*reach,y:motion?.advance?0:lift*(motion?.arm??load),impulse:missile?0:impulse,pod:missile?sign*load*8:0};
 }
 function aim(def,result,state,a){if(!a)return;const request=result.machineAim||state?.machineAim,kind=request?.kind||result.motionEvent?.kind;if(kind&&!aimAxes[def.id]?.byAttackKind?.[kind])return;const c=result.channels,target=request?.targetRig;if(Array.isArray(target)&&target.length===2&&target.every(finite)){const poses=root.CQC_MACHINE_PARTS.pose(def,result),base=sourceXY(poses.get(a.part),a.baseNativeXY),tip=sourceXY(poses.get(a.part),a.tipNativeXY),joint=poses.get(a.jointPart).matrix,pivot=[joint[4],joint[5]],u=[tip[0]-base[0],tip[1]-base[1]],length=Math.hypot(...u),distance=Math.hypot(target[0]-pivot[0],target[1]-pivot[1]);if(length>1e-6&&distance>1e-6){const theta=Math.atan2(u[1],u[0]),normal=[-u[1]/length,u[0]/length],offset=[base[0]-pivot[0],base[1]-pivot[1]],side=offset[0]*normal[0]+offset[1]*normal[1],wanted=wrap((theta-Math.atan2(target[1]-pivot[1],target[0]-pivot[0])+Math.asin(clamp(side/distance,-1,1)))/DEG);c.pass34LightAim=clamp(wanted,a.minDegrees,a.maxDegrees);result.machineAimSolution={part:a.part,channel:a.channel,requestedDegrees:wanted,actualDegrees:c.pass34LightAim,limited:Math.abs(wanted-c.pass34LightAim)>1e-6,sourceNativeAxis:true};}}
  const recoil=clamp(Math.max(value(c.weaponRecoilImpulse)*2.4,-value(c.weaponRecoil)*.4),0,2.4);if(recoil<=0)return;const poses=root.CQC_MACHINE_PARTS.pose(def,result),base=sourceXY(poses.get(a.part),a.baseNativeXY),tip=sourceXY(poses.get(a.part),a.tipNativeXY),p=def.parts.find(p=>p.id===a.part),parent=p.parent?poses.get(p.parent).matrix:[def.scale[0],0,0,def.scale[1],0,0],length=Math.hypot(tip[0]-base[0],tip[1]-base[1]),x=-(tip[0]-base[0])/length*recoil,y=-(tip[1]-base[1])/length*recoil,d=parent[0]*parent[3]-parent[1]*parent[2];c.pass34LightRecoilX=(parent[3]*x-parent[2]*y)/d;c.pass34LightRecoilY=-(-parent[1]*x+parent[0]*y)/d;
 }
 function presentationPose(id,p,state=null){const def=definitions.get(id),legs=chains.get(id);if(!def||!p)return p;const result={...p,channels:{...(p.channels||{})},flags:{...(p.flags||{})}},c=result.channels,dead=p.defeated===true||p.ko===true||/^(dead|collapse|ko)$/.test(p.action||'')||value(c.collapse)>0,walking=!dead&&(/walk|dash|run/.test(p.action||'')||p.walk===true),motion=p.machineMotion||state?.machineMotion,realTravel=finite(motion?.travelX),activeWalking=walking&&!p.commandMotion&&(!p.reducedMotion||realTravel),stride=id==='battle_gear_mgsv2015'?6:8,lift=id.includes('gekko')?10:7,travel=realTravel?motion.travelX:value(p.frame)*.38,attacking=!dead&&(p.attacking===true||/attack|shoot|heavy|light|special|super/.test(p.action||'')),progress=clamp(value(p.phaseProgress),0,1),brace=dead?0:clamp(value(c.weaponBrace)||(attacking?Math.sin(progress*Math.PI):0),0,1);
  const move=dead?null:command(id,p,progress);
  if(move){
   const head=id.startsWith('pass19__gekko_')?'optic':'sensor';
   if(move.pan)result.support={id,joints:{[head]:{rotation:move.pan}}};
   // The launcher follows its own trunnion. A missile discharge is not
   // a machine-gun shot and must not cycle the coaxial gun.
   // The live body lock has already elevated this socket through the
   // native weapon channel. Do not add the free preview tilt a second time.
   const locked=p.versusAttack?.pass19BodyAimTarget&&Number.isFinite(p.weaponAim);
   if(move.pod&&!locked)result.support.joints.paired_missile_pod={rotation:move.pod};
   c.weaponRecoilImpulse=move.impulse;
   c.weaponRecoil=0;
   c.cameraSweep=0;
  }
  // Tracking is solved against the current muzzle after suspension travel.
  // Never apply the preview elevation on top of a live target lock.
  const target=result.machineAim||state?.machineAim;
  c.pass34LightCompression=0;c.pass34LightAim=move&&!target?move.aim:0;
  c.pass34LightRecoilX=0;c.pass34LightRecoilY=0;
  for(const leg of legs)for(const segment of ['upper','lower','foot'])c['pass34Light_'+leg.key+'_'+segment]=0;
  // The two original Gekkos have straight hip/knee/ankle socket chains.
  // Square the load before solving them so that the knees decelerate at
  // full extension. Only the left-view dome is a separate drawing.
  let settle=0;
  if(!state&&!dead&&!walking&&!attacking&&!target&&!move&&(id==='gekko_mgs4_ps3_2008'||id==='gekko_mgs4_right')){
   const phase=root.CQC_MACHINES_SIGNAUX?.standbyPhase?.(p);
   if(phase){
    const angle=phase*Math.PI*2,sweep=Math.sin(angle),load=.5-.5*Math.cos(angle);
    settle=(load*(.95+.13*sweep))**2;
    const side=id==='gekko_mgs4_right'?1:-1;
    c.pass34LightAim=side*(2.9*sweep-1.6*load);
    if(side<0)result.support={id,joints:{optic:{rotation:4.6*sweep+1.6*Math.sin(2*angle)}}};
   }
  }
  if(p.shieldPose&&!state&&!dead&&!walking&&!attacking&&!target&&!move){
   // Fold at the hip without a stride. The original socket solver below
   // holds both feet on their neutral positions, even at full extension.
   const {reach,face,sight,grip}=p.shieldPose;
   settle=(id.startsWith('gekko_mgs4_')?1.26:2.2)*reach*reach;
   c.pass34LightAim=face*sight;
   c.cameraSweep=face*(sight*.7-grip);
  }
  // A presentation step is made on the spot. Never convert the screen
  // coordinate or the other player's movement into travel for these feet.
  const inPlace=finite(p.cueLevel),flex=inPlace?clamp(p.cueLevel,0,1)*4.5:0;
  // The two MGS4 drawings have collinear hip, knee and ankle sockets.
  // The closest solution can flip the knee as the foot passes the hip.
  // Keep the fold towards the front of the current view throughout gait.
  const limbMotion=p.commandMotion;
  const stroke=move?.stroke;
  const advance=move&&!stroke&&root.CQC_MACHINES_SIGNAUX?.transfer(limbMotion,34,Math.max(14,lift));
  const bend=(activeWalking||limbMotion||settle||stroke)&&!inPlace?(id==='gekko_mgs4_right'?-1:id==='gekko_mgs4_ps3_2008'?1:0):0;
  const neutral=root.CQC_MACHINE_PARTS.pose(def,result),compression=dead?0:settle+flex+(activeWalking&&!inPlace?(id==='battle_gear_mgsv2015'?12:3):0)+(move?move.compression:brace*2.4);c.pass34LightCompression=compression;const current=root.CQC_MACHINE_PARTS.pose(def,result),diagnostics=[];
  for(const [index,leg]of legs.entries()){const disabled=dead||result.flags['part'+(/far/.test(leg.key)?1:0)+'Destroyed']===true||value(c[leg.key+'Damage'])>0;if(disabled)continue;const offset=legs.length===4?{front_near:0,rear_far:0,front_far:.5,rear_near:.5}[leg.key]:index*.5,g=advance?advance[leg.key==='near'?0:1]:activeWalking?(inPlace?
    {phase:progress,stance:index!==p.stepSide,shift:0,lift:index===p.stepSide&&!p.reducedMotion?lift*Math.sin(progress*Math.PI):0}:
    gait(travel,offset,stride,lift)):{phase:0,stance:true,shift:0,lift:0},event=result.motionEvent,stomp=event&&/stomp|step|kick/.test(event.kind||event.id||'')&&(event.sources||[0]).some(i=>(i%2?'far':'near')===(/far/.test(leg.key)?'far':'near')),eventLift=stomp&&result.motionPhase==='windup'?Math.sin(clamp(value(event.age)/Math.max(1,value(event.warn)),0,1)*Math.PI)*16:0,
    lead=leg.key===stroke?.lead,near=leg.key==='near'&&move,kick=!move&&id.includes('gekko')&&leg.key==='near'&&attacking&&/heavy|light|kick|attack/.test(p.action||'')&&!/stomp|shot|gun|gatling|beam|volley|rail/.test(event?.kind||'')?Math.sin(progress*Math.PI):0,
    foot=neutral.get(leg.foot).matrix,
    shift=stroke?(lead?stroke.shift:stroke.support):g.shift+(near?move.x:kick*13),
    raised=stroke?(lead?stroke.lift:stroke.raise):g.lift+eventLift+(near?move.y:kick*18),
    target=[foot[4]+shift,foot[5]-raised],upper=def.parts.find(p=>p.id===leg.upper),lower=def.parts.find(p=>p.id===leg.lower),end=def.parts.find(p=>p.id===leg.foot),parent=upper.parent?current.get(upper.parent).matrix:[def.scale[0],0,0,def.scale[1],0,0],q=inverse(parent,target),joint=[upper.offset[0],-upper.offset[1]],v1=[lower.offset[0],-lower.offset[1]],v2=[end.offset[0],-end.offset[1]],baseUpper=rotations(upper,c),baseLower=rotations(lower,c),delta=solve(v1,v2,[q[0]-joint[0],q[1]-joint[1]],[baseUpper,baseLower],lead?stroke.bend:bend),u=wrap(delta.upper-baseUpper),l=wrap(delta.lower-baseLower);
   if(activeWalking||compression||eventLift||kick||stroke&&(shift||raised)){c['pass34Light_'+leg.key+'_upper']=u;c['pass34Light_'+leg.key+'_lower']=l;c['pass34Light_'+leg.key+'_foot']=id==='battle_gear_mgsv2015'?0:-u-l+(lead?stroke.pitch:0);}
   diagnostics.push({key:leg.key,phase:g.phase,stance:stroke?raised===0:g.stance,travelSource:realTravel?'actual-native-displacement':'engine-frame-analytic',targetRig:target,clamped:delta.clamped,requestedDistance:delta.requestedDistance,actualDistance:delta.actualDistance,sourceLengthUpper:Math.hypot(...v1),sourceLengthLower:Math.hypot(...v2),...(id==='battle_gear_mgsv2015'?{terminalMode:'rigid-native-sole-contact',contactNativeXY:clone(battleSoles[leg.key].contact),independentAnkleInvented:false}:{})});
  }
  if(!dead)aim(def,result,state,nativeAxes[id]);result.pass34LightMotion={schema:'cqc.pass34.light-rigid-contact/1',id,realTravel,travelX:realTravel?travel:null,walking:activeWalking,compression,legs:diagnostics};return result;
 }
 root.CQC_PASS34_LIGHT_ARTICULATION=Object.freeze({schema:'cqc.pass34.light-native-articulation/1',apply,presentationPose,ids,limits,aimAxes,sourcePoints,weaponPoints,gait,solve,geometry:()=>Object.fromEntries([...definitions].map(([id,d])=>[id,{parts:d.parts.length,legs:clone(chains.get(id)),pivots:pivots[id]||null,...(id==='battle_gear_mgsv2015'?{sourceSockets:clone(battleSockets),soleMode:'rigid-native-lower',locomotionCompression:12}:{})}])),audit:Object.freeze({sourcePixelsChanged:false,simulationMutation:false,absolute1to1Certified:false})});
 if(typeof module==='object'&&module.exports)module.exports=root.CQC_PASS34_LIGHT_ARTICULATION;
})(globalThis);
