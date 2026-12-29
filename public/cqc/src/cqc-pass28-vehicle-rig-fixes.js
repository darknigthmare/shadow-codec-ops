/* PASS28: source-preserving attachment fixes for reviewed vehicle and support rigs. */
(function(root){'use strict';
const GROUP=Object.freeze(['hind_d_mgs1_ps1_1998','harrier_mgs2_ps2_2001','m1_mgs1_ps1_1998','bulldozer_mg1_msx1987','grad_mgr2013','gekko_mgs4_ps3_2008','gekko_mgs4_right','dwarf_gekko_mgs4_ps3_2008','dwalker_mgsv2015','dwalker_mgsv_right','walker_gear_mgsv2015','walker_gear_mgsv_right','battle_gear_mgsv2015','mk2_mgs4_ps3_2008','mk2_mgs4_right','mk3_mgs4_ps3_2008','mk3_mgs4_right','khamsin_mgr2013_left','khamsin_mgr2013_right','cunningham_hover_platform_mpo2006','virgil_at9_survive2018',"pass19__gekko_suicide_mgs4","pass19__gekko_missile_mgs4","pass19__gekko_mgr","pass19__dwarf_gekko_trenchcoat_mgs4","pass19__dwarf_gekko_humanoid_mgr","pass19__gekko_suicide_mgs4_right","pass19__gekko_missile_mgs4_right","pass19__gekko_mgr_right","pass19__dwarf_gekko_trenchcoat_mgs4_right","pass19__dwarf_gekko_humanoid_mgr_right"]);
const clone=v=>JSON.parse(JSON.stringify(v)), DEG=Math.PI/180,finite=v=>Number.isFinite(v),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let definitions=null;
const limits=Object.freeze(['All art remains source-led authored 2D adaptation, not original model extraction or an absolute 1:1 certificate.','Displayed sizes are framing in game units; native rig metadata does not substantiate canonical human-scale centimetres.','Tracked tread animation and wheel roll require independent rotating/tread phases; no flat projected whole track is rotated like a wheel.','Bulldozer source is MG1 MSX 1987, while the prior Arsenal encounter labels MGS1; it is not evidence for an MGS1 bulldozer.','Mk. II/III Arsenal tool pins require the later native Mk completion atlas. The Mk.III sensor is a gameplay proxy for interference.','Blade Wolf and Peace Walker cardboard boxes are native body pose sprites, not independently segmented machine rigs; this helper cannot manufacture missing pieces.']);
const targetParts=Object.freeze({harrier:[{part:'fuselage'}],hind_d:[{part:'main_rotor'},{part:'fuselage',point:[399,152]},{part:'canopy'}],m1tank:[{part:'near_track'},{part:'far_track'},{part:'turret'}],bulldozer:[null,null,null,null],grad:[{part:'near_shield'},{part:'far_shield'},{part:'hull'}],battle_gear:[{part:'front_near_lower'},{part:'front_far_lower'},{part:'railgun'},{part:'hull'}],dwalker:[{part:'near_lower'},{part:'far_lower'},{part:'gun'},{part:'sensor'}],walker_column:[{part:'near_lower'},{part:'far_lower'},{part:'hull'}],gekko:[{part:'near_lower'},{part:'far_lower'},{part:'hull'}],dwarf_swarm:[{part:'arm0_upper'},{part:'arm1_upper'},{part:'sphere'}],mk2:[null,null,{part:'hull'}],mk3:[null,null,{part:'hull'}]});
// Pins are local to each supplied camera, including the separate right soles.
const carriers={
 left:{near:[[309,339],[163,440],[683,317],[534,470],[1056,392]],far:[[1350,325],[1261,430],[298,501],[140,632],[687,568]]},
 right:{near:[[274,342],[158,427],[642,324],[536,455],[244,161]],far:[[1357,319],[1281,429],[301,508],[164,628],[1380,172]]}
};
function seatCarrier(m,p,edits){
 const right=m.id.endsWith('_right'),hull=p('hull');
 const pin=(part,point)=>{part.pivot=[point[0]-part.rect[0],point[1]-part.rect[1]]};
 function register(part,a,b,x,y){
  pin(part,a);
  const u=b[0]-a[0],v=b[1]-a[1];
  part.imageScale=Math.hypot(x,y)/Math.hypot(u,v);
  part.textureRotation=((Math.atan2(y,x)-Math.atan2(v,u))/DEG+540)%360-180;
 }
 // The camera plates put their bearings on opposite ends of some
 // drawings. Register each rigid shell to its existing bone, including
 // the forearm on the far side. Keep the unposed catalogue dimensions
 // used for reference bounds, body contacts and the player camera.
 const pins=right?{
  near:[[1005,554],[848,617],[1460,559],[1202,585]],
  far:[[561,725],[701,783],[817,729],[1103,743]]
 }:{
  near:[[1016,544],[869,600],[1441,556],[1224,572]],
  far:[[589,722],[699,779],[854,720],[1081,747]]
 };
 for(const [side,[shoulder,sleeve,elbow,wrist]] of Object.entries(pins)){
  const upper=p(side+'_upper_arm'),lower=p(side+'_forearm'),grip=p(side+'_red_grip');
  for(const [piece,a,b,next] of [[upper,shoulder,sleeve,lower],[lower,elbow,wrist,grip]]){
   const variant={rect:piece.rect,when:'khamsinBearings'};
   register(variant,a,b,next.offset[0],-next.offset[1]);
   (piece.variants??=[]).push(variant);
   edits.push({part:piece.id,kind:'carrier-bearing',pins:[a,b],sourcePixelsChanged:false});
  }
 }
 for(const [side,[hip,knee,socket,ankle,toe]] of Object.entries(carriers[right?'right':'left'])){
  const upper=p(side+'_upper'),lower=p(side+'_lower'),foot=p(side+'_foot'),near=side==='near';
  pin(foot,toe);
  foot.imageScale=(near?122:114)/foot.rect[2];
  const depth=near?75:72,reach=hull.offset[1]-depth-(foot.rect[3]-foot.pivot[1])*foot.imageScale-(near?0:6);
  const y=reach*.49,bend=right?(near?45:38):(near?52:46),stance=near?-72:72;
  upper.offset=[stance,-depth];lower.offset=[bend,-y];foot.offset=[-bend,y-reach];
  register(upper,hip,knee,bend,y);
  register(lower,socket,ankle,-bend,reach-y);
  edits.push({kind:'carrier-support',side,hip,knee,socket,ankle,toe,sourcePixelsChanged:false});
 }
}

function apply(catalog){if(!catalog||catalog.schema!=='cqc.machine-parts/1'||!Array.isArray(catalog.machines))throw Error('PASS28 vehicle rig catalogue invalid');const next=clone(catalog),changes=[];
for(const m of next.machines){if(!GROUP.includes(m.id))continue;const edits=[];const p=id=>{let q=m.parts.find(p=>p.id===id);if(!q)throw Error('PASS28 missing reviewed part '+m.id+'/'+id);return q;};
function attach(id,parent){const a=p(id),b=p(parent);if(a.parent===parent)return;if(a.parent)throw Error('PASS28 existing parent contract differs: '+m.id+'/'+id);const old=a.offset||[0,0];a.offset=[old[0]-b.offset[0],old[1]-b.offset[1]];a.parent=parent;edits.push({part:id,kind:'attached-native-child',parent,neutralPreserved:true});}
function removeChannel(id,channel){let q=p(id);for(const key of Object.keys(q.channels||{})){q.channels[key]=q.channels[key].filter(x=>x.channel!==channel);if(!q.channels[key].length)delete q.channels[key];}edits.push({part:id,kind:'removed-independent-'+channel});}
function set(id,key,value){const a=p(id);a[key]=clone(value);edits.push({part:id,kind:'native-'+key+'-correction'});}
if(m.id==='harrier_mgs2_ps2_2001'){for(const q of m.parts){if(q.id==='fuselage')continue;attach(q.id,'fuselage');removeChannel(q.id,'airTilt');}}
else if(m.id==='hind_d_mgs1_ps1_1998'){
 // Historical rectangles sampled a tail rotor as a wheel, and a gear bay as the tail rotor.
 const tail=p('tail_rotor'),nw=p('near_wheel'),fw=p('far_wheel');
 Object.assign(tail,{rect:[54,754,265,242],pivot:[144,143],imageScale:65/265});delete tail.sourceClipPolygonNativeXY;
 Object.assign(nw,{rect:[821,779,219,209],pivot:[154,140],imageScale:47/219});delete nw.sourceClipPolygonNativeXY;
 Object.assign(fw,{rect:[1160,749,344,245],pivot:[240,176],imageScale:41/344});delete fw.sourceClipPolygonNativeXY;
 edits.push({kind:'corrected-actual-native-source-identity',parts:['tail_rotor','near_wheel','far_wheel']});
 for(const [id,n]of [['main_rotor',0],['tail_rotor',0],['canopy',2],['near_wheel',2],['far_wheel',2]]){const q=p(id);q.detachment.when='part'+n+'Destroyed';q.detachment.clock='destroy'+n+'Frames';}
 for(const q of m.parts){if(q.id==='fuselage')continue;attach(q.id,'fuselage');}
 const rotor=p('main_rotor');m.sources.push({id:'pass28_rotor',file:'assets/machines-pass28/hind-main-rotor-native-phases-v1.png',sha256:'eb62b061b134c074dfec3f60352a685de9a6364e2c1531bc411f46aa1d43a262',bytes:1653705,width:1536,height:1024});
 const phaseRects=[[12,84,763,375],[776,107,752,361],[14,568,761,356],[785,566,741,358]],phasePivots=[[374,286],[352,268],[372,254],[382,263]];
 Object.assign(rotor,{source:'pass28_rotor',rect:phaseRects[0],pivot:phasePivots[0],imageScale:.75,offset:[39,91],rotation:0,channels:{},variants:phaseRects.map((rect,index)=>({when:'hindMainRotorFrame'+index,source:'pass28_rotor',rect,pivot:phasePivots[index],imageScale:.75,textureRotation:0}))});delete rotor.sourceClipPolygonNativeXY;
 edits.push({part:'main_rotor',kind:'four-native-horizontal-perspective-phases',shaftAnchorWorld:[14,320],phasePivots,mainBladeCount:5,screenPlaneRotation:false});

}
else if(m.id.startsWith('pass19__')){
 for(const q of m.parts.filter(q=>/^(?:near|far)_upper$/.test(q.id))){for(const key of Object.keys(q.channels||{})){const rows=q.channels[key].filter(row=>!/(?:near|far)Lift$/.test(row.channel));if(rows.length)q.channels[key]=rows;else delete q.channels[key];}edits.push({part:q.id,kind:'preserved-native-parent-and-anchored-hip'});}
 if(m.id.includes('trenchcoat')){const hat=p('fedora');hat.parent='upper_unit';hat.offset=[0,43];hat.channels={};edits.push({part:'fedora',kind:'hat-brim-mounted-on-upper-tripod',worldYUp:400,sourceProjectionPreserved:true});}
 if(m.id.includes('trenchcoat')||m.id.includes('humanoid')){const upper=p('upper_unit');for(const id of ['near_upper_arm','far_upper_arm']){const q=p(id);if(q.parent!=='lower_unit')throw Error('PASS28 upper tripod arm parent contract');q.parent='upper_unit';q.offset=[q.offset[0]-upper.offset[0],q.offset[1]-upper.offset[1]];edits.push({part:id,kind:'upper-tripod-shoulder-attachment',neutralPreserved:true});}}
}
else if(m.id==='m1_mgs1_ps1_1998'){attach('turret','hull');attach('cannon','hull');attach('machine_gun','hull');for(const id of ['near_track','far_track'])attach(id,'hull');}
else if(m.id==='bulldozer_mg1_msx1987'){for(const q of m.parts)if(q.id!=='hull')attach(q.id,'hull');removeChannel('blade','bladeLift');m.pass28EditionConflict=true;edits.push({kind:'static-blade-projection-preserved',reason:'Native links are one-piece fixed projected hydraulic modules; a blade rotation alone broke their attachment.'});}
else if(m.id==='dwarf_gekko_mgs4_ps3_2008'){attach('lens','sphere');for(const q of m.parts.filter(q=>/^arm\d_upper$/.test(q.id)))attach(q.id,'sphere');}
else if(m.id==='cunningham_hover_platform_mpo2006'){for(const q of m.parts)if(q.id!=='casing')attach(q.id,'casing');}
else if(m.id==='virgil_at9_survive2018'){for(const q of m.parts)if(q.id!=='body')attach(q.id,'body');}
else{
const hull=p('hull');for(const q of m.parts){if(q.id==='hull'||q.parent)continue;attach(q.id,'hull');}
 // A leg's hip is a joint, not an independent translating root. The knee rotates below it.
 for(const q of m.parts.filter(q=>/(?:^|_)upper$/.test(q.id)&&!q.id.includes('arm'))){for(const key of Object.keys(q.channels||{})){const rows=q.channels[key].filter(row=>!/(?:near|far)Lift$/.test(row.channel));if(rows.length)q.channels[key]=rows;else delete q.channels[key];}edits.push({part:q.id,kind:'anchored-hip-no-independent-lift'});}
 if(/^mk[23]_/.test(m.id)){
  for(const id of ['near_upper','far_upper']){const q=p(id);q.offset[1]+=12;edits.push({part:id,kind:'closed-visible-hip-gap',yUpDelta:12});}
  // Camera head follows the independently articulated existing native neck source.
  const camera=p('camera'),stalk=p('camera_stalk');let absCam=[camera.offset[0]+hull.offset[0],camera.offset[1]+hull.offset[1]],absStalk=[stalk.offset[0]+hull.offset[0],stalk.offset[1]+hull.offset[1]];camera.parent='camera_stalk';camera.offset=[absCam[0]-absStalk[0],absCam[1]-absStalk[1]];
  // Three former target pools denote tools/core, not left/right legs. Do not detach legs for those labels.
  for(const q of m.parts){if(q.detachment){delete q.detachment;edits.push({part:q.id,kind:'removed-false-tool-target-detachment'});}}
 }
 if(/^walker_gear_/.test(m.id)){for(const id of ['near_upper','far_upper']){p(id).offset[1]+=10;edits.push({part:id,kind:'closed-visible-hip-gap',yUpDelta:10});}p('gun').detachment.when='part2Destroyed';p('gun').detachment.clock='destroy2Frames';edits.push({part:'gun',kind:'corrected-existing-core-pool'});}
 if(/^dwalker_/.test(m.id)){for(const [id,n]of [['gun',2],['sensor',3]]){if(p(id).detachment){p(id).detachment.when='part'+n+'Destroyed';p(id).detachment.clock='destroy'+n+'Frames';}}}
 if(m.id==='grad_mgr2013'){
  const q=p('near_shield');Object.assign(q,{rect:[1183,728,304,267],pivot:[270,134],imageScale:180/304,offset:[-60-hull.offset[0],254-hull.offset[1]]});delete q.sourceClipPolygonNativeXY;
  edits.push({part:'near_shield',kind:'corrected-cannon-region-mislabeled-as-shield',nativeSourceRect:q.rect,hingeSourceXY:[1453,862]});
  const cannon=p('cannon'),scale=cannon.imageScale,old=cannon.pivot,newPivot=[310,118];cannon.offset=[cannon.offset[0]+(newPivot[0]-old[0])*scale,cannon.offset[1]-(newPivot[1]-old[1])*scale];cannon.pivot=newPivot;cannon.channels.rotation=[{channel:'weaponAim',factor:1}];edits.push({part:'cannon',kind:'source-receiver-pivot',neutralPreserved:true,nativeSourceXY:[1070,167]});
 }
 if(m.id==='battle_gear_mgsv2015'){const gun=p('railgun'),turret=p('turret');gun.offset=[gun.offset[0]-turret.offset[0],gun.offset[1]-turret.offset[1]];gun.parent='turret';edits.push({part:'railgun',kind:'aim-joint-follows-native-turret',neutralPreserved:true});}
 if(m.id==='gekko_mgs4_right'){const q=p('near_foot_other');q.channels={rotation:[{channel:'nearFoot',factor:1,cosmetic:true}]};edits.push({part:q.id,kind:'restored-missing-foot-joint-channel'});}
}
if(/^khamsin_mgr2013_/.test(m.id))seatCarrier(m,p,edits);
if(m.id==='pass19__dwarf_gekko_humanoid_mgr_right'){
 const connector=p('vertical_connector_upper');connector.offset[1]=25;
 edits.push({kind:'seat-vertical-connector',part:connector.id,sourcePixelsChanged:false});
}
// Keep detachment anchors at the corrected neutral source joints. Renderer owns dynamic event-pose snapshots.
if(root.CQC_MACHINE_PARTS?.normalizeCatalog&&root.CQC_MACHINE_PARTS?.pose){let d=root.CQC_MACHINE_PARTS.normalizeCatalog({schema:catalog.schema,machines:[m]}).get(m.id),ps=root.CQC_MACHINE_PARTS.pose(d,{origin:[0,0],channels:{},flags:{}});for(const q of m.parts)if(q.detachment){let mat=ps.get(q.id).matrix;q.detachment.anchor=[mat[4]/d.scale[0],-mat[5]/d.scale[1]];}}
changes.push({id:m.id,status:edits.length?'corrected':'reviewed-no-transform-anomaly',edits,sourceBytesChanged:false,parts:m.parts.length});}
if(root.CQC_MACHINE_PARTS?.normalizeCatalog)definitions=root.CQC_MACHINE_PARTS.normalizeCatalog(next);return{catalog:next,changes,limits:[...limits]};}
function transform(m,p){return[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];}
function inverse(m,p){const d=m[0]*m[3]-m[1]*m[2],x=p[0]-m[4],y=p[1]-m[5];return[(m[3]*x-m[2]*y)/d,(-m[1]*x+m[0]*y)/d];}
// Terrain supports are resolved in native actor coordinates. The historic
// Mk. II and tripod costume contracts keep their original local skeleton.
// Deliberate commands remain readable when cosmetic movement is disabled.
// Drive the upper joints before solving the two supporting limbs. The last
// value is suspension travel in native units, never a world translation.
const tripodCommands={
 light:[22,16,8,3],heavy:[34,28,-10,11],low:[48,26,-9,14],throw:[31,9,24,10],
 special:[21,33,-7,6],specialDown:[37,23,19,10],specialForward:[45,-25,-14,18],
 specialBack:[13,-32,-26,13],super:[8,39,12,16],utility:[17,-9,23,8]
};
// The lower Tripod carries a second pair of hands. The leading palm
// intercepts below the upper unit, the rear hand stays planted. On the
// coated model the whole terminal drawing pivots with the forearm.
const lowerPalm={
 light:[22,56],heavy:[30,73],low:[18,12],throw:[16,51],special:[19,62],
 specialDown:[14,30],specialForward:[32,56],specialBack:[12,43],super:[31,76]
};
const scoutCommands={
 light:[9,3],heavy:[16,7],low:[24,10],throw:[10,8],special:[19,5],
 specialDown:[29,3],specialForward:[-13,8],specialBack:[-23,5],super:[-16,9],utility:[11,11]
};
// Axe position at the end of startup, at the end of contact, and
// hydraulic compression. A lock holds the raised load through contact.
const carrierCommands={
 light:[.30,.07,5],heavy:[.84,.12,15],low:[.19,.03,22],throw:[.39,.16,13],
 special:[1,.11,19],specialDown:[.31,.31,13],specialForward:[.38,.05,12],
 specialBack:[.17,.17,5],super:[.96,.29,24],utility:[.09,.09,16]
};
// The angle is measured at the two grips. The teeth have to finish
// descending during contact, while the hips are still under load.
// Windup height, first touch, follow-through and fraction spent lifting.
// The last two columns, where present, fold the shoulder, forearm and
// wrist on short strokes. Values are absolute angle offsets in degrees
// after the carrier's .7 reduction, for the right and left cameras.
// Their bodies have different widths and different grip clearances.
const carrierAmplitude=.7;
const strokes={
 light:[.114,-.143,-.203,.30,[-38,-6,3],[-91,-32,7]],
 medium:[.33,-.153,-.233,.35,null,[-54,-16,10]],
 heavy:[.66,-.147,-.274,.45,null,[-62,-14,7]],
 low:[.046,-.258,-.294,.20,null,[-69,-14,5]],
 special:[.85,-.162,-.284,.49],
 super:[.92,-.179,-.285,.52],
 airLight:[.082,-.108,-.147,.27,[-45,-7,-2],[-88,-31,3]],
 airHeavy:[.31,-.129,-.208,.33,[-8,-2,-2],[-61,-19,4]],
 launcher:[.064,-.234,-.025,.19,[-47,-4,6],[-90,-30,10]],
 rush:[.17,-.135,-.184,.33,[-30,-2,3],[-86,-31,8]]
};
function driveAxe(id,p,m,c,phase){
 if(m.kind!=='melee'||!(m.startup>0&&m.active>0&&m.recovery>0))return false;
 const key=Object.hasOwn(strokes,m.name)?m.name:p.moveSlot;
 if(!Object.hasOwn(strokes,key))return false;
 const profile=strokes[key];
 const [height,touch,finish,rise]=profile;
 const side=id.endsWith('_left')?-1:1;
 // Left and right are separate paintings. The low tooth projects
 // farther below the socket in the left drawing.
 const offset=side<0 ? .045 : 0;
 // Core's long blade attacks use a mid-level contact box throughout.
 const middle=m.reach>300;
 const first=touch+offset+(middle ? .012 : 0),last=finish+offset+(middle ? .04 : 0);
 const peak=p.commandMotion?height:0;
 const phaseName=p.attackPhase;
 const wind=p.commandMotion?m.startup*rise:0,drop=m.startup-wind;
 const tail=Math.min(2,m.recovery*.12),duration=m.active+tail;
 const velocity=(last>first ? .72 : 1.86)*(last-first)/duration;
 const smooth=t=>t*t*(3-2*t);
 let angle,lead;
 if(phaseName==='startup'){
  const t=m.startup*phase;
  if(t<wind){
   const z=t/wind;
   angle=peak*smooth(z);
   lead=13*peak*z*(1-z);
  }else{
   const z=(t-wind)/drop;
   // Match wrist velocity at the first contact, including the first
   // rendered frame after a stop. The shoulder starts down first.
   angle=peak+(first-peak)*smooth(z)-drop*velocity*z*z*(1-z);
   lead=-(16*peak+4)*z*(1-z);
  }
 }else{
  const time=phaseName==='active'?m.active*phase:m.active+m.recovery*phase;
  if(time<duration){
   const z=time/duration;
   angle=first+(last-first)*smooth(z)+duration*velocity*z*(1-z)*(1-z);
   lead=-4*z*(1-z);
  }else{
   const z=(time-duration)/(m.recovery-tail);
   angle=last*(1-smooth(z));
   lead=8*z*(1-z);
  }
 }
 if(!p.commandMotion)lead=0;
 c.nearAxeRaise=side*(64*angle+lead);
 c.nearAxeElbow=side*(26*angle-1.6*lead);
 c.axeSwing=side*(42*angle+.6*lead);
 const fold=profile[side>0?4:5];
 if(fold&&m.reach>0&&m.reach<200){
  const load=phaseName==='startup'?smooth(phase):phaseName==='active'?1:1-smooth(phase);
  const k=side*load/carrierAmplitude;
  c.nearAxeRaise+=k*fold[0];
  c.nearAxeElbow+=k*(fold[1]-fold[0]);
  c.axeSwing+=k*(fold[2]-fold[1]);
 }
 p.axeContact={slot:p.moveSlot,name:m.name||p.moveSlot,phase:phaseName,
   active:phaseName==='active',progress:phase};
 return true;
}
// AT-9 retains its rigid cylinder and bolted pedestal. The optical carriage
// slides on the front rail. The two nested heat shields lift as one stack.
// Each triplet is cap travel, sensor travel and sensor inclination.
const probeCommands={
 light:[2,4,9],heavy:[6,11,0],low:[1,-14,-13],throw:[4,8,-9],special:[3,15,12],
 specialDown:[5,-7,-15],specialForward:[7,3,7],specialBack:[-2,-10,0],super:[9,17,0],utility:[8,-2,-6]
};
function probePose(id,p){
 if(!p.animationActive||!p.versusMove||!p.attackPhase||!Object.hasOwn(probeCommands,p.moveSlot)||
     p.hit||p.defeated||p.ko||p.channels?.collapse>0||p.flags?.part0Destroyed)return p;
 const t=clamp(finite(p.phaseProgress)?p.phaseProgress:0,0,1),k=t*t*(3-2*t);
 const load=p.commandMotion?.load??(p.attackPhase==='startup'?k:p.attackPhase==='active'?1:1-k);
 const [vent,travel,angle]=probeCommands[p.moveSlot];
 const {arm=load,tool=load,tip=load}=p.commandMotion||{};
 const sweep=p.moveSlot==='specialDown'||p.moveSlot==='low'?Math.sin(load*Math.PI):0;
 const joints={top_cap:{y:vent*load},red_vents:{y:.63*vent*arm},
   red_optic:{y:travel*tool+7*sweep,rotation:(p.face===-1?-1:1)*angle*tip}};
 // A mobile terminal has no leg or wheel joints. Clear the deck on
 // one arc, moving the pedestal and its cylinder as a single assembly.
 if(p.commandMotion?.advance){
  const clearance=p.moveSlot==='specialBack'?14:7;
  joints.body={y:clearance*Math.sin(Math.PI*p.commandMotion.progress)**2};
 }
 const pulse=(p.channels?.terminalPulse||0)*(1-load)-2.2*Math.sin(load*Math.PI);
 return {...p,support:{id,joints},channels:{...p.channels,terminalPulse:pulse}};
}
// Shoulder and forearm inclinations from the vertical, first near the
// camera, then far, with the squat of the lower Tripod. The disguised
// pair leads with the far arm through its coat. The bare pair leads
// with the near palm. Neither pose displaces the feet or the coupler.
const duoCommands={
 coat:{
  light:[24,62,70,100,6],heavy:[-23,7,50,115,13],low:[-20,-4,40,47,24],
  throw:[67,108,93,76,11],special:[78,99,66,107,9],specialDown:[-14,57,9,83,19],
  specialForward:[-27,-36,77,93,12],specialBack:[-15,45,-8,39,14],
  super:[66,88,102,93,17],utility:[-6,32,14,-29,7]
 },
 pair:{
  light:[75,94,-44,-16,5],heavy:[99,83,-64,-38,17],low:[44,51,-35,7,25],
  throw:[94,68,64,115,12],special:[78,103,34,132,7],specialDown:[17,114,-12,69,21],
  specialForward:[92,77,-58,-75,14],specialBack:[29,61,-53,18,11],
  super:[73,102,85,66,20],utility:[5,16,-7,-13,10]
 }
};
// The left and right cameras show different physical arm sockets. Seat
// the suspension before the two fingers close. A Mk.III viewed from the
// left has the shortest hand and its mount lies furthest behind the wheel.
const gripTravel={light:46,heavy:36,low:52};
// At reduced motion a Tripod can strike with its leading support instead
// of turning the third arm almost half a circle over the opposite lens.
const tripodContact={light:[58,46,6,9,34],heavy:[60,22,12,12,51],low:[63,36,4,14,22]};
// A display cue with only a slot has no contact volume. Keep its two
// supports and its original joint angles until a measured blow is given.
const closeMove=p=>p.versusMove?.kind==='melee'&&p.versusMove.reach>0;
function actuate(id,p,joints,channels){
 if(!p.animationActive||!p.versusMove||!p.attackPhase||p.hit||p.pass28KhamsinGrip)return null;
 const slot=p.moveSlot,phase=clamp(finite(p.phaseProgress)?p.phaseProgress:0,0,1);
 const curve=phase*phase*(3-2*phase);
 // A mark, lock or discharge can last a single active tick. Reach the
 // contact pose at the end of startup, then ease back from that same pose.
 const amount=p.attackPhase==='startup'?curve:p.attackPhase==='active'?1:1-curve;
 const {load=amount,arm=amount,tool=amount,tip=amount}=p.commandMotion||{};
 if(/^pass19__dwarf_gekko_(?:trenchcoat|humanoid)/.test(id)&&Object.hasOwn(duoCommands.pair,slot)){
  const coat=id.includes('trenchcoat'),angles=duoCommands[coat?'coat':'pair'][slot];
  const rest=coat?[1.45,-6.03,1.19,-21.01]:[21.11,23.98,-32.09,-29.43];
  const side=id.endsWith('_right')?1:-1;
  for(const [limb,i] of [['near',0],['far',2]]){
   const raise=angles[i]-rest[i],swing=angles[i+1]-rest[i+1];
   // The joined forearm can travel over 120 degrees in six ticks.
   // Spend those short strokes closer to cruise speed, with a brief
   // lead from the shoulder. Keep contact and return angles intact.
   const rapid=p.commandMotion&&p.attackPhase==='startup'&&p.versusMove.startup<=8;
   const stroke=rapid&&Math.abs(swing)>=90?tool*.28+phase*.72:tool;
   const shoulder=raise*(i?arm:load),elbow=swing*stroke;
   joints[limb+'_upper_arm']={rotation:side*shoulder};
   joints[limb+'_forearm']={rotation:side*(elbow-shoulder)};
   joints[limb+'_hand']={rotation:side*(angles[i+1]*.6*tip-elbow)};
   channels[limb+'ArmSwing']=channels[limb+'ArmBend']=0;
  }
  if(coat&&(slot==='special'||slot==='throw'||slot==='super')&&amount>.58&&!p.flags?.part2Destroyed)
   p.flags={...p.flags,coatOpened:true};
  return load*angles[4];
 }
 if(id==='dwarf_gekko_mgs4_ps3_2008'&&Object.hasOwn(tripodCommands,slot)){
  const drive=closeMove(p)&&Object.hasOwn(tripodContact,slot)&&tripodContact[slot];
  const [upper,bend,palm,travel]=drive||tripodCommands[slot];
  const left=p.face===-1;
  // The unreflected third arm starts above and to the right of the lens.
  // Both hands stay down while the third arm crosses the crown.
  if(drive&&!p.commandMotion){
   const tilt=(left?-1:1)*amount;
   joints.arm2_upper={rotation:tilt*7};
   joints.arm2_forearm={rotation:-tilt*5};
   joints.arm2_hand={rotation:-tilt*9};
  }else if(drive){
   // The short left stroke has to clear the lens in six ticks. Ramp
   // almost linearly and let the palm finish below the elbow.
   const fast=slot==='light'&&p.attackPhase==='startup';
   const reach=fast?phase*.85+amount*.15:amount;
   const follow=p.attackPhase==='startup'?0:p.attackPhase==='active'?curve:amount;
   const side=left?1:-1;
   joints.arm2_upper={rotation:side*((upper+(left?68:0))*reach+(slot==='heavy'?7:2)*follow)};
   joints.arm2_forearm={rotation:side*bend*reach};
   joints.arm2_hand={rotation:side*(palm*reach+5*follow)};
  }else{
   joints.arm2_upper={rotation:arm*(left?upper+47:-upper)};
   joints.arm2_forearm={rotation:tool*(left?bend:-bend)};
   joints.arm2_hand={rotation:tip*(left?palm:-palm)};
  }
  channels.arm2Swing=channels.arm2Bend=0;
  return load*travel;
 }
 if(/^mk[23]_/.test(id)&&Object.hasOwn(scoutCommands,slot)){
  const [aim,travel]=scoutCommands[slot],direction=id.endsWith('_right')?-1:1;
  const tilt=aim*direction*arm;
  // Counter the pan at the optical head while the mast leans over the
  // operating arm. The original cable and gripper keep their own channels.
  joints.camera_stalk={rotation:tilt};
  joints.camera={rotation:-aim*direction*tool*.62};
  channels.cameraSweep=0;
  if(closeMove(p)&&Object.hasOwn(gripTravel,slot)){
   if(!p.commandMotion)p.gripHold=amount;
   const left=direction>0,third=id.startsWith('mk3_');
   // The near leg overlaps the right gripper on compression. Rotate at
   // both the wrist and the shoulder to clear it without moving a foot.
   const [shoulder,wrist]=left?(third?[4,9]:[17,-25]):third?
    (slot==='light'?[-8,-1]:slot==='heavy'?[1,-3]:[3,-5]):
    (slot==='light'?[-14,6]:slot==='heavy'?[-14,12]:[-14,6]);
   joints.manipulator_mount_native={rotation:-direction*shoulder*arm};
   joints.manipulator_wrist_native={rotation:-direction*wrist*tool};
   const pressure=left?(third?14:0):slot==='light'?(third?5:6):0;
   return (gripTravel[slot]+pressure)*amount;
  }
  return load*travel;
 }
 if(id.startsWith('khamsin_')&&Object.hasOwn(carrierCommands,slot)){
  const [raise,lower,travel]=carrierCommands[slot];
  const m=p.versusMove;
  if(driveAxe(id,p,m,channels,phase))return load*travel;
  let swing=p.attackPhase==='startup'?amount*raise:p.attackPhase==='active'?
    raise+(lower-raise)*curve:amount*lower;
  if(p.commandMotion&&p.attackPhase!=='startup'&&m.kind!=='projectile'){
   // A heavy shaft needs part of the recovery to finish its arc. The
   // first active tick and the release of a locked weapon stay unchanged.
   const elapsed=p.attackPhase==='active'?m.active*phase:m.active+phase*m.recovery;
   const end=m.active+m.recovery;
   const arc=Math.min(end-1,Math.max(m.active,Math.ceil(Math.abs(raise-lower)*16)));
   const ease=u=>u*u*(3-2*u);
   swing=(raise+(lower-raise)*ease(Math.min(1,elapsed/arc)))*
    (1-ease(Math.max(0,(elapsed-arc)/(end-arc))));
  }
  // The far hand is solved against the moving shaft by the grip solver.
  channels.nearAxeRaise=64*swing;
  channels.nearAxeElbow=26*swing;
  channels.axeSwing=42*swing*(id.endsWith('left')?-1:1);
  return (p.versusMove.kind==='projectile'?amount:load)*travel;
 }
 return null;
}
// The forward shove hits with the leading shoe, not the axe. The two
// drawings put that shoe on different chains. Lift before extending,
// then plant it before bringing up the trailing support.
const carrierOrigin=new WeakMap();
function carrierPress(id,p,t){
 if(p.moveSlot!=='specialForward'||!closeMove(p)||p.jump||p.motionEvent)return;
 const m=p.versusMove,right=id.endsWith('_right'),side=right?1:-1;
 if(!(m.travel>0&&m.active>0&&m.recovery>1))return;
 const start=p.attackPhase==='startup',active=p.attackPhase==='active';
 const motion=p.commandMotion;
 const unit=p.machineMotion?.nativeWorldScale||
   root.CQC_PASS18_MACHINES?.motionContext?.({f:{uid:m.id?.split('::')[0]},face:side,x:0,vx:0})?.nativeWorldScale;
 const count=start?0:active?Math.min(m.active,1+t*m.active):m.active;
 let distance=unit>0?m.travel*count/unit:0;
 const a=p.versusAttack,x=p.machineMotion?.travelX;
 if(a&&typeof a==='object'&&finite(x)){
  if(start)carrierOrigin.set(a,x);
  const x0=carrierOrigin.get(a);
  if(finite(x0))distance=clamp(side*(x-x0),0,distance);
 }
 const ease=u=>u*u*(3-2*u);
 const landing=clamp(Math.round(.53*m.recovery),1,m.recovery-1)/m.recovery;
 const u=start?t:active?1:Math.max(0,1-t/landing);
 const extend=ease(u),rise=motion?ease(Math.min(1,u*1.52)):extend;
 const back=start||active||t<=landing?0:ease((t-landing)/(1-landing));
 const finish=motion&&!start?(active?ease(t):1):0;
 const press={shift:side*((right?106:63)+finish*6)*extend,
  lift:rise*((right?58:54)-finish*8)+(motion?4*extend*(1-extend)*16:0)};
 const brace={shift:-side*distance*(1-back),lift:4*back*(1-back)*Math.min(distance*.38,motion?14:4)};
 return right?[brace,press]:[press,brace];
}
const supportCache=new WeakMap();
function supports(id,pose){
 if(id==='virgil_at9_survive2018')return probePose(id,pose);
 const m=definitions?.get(id);
 if(!m)return pose;
 const sphere=id==='dwarf_gekko_mgs4_ps3_2008',small=/^mk[23]_/.test(id),
  carrier=id.startsWith('khamsin_'),coat=id.includes('trenchcoat'),human=id.includes('dwarf_gekko_humanoid');
 if(!sphere&&!small&&!carrier&&!coat&&!human)return pose;
 const c={...pose.channels},reduced=pose.reducedMotion===true;
 const dead=pose.defeated||pose.ko||c.collapse>0||/^(dead|ko|collapse)$/.test(pose.action);
 if(dead||pose.flags?.part0Destroyed||pose.flags?.part1Destroyed)return pose;
 const walking=/^(walk|dash|run)$/.test(pose.action),still=finite(pose.cueLevel);
 const motion=pose.commandMotion,travel=pose.machineMotion?.travelX,moving=walking&&!reduced&&!motion;
 const advance=root.CQC_MACHINES_SIGNAUX?.transfer(motion,small?44:sphere?50:30,small?8:sphere?10:15,
  !sphere||motion?.advance>0);
 const gait=root.CQC_PASS34_LIGHT_ARTICULATION?.gait;
 if(!gait)return pose;
 const key=sphere?'sphere':human||coat?'lower_unit':'hull';
 const joints={},support={id,joints},animated={...pose,channels:c,support};
 // The left hand must reach the same floor as the right one in both skins.
 if(sphere){joints.arm0_upper={rotation:62};c.arm0Swing=c.arm1Swing=c.arm0Bend=c.arm1Bend=c.bodyRoll=0;}
 const stroke=actuate(id,animated,joints,c);
 if(stroke===null&&!walking&&!still&&!pose.shieldPose&&!/^(idle|stand|guard)$/.test(pose.action))return animated;
 // Lower the right-hand housing to engage the two brackets. Counter
 // at the hip, keeping both segment lengths and the P21 sockets intact.
 const seat=small&&id.endsWith('_right')?7:0;
 if(seat)for(const side of ['near','far'])joints[side+'_upper']={y:seat};
 if((human||coat)&&walking){
  if(reduced){c.nearArmSwing=c.farArmSwing=0;}
 }
 const t=finite(pose.frame)?pose.frame:0,phase=clamp(finite(pose.phaseProgress)?pose.phaseProgress:0,0,1);
 const stride=small?5:sphere?6:carrier?12:8,lift=small?5:carrier?13:8;
 const distance=finite(travel)?travel:t*.42;
 const breath=reduced?0:(1-Math.cos(t*.045))*.5;
 // Lower the sphere at speed to avoid a straight-arm snap at the
 // end of the step, including the native retro view.
 const seating=advance?(small?8:sphere?15:0)*motion.load:0;
 // During a crouch the hands or wheels still carry the whole machine.
 // Feed the guarded depth to the same fixed-endpoint solver.
 const bracing=pose.shieldPose&&!reduced&&!moving&&!motion;
 const depth=(stroke??0)+seating+(bracing?pose.shieldPose.reach*(small?2.3:sphere?5:3.7):
  reduced||motion?0:still?pose.cueLevel*3:moving?(sphere?10:3):breath*(small?1.2:2));

 c.idleBreath=0;
 // In the absence of gameplay travel, the presentation beats lift one
 // support without translating its neighbour.
 let legs=supportCache.get(m);
 if(!legs){
  const neutral=root.CQC_MACHINE_PARTS.pose(m,{support});
  legs=['near','far'].map((side,i)=>{
   const a=sphere?'arm'+i+'_upper':side+'_upper',b=sphere?'arm'+i+'_forearm':side+'_lower';
   const foot=sphere?'arm'+i+'_hand':side+'_foot';
   const start=neutral.get(a).matrix,middle=neutral.get(b).matrix;
   let end;
   if(coat){
    const p=m.parts.find(p=>p.id===b);
    // The trench coat drawing carries each palm on its lower link.
    const toe=id.endsWith('_right')?(i?[1130,1240]:[512,1242]):(i?[1004,1343]:[450,1335]);
    const q=transform(middle,[(toe[0]-p.rect[0]-p.pivot[0])*p.imageScale,(toe[1]-p.rect[1]-p.pivot[1])*p.imageScale]);
    end=[0,0,0,0,...q];
   }else end=neutral.get(foot).matrix;
   const u=middle[4]-start[4],v=middle[5]-start[5],x=end[4]-middle[4],y=end[5]-middle[5];
   return {a,b,foot,side,dx:u+x,dy:v+y,l1:Math.hypot(u,v),l2:Math.hypot(x,y),a1:Math.atan2(v,u),a2:Math.atan2(y,x),
    sign:Math.sign(v*x-u*y)||(id.endsWith('_right')?-1:1)};
  });
  supportCache.set(m,legs);
 }
 const press=carrier&&stroke!==null?carrierPress(id,pose,phase):null;
 const slot=pose.moveSlot,close=stroke!==null&&!advance&&closeMove(pose);
 let palm;
 if(close&&(coat||human)&&Object.hasOwn(lowerPalm,slot)){
  const [reach,rise]=lowerPalm[slot];
  const hold=motion?0:stroke/duoCommands[coat?'coat':'pair'][slot][4];
  palm={index:0,shift:(id.endsWith('_right')?1:-1)*reach*(motion?.tip??hold),lift:rise*(motion?.arm??hold)};
 }else if(close&&sphere&&!motion&&Object.hasOwn(tripodContact,slot)){
  const hold=stroke/tripodContact[slot][3],side=pose.face===-1?-1:1;
  palm={index:side<0?0:1,shift:side*hold*(slot==='light'?4:9),lift:tripodContact[slot][4]*hold};
 }
 joints[key]={y:-depth-seat};
 for(const [i,leg] of legs.entries()){
  const {side,a,b,foot,l1,l2,a1,a2,sign}=leg;
  const step=press?press[i]:palm?.index===i?palm:advance?advance[i]:moving?(still?{shift:0,lift:i===pose.stepSide?lift*Math.sin(phase*Math.PI):0}:gait(distance,.5*i,stride,lift)):{lift:0,shift:0};
  // Only walking contacts with a real world position are audible.
  if(moving&&!still&&finite(travel)&&step.stance)animated.machineStance=(animated.machineStance||0)|(1<<i);
  if(!sphere){c[side+'Swing']=0;c[side+'Knee']=0;c[side+'Foot']=0;c[side+'Lift']=0;}
  const x=leg.dx+step.shift,y=leg.dy-depth-step.lift;
  const d=clamp(Math.hypot(x,y),Math.abs(l1-l2)+1e-8,l1+l2);
  const theta=Math.atan2(y,x)+sign*Math.acos(clamp((d*d+l1*l1-l2*l2)/(2*d*l1),-1,1));
  const phi=Math.atan2(y-l1*Math.sin(theta),x-l1*Math.cos(theta));
  const u=(a1-theta)/DEG,v=(a2-phi)/DEG;
  joints[a]={...joints[a],rotation:(joints[a]?.rotation||0)+u};
  joints[b]={...joints[b],rotation:v-u};
  if(!coat)joints[foot]={rotation:-v};
 }
 return animated;
}

function presentationPose(id,pose){if(!pose||typeof pose!=='object')return pose;
const command=pose.versusMove&&root.CQC_MACHINES_SIGNAUX?.command(pose);
if(command)pose={...pose,commandMotion:command};
pose=supports(id,pose);
if(id==='hind_d_mgs1_ps1_1998'){const flags={...(pose.flags||{})},channels={...(pose.channels||{})};for(let i=0;i<4;i++)delete flags['hindMainRotorFrame'+i];let frame=finite(pose.frame)?pose.frame:finite(pose.time)?pose.time*60:finite(channels.rotorSpin)?channels.rotorSpin/18:0;const stopped=pose.reducedMotion===true||flags.part0Destroyed===true;flags['hindMainRotorFrame'+(stopped?0:Math.floor(Math.max(0,frame)/3)%4)]=true;return{...pose,flags,channels};}if(!/^khamsin_mgr2013_/.test(id))return pose;let m=definitions?.get(id),api=root.CQC_MACHINE_PARTS;if(!m||!api?.pose)return pose;const prior=pose.pass28KhamsinGrip;if(prior?.machineID===id&&prior.appliedAngles&&Object.entries(prior.appliedAngles).every(([key,value])=>(pose.channels||{})[key]===value))return pose;let c={...(pose.channels||{})},flags={...(pose.flags||{}),khamsinBearings:true};for(const key of ['nearAxeRaise','nearAxeElbow','axeSwing'])if(finite(c[key]))c[key]*=carrierAmplitude;if(id.endsWith('left')&&!pose.axeContact)for(const key of ['nearAxeRaise','nearAxeElbow','axeSwing'])if(finite(c[key]))c[key]=-Math.abs(c[key]);let adjusted={...pose,channels:c,flags},ps=api.pose(m,adjusted),ua=m.parts.find(p=>p.id==='far_upper_arm'),fa=m.parts.find(p=>p.id==='far_forearm'),gr=m.parts.find(p=>p.id==='far_red_grip'),shaft=ps.get('axe_haft').matrix,parent=ps.get(ua.parent).matrix;
const s=[ua.offset[0],-ua.offset[1]],v1=[fa.offset[0],-fa.offset[1]],v2=[gr.offset[0],-gr.offset[1]],a=Math.hypot(...v1),b=Math.hypot(...v2),gripY=id.endsWith('left')?-6:6;let gripX=-165;const distanceAt=x=>{let local=inverse(parent,transform(shaft,[x,gripY]));return Math.hypot(local[0]-s[0],local[1]-s[1]);};
 // The far hand slides along a 120-unit reach of the original haft.
 // A folded stroke can put both ends out of reach while the middle
 // remains valid. Project the shoulder onto the shaft and solve for
 // both limits, keeping a little flexion in the elbow at each end.
 if(pose.axeContact){
  const inner=distanceAt(-45)**2,outer=distanceAt(-165)**2;
  const centre=105+(inner-outer)/240;
  const nearest=distanceAt(-clamp(centre,45,165));
  const reserve=Math.min(16,6+Math.abs(c.nearAxeRaise)*.38,.55*Math.max(0,a+b-nearest));
  const span=Math.sqrt(Math.max(0,(a+b-.0001-reserve)**2-inner+(45-centre)**2));
  // Let the forward hand slide in before full extension. Waiting
  // for the reach clamp snaps the elbow at the top of the stroke.
  const degrees=(id.endsWith('left')?-1:1)*(c.nearAxeRaise+c.nearAxeElbow+c.axeSwing);
  const reach=165-.015*Math.max(0,degrees-4)**2;
  gripX=-clamp(clamp(reach,centre-span,centre+span),45,165);
 }else{
  // Leave some flexion in the far elbow on a rising strike. At full
  // extension a small change of reach turns the upper arm in one tick.
  const reserve=pose.commandMotion&&pose.versusMove.kind!=='projectile'?
   Math.min(16,.8*Math.abs(c.nearAxeRaise)):0;
  const reach=a+b-.0001-reserve;
  if(distanceAt(gripX)>reach&&distanceAt(-45)<reach){
   let lo=-165,hi=-45;
   for(let i=0;i<30;i++){
    const mid=(lo+hi)/2;
    if(distanceAt(mid)>reach)lo=mid;else hi=mid;
   }
   gripX=hi;
  }
 }
 const wrist=transform(shaft,[gripX,gripY]),target=inverse(parent,wrist);let dx=target[0]-s[0],dy=target[1]-s[1],dist=Math.hypot(dx,dy),d=clamp(dist,Math.abs(a-b)+.0001,a+b-.0001),base=Math.atan2(dy,dx),phi=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));let old=-(c.farAxeRaise||0)*DEG+Math.atan2(v1[1],v1[0]);let candidates=[base-phi,base+phi];const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
 // The native rear arm must not turn through its shaft when the
 // procedural shoulder passes between the two valid elbow solutions.
 let angle=pose.commandMotion||pose.axeContact?candidates[id.endsWith('left')?0:1]:candidates.sort((x,y)=>Math.abs(wrap(x-old))-Math.abs(wrap(y-old)))[0],t=[s[0]+dx*(d/(dist||1)),s[1]+dy*(d/(dist||1))],el=[s[0]+a*Math.cos(angle),s[1]+a*Math.sin(angle)],bAngle=Math.atan2(t[1]-el[1],t[0]-el[0]);c.farAxeRaise=-(angle-Math.atan2(v1[1],v1[0]))/DEG;c.farAxeElbow=-(bAngle-Math.atan2(v2[1],v2[0]))/DEG-c.farAxeRaise;return{...adjusted,channels:c,pass28KhamsinGrip:{...(pose.axeContact?{contact:pose.axeContact}:{}),target:wrist,reachable:Math.abs(dist-d)<.001,requestedDistance:dist,clampedDistance:d,upperLength:a,lowerLength:b,sourceGeometryOnly:true,shaftGripNativeGameXY:[gripX,gripY],sourceGripSlideRange:[-165,-45],motionAmplitudeFactor:carrierAmplitude,machineID:id,appliedAngles:Object.fromEntries(['nearAxeRaise','nearAxeElbow','axeSwing','farAxeRaise','farAxeElbow'].map(key=>[key,c[key]]))}};}
root.CQC_PASS28_VEHICLE_RIG_FIXES=Object.freeze({apply,presentationPose,targetParts,audit:Object.freeze({schema:'cqc.pass28-vehicle-rig-audit/1',ids:GROUP,limits,targetParts,absolute1to1Certified:false})});
})(globalThis);
