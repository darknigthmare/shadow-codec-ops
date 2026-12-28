/* Native 2D attachment sockets. Source-local; spatial adapter scales once. */
(function(root){'use strict';
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function projectile(p,m,options={}){
  if(!p?.f||!m)return null;
  // Box Tank salvos select the exact current native frame, including recovery.
  // The local tube transform is shared with the source-part renderer; world scale
  // remains the spatial adapter's responsibility exactly once.
  const pwBoxes=root.CQC_PASS35_PW_BOX_ARTICULATION;
  if(pwBoxes?.ownsProjectile?.(p,m)){
   if(p.life<=0||p.hit>0||!p.attack||p.attack.def!==m)return null;
   const sprites=root.CQC_COMBAT_SPRITES,costume=p.f.costume;
   const current=options.pose||root.CQC_PASS19_VERSUS_SPATIAL?.poseFor(p,Number.isFinite(options.frame)?options.frame:0);
   if(!current)return null;
   const pose={...current,boxFireAge:pwBoxes.fireAge(p)};
   let point;
   if(costume&&costume!=='original'){
    const entry=sprites?.getPlayableEntry?.(p.f.uid,p.f);
    point=pwBoxes.archiveMount(entry,p.face,{...pose,versusMove:m,versusAttack:p.attack},costume)?.point;
   }else{
    const entry=sprites?.getEntry(p.f.uid,p.f);
    if(!entry)return null;
    const actions=p.face===entry.facing?entry.actions:entry.oppositeActions;
    if(!actions)return null;
    const frame=sprites.selectFrame({...entry,actions},pose)?.frame;
    if(!frame||!pwBoxes.owns(entry,frame))return null;
    const factor=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||frame.rect[3]);
    point=pwBoxes.weaponPoint(p.f.uid,frame,pose,factor);
   }
   if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
   const forward=point.x*p.face,height=-point.y;
   if(forward<0||height<=0||forward>1000||height>1000)return null;
   return{forward,height,sourceFile:point.sourceFile,sourceSHA256:point.sourceSHA256,sourceRect:point.sourceRect,sourcePointNativeXY:point.nativeXY,sourceTranslation:point.sourceTranslation,recoil:point.recoil,angle:point.angle,emissionQualification:point.emissionQualification,reviewKind:point.reviewKind,worldScaleApplied:false};
  }
  const bodyAim=root.CQC_PASS19_NATIVE_AIM?.nativeOrigin(p,m,options);if(bodyAim)return bodyAim;
  const entry=root.CQC_COMBAT_SPRITES?.getEntry(p.f.uid,p.f);
  const evidence=entry?.nativeAttachments||root.CQC_PASS20_ATTACHMENTS?.entries?.[p.f.uid]||root.CQC_PASS19_CREATURE_ATTACHMENTS?.entries?.[p.f.uid]||root.CQC_PASS19_BOX_ATTACHMENTS?.entries?.[p.f.uid];
  if(!entry){const slot=m.tag==='rocket'?'missile':m.tag==='ballistic'?'ballistic':null;if(!slot||p.f.costume&&p.f.costume!=='original'&&!root.CQC_PASS19_MACHINE_PIXEL_STYLE?.selected(p.f))return null;const pose=root.CQC_PASS19_VERSUS_SPATIAL?.poseFor(p,Number.isFinite(options.frame)?options.frame:0)||{};const point=root.CQC_PASS18_MACHINES?.playableSourcePoint?.(p.f.uid,slot,0,0,p.face,1,pose);if(!point||!point.visible||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;return{forward:point.x*p.face,height:-point.y,sourceSHA256:point.sourceSHA256,reviewKind:'guarded-native-rig-source-point',worldScaleApplied:false,facingQualification:point.facingQualification};}
  if(!evidence)return null;
  const side=p.face===-1?'left':'right',actions=p.face===entry.facing?entry.actions:entry.oppositeActions;
  if(!actions)return null;
  const directional={...entry,actions};
  const selected=root.CQC_COMBAT_SPRITES.selectFrame(directional,{moveSlot:m.slot,moveKind:m.kind,moveTag:m.tag,attack:true,animationActive:true,attackPhase:'active',phaseProgress:0,actionTime:0,time:0});
  const frame=selected?.frame;if(!frame)return null;
  const anchor=Object.values(evidence.sides?.[side]||{}).find(a=>a.file===frame.file&&a.sourceSHA256===frame.sha256&&equal(a.rect,frame.rect)&&equal(a.pivot,frame.pivot));
  if(!anchor)return null;
  const fraction=anchor.frameFraction;if(!Array.isArray(fraction)||fraction.length!==2||fraction.some(v=>!Number.isFinite(v)||v<0||v>1))return null;
  const factor=entry.displayHeight/(entry.sourceFrameHeights?.[frame.file]||entry.baseFrameHeight||frame.rect[3]);
  const forward=(fraction[0]-frame.pivot[0])*frame.rect[2]*factor*p.face;
  const height=(frame.pivot[1]-fraction[1])*frame.rect[3]*factor;
  if(forward<0||height<=0||forward>1000||height>1000)return null;
  return{forward,height,sourceFile:frame.file,sourceSHA256:frame.sha256,sourceRect:[...frame.rect],reviewKind:'reviewed-native-2d-attachment',worldScaleApplied:false};
 }
 root.CQC_PASS19_NATIVE_ORIGINS={version:'pass19-native-2d-origins/2',projectile};
})(globalThis);
