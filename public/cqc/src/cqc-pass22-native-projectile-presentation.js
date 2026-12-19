/* Preserve the approved active body pose when a RAF batch skips its one simulation tick.
 * Four reviewed native costumes and separately validated Élan signatures use their own gates.
 * The real attack object
 * and actor identity keep both slots separate; hit/KO/getup suppress any deferred pose.
 * CQC simulation, birth coordinates, source PNGs and action/phase maps stay intact.
 */
(function(root){
 'use strict';
 const specs={"core__meryl_mgs1":{"id":"cyborg","family":"cyborg","revision":"native-cyborg-mgr-v1","displayHeight":215,"metadata":{"path":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/metadata-mgr-whole-body-v4.json","bytes":2802359,"sha256":"400bf39103d81b2ee7c9640509144c457623bafae35e341582633a816f845f11"},"assets":{"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-original-mgr-v1.png":{"file":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-original-mgr-v1.png","bytes":2575399,"sha256":"3d4d191df2e703ed3f4c0e390748d263c6e77f32ce79d7ea49c1b7b1167649e5","width":1024,"height":1536},"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/left-main-mgr-v2.png":{"file":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/left-main-mgr-v2.png","bytes":2603822,"sha256":"1fc1b5026ce61b88b5a9097bb80fff1849e6fdb9db3e580bc5c336cc03296ba6","width":1024,"height":1536},"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-supplement-mgr-v2.png":{"file":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-supplement-mgr-v2.png","bytes":1241348,"sha256":"85bb2d01d5a5dc97feffa916171f46900f1b54a4c30f0ff73ce5c04648e0c0b3","width":1254,"height":1254},"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/left-four-complete-mgr-v3.png":{"file":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/left-four-complete-mgr-v3.png","bytes":1459689,"sha256":"42ce225554cfa39126db8a402e3d6de444d231d87d29d0894c2103fb96dd6025","width":1254,"height":1254},"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-four-grips-grenade-mgr-v3.png":{"file":"assets/combat-costumes-pass22/core__meryl_mgs1/cyborg/right-four-grips-grenade-mgr-v3.png","bytes":1246887,"sha256":"7e9346c551a0ceaa1d651b1206a11878432220535f584dc4afc82e962eda17be","width":1254,"height":1254}},"actionMap":{"light":"punch","heavy":"punch","low":"low","throw":"throw","special":"shoot","specialDown":"deploy","specialForward":"throw","specialBack":"crouch","super":"shoot","utility":"reload"},"phaseMap":{"punch":{"startup":[0],"active":[1,2],"recovery":[3]},"low":{"startup":[0],"active":[1],"recovery":[0]},"throw":{"startup":[0],"active":[1,2],"recovery":[3]},"deploy":{"startup":[0,1],"active":[2],"recovery":[3]},"shoot":{"startup":[0],"active":[0],"recovery":[1]},"reload":{"startup":[0],"active":[1],"recovery":[1]},"crouch":{"startup":[0],"active":[0,1],"recovery":[1]},"attack":{"startup":[0],"active":[1,2],"recovery":[3]}},"concept":{"schema":"cqc.costume-design/1","sourceUID":"core__meryl_mgs1","family":"cyborg","originalDesign":true,"canonicalAppearanceAttested":false,"artDirection":"metal-gear-rising-revengeance","cyberneticBody":true,"anatomy":"full-body-cybernetic-reconstruction","identityCodes":["Short wavy tousled copper-red MGS1 bob, uncovered original adult face and stern brow; no bandana, eyepatch, silver hair, MGR jaw/visor or older MGS4 head","MGS1 dark charcoal scoop-neck/tanktop silhouette translated into compact mechanical breastplate/rib segments, no organic human under a fabric bodysuit","Olive/khaki compact high-waist and thigh armor, tactical right-thigh holster/pouches and sturdy articulated boot/heel proportions recalling MGS1 gear"],"designRevision":"meryl-mgs1-mgr-whole-body-v3","designedPhysicalHeightMetres":1.75}},"core__raikov_mgs3":{"id":"tuxedo","family":"tuxedo","revision":"native-tuxedo-v1","displayHeight":215,"metadata":{"path":"assets/combat-costumes-pass21/core__raikov_mgs3/tuxedo/metadata-v1.json","bytes":2092242,"sha256":"5be005bb6e44742874059077dffc1ce819f0c02d8c9344bea9e3d64f9ed9b318"},"assets":{"assets/combat-costumes-pass21/core__raikov_mgs3/tuxedo/right-v1.png":{"file":"assets/combat-costumes-pass21/core__raikov_mgs3/tuxedo/right-v1.png","bytes":1345097,"sha256":"786a704729437874080eb94aa6a05bf6c513e666ce19a1ccb180607f2741e041","width":1254,"height":1254},"assets/combat-costumes-pass21/core__raikov_mgs3/tuxedo/left-v1.png":{"file":"assets/combat-costumes-pass21/core__raikov_mgs3/tuxedo/left-v1.png","bytes":1207775,"sha256":"31ba06f22df5f78ca3e5a79b2e9611caa409aff7681ae4d274ff25e7538cbf40","width":1254,"height":1254}},"actionMap":{"light":"punch","heavy":"punch","low":"low","throw":"throw","special":"punch","specialDown":"recover","specialForward":"throw","specialBack":"guard","super":"heavy","utility":"recover"},"phaseMap":{"idle":{"startup":[0],"active":[0],"recovery":[0]},"guard":{"startup":[0],"active":[0],"recovery":[0]},"walk":{"startup":[0],"active":[1],"recovery":[1]},"crouch":{"startup":[0],"active":[0],"recovery":[0]},"attack":{"startup":[0],"active":[1],"recovery":[2]},"hit":{"startup":[0],"active":[0],"recovery":[0]},"ko":{"startup":[0],"active":[0],"recovery":[0]},"punch":{"startup":[0],"active":[1],"recovery":[2]},"low":{"startup":[0],"active":[1],"recovery":[2]},"throw":{"startup":[0],"active":[1],"recovery":[2]},"deploy":{"startup":[0],"active":[1],"recovery":[2]},"shoot":{"startup":[0],"active":[1],"recovery":[2]},"reload":{"startup":[0],"active":[1],"recovery":[2]},"optic":{"startup":[0],"active":[0],"recovery":[0]},"recover":{"startup":[0],"active":[0],"recovery":[0]},"blade":{"startup":[0],"active":[1],"recovery":[2]},"roll":{"startup":[0],"active":[1],"recovery":[2]},"heavy":{"startup":[0],"active":[1],"recovery":[2]},"charge":{"startup":[0],"active":[1],"recovery":[2]},"parry":{"startup":[0],"active":[0],"recovery":[0]},"jump":{"startup":[0],"active":[0],"recovery":[0]}},"concept":{"schema":"cqc.costume-design/1","sourceUID":"core__raikov_mgs3","family":"tuxedo","originalDesign":true,"canonicalAppearanceAttested":false}},"core__teliko":{"id":"tuxedo","family":"tuxedo","revision":"native-tuxedo-v1","displayHeight":230,"metadata":{"path":"assets/combat-costumes-pass21/core__teliko/tuxedo/metadata-v1.json","bytes":1809681,"sha256":"8d4abe295868bece380a8e7ce64d8b5eea273c7eb2ea4bc48387e91dad56bec5"},"assets":{"assets/combat-costumes-pass21/core__teliko/tuxedo/right-v1.png":{"file":"assets/combat-costumes-pass21/core__teliko/tuxedo/right-v1.png","bytes":1260997,"sha256":"e6b2c5fd38d3bb4f337a0927edcd70aa0666ba8e220978cda0d7a0392dc2e890","width":1254,"height":1254},"assets/combat-costumes-pass21/core__teliko/tuxedo/left-v1.png":{"file":"assets/combat-costumes-pass21/core__teliko/tuxedo/left-v1.png","bytes":1405966,"sha256":"55a6fe6549bad705573efe72d493733b8178c4934660d815910b651c2fa64792","width":1254,"height":1254}},"actionMap":{"light":"punch","heavy":"attack","low":"low","throw":"throw","special":"shoot","specialDown":"deploy","specialForward":"blade","specialBack":"walk","super":"deploy","utility":"recover"},"phaseMap":{"idle":{"startup":[0],"active":[0],"recovery":[0]},"guard":{"startup":[0],"active":[0],"recovery":[0]},"walk":{"startup":[0],"active":[1],"recovery":[1]},"crouch":{"startup":[0],"active":[0],"recovery":[0]},"attack":{"startup":[0],"active":[1],"recovery":[2]},"hit":{"startup":[0],"active":[0],"recovery":[0]},"ko":{"startup":[0],"active":[0],"recovery":[0]},"punch":{"startup":[0],"active":[1],"recovery":[2]},"low":{"startup":[0],"active":[1],"recovery":[2]},"throw":{"startup":[0],"active":[1],"recovery":[2]},"deploy":{"startup":[0],"active":[1],"recovery":[2]},"shoot":{"startup":[0],"active":[1],"recovery":[2]},"reload":{"startup":[0],"active":[1],"recovery":[2]},"optic":{"startup":[0],"active":[0],"recovery":[0]},"recover":{"startup":[0],"active":[0],"recovery":[0]},"blade":{"startup":[0],"active":[1],"recovery":[2]},"roll":{"startup":[0],"active":[1],"recovery":[2]},"parry":{"startup":[0],"active":[0],"recovery":[0]},"jump":{"startup":[0],"active":[0],"recovery":[0]}},"concept":{"schema":"cqc.costume-design/1","sourceUID":"core__teliko","family":"tuxedo","originalDesign":true,"canonicalAppearanceAttested":false}},"npc53__paz_phantom_tpp":{"id":"tuxedo","family":"tuxedo","revision":"native-tuxedo-v1","displayHeight":195,"metadata":{"path":"assets/combat-costumes-pass21/npc53__paz_phantom_tpp/tuxedo/metadata-v1.json","bytes":2210924,"sha256":"81a5e4c770ea465af327419aeb9847f3c9d7d6668e3d611c89e3e0a370b140b1"},"assets":{"assets/combat-costumes-pass21/npc53__paz_phantom_tpp/tuxedo/right-v1.png":{"file":"assets/combat-costumes-pass21/npc53__paz_phantom_tpp/tuxedo/right-v1.png","bytes":1211950,"sha256":"410a7b6b730f206f1359df708cec8a58db032e7433ca366228996d63f3ff85af","width":1254,"height":1254},"assets/combat-costumes-pass21/npc53__paz_phantom_tpp/tuxedo/left-v1.png":{"file":"assets/combat-costumes-pass21/npc53__paz_phantom_tpp/tuxedo/left-v1.png","bytes":1329623,"sha256":"8f8e4e24b02c578399b3168461744e431ff84f8b39aa43581e05a1417ef41a67","width":1254,"height":1254}},"actionMap":{"light":"punch","heavy":"heavy","low":"low","throw":"throw","special":"punch","specialDown":"deploy","specialForward":"punch","specialBack":"guard","super":"heavy","utility":"recover"},"phaseMap":{"idle":{"startup":[0],"active":[0],"recovery":[0]},"guard":{"startup":[0],"active":[0],"recovery":[0]},"walk":{"startup":[0],"active":[1],"recovery":[1]},"crouch":{"startup":[0],"active":[0],"recovery":[0]},"attack":{"startup":[0],"active":[1],"recovery":[2]},"hit":{"startup":[0],"active":[0],"recovery":[0]},"ko":{"startup":[0],"active":[0],"recovery":[0]},"punch":{"startup":[0],"active":[1],"recovery":[2]},"low":{"startup":[0],"active":[1],"recovery":[2]},"throw":{"startup":[0],"active":[1],"recovery":[2]},"deploy":{"startup":[0],"active":[1],"recovery":[2]},"shoot":{"startup":[0],"active":[1],"recovery":[2]},"reload":{"startup":[0],"active":[0],"recovery":[0]},"optic":{"startup":[0],"active":[0],"recovery":[0]},"recover":{"startup":[0],"active":[0],"recovery":[0]},"blade":{"startup":[0],"active":[1],"recovery":[2]},"roll":{"startup":[0],"active":[1],"recovery":[2]},"heavy":{"startup":[0],"active":[1],"recovery":[2]},"charge":{"startup":[0],"active":[1],"recovery":[2]},"parry":{"startup":[0],"active":[0],"recovery":[0]},"jump":{"startup":[0],"active":[0],"recovery":[0]}},"concept":{"schema":"cqc.costume-design/1","sourceUID":"npc53__paz_phantom_tpp","family":"tuxedo","originalDesign":true,"canonicalAppearanceAttested":false}}};
 const actors=new WeakMap();
 const canonical=v=>JSON.stringify(v,(_k,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
 const same=(a,b)=>canonical(a)===canonical(b);
 let activePaints=0,deferredPaints=0;
 function reviewedEntry(actor,fighter){
  const spec=specs[fighter?.uid],S=root.CQC_COMBAT_SPRITES;
  if(!spec||fighter.costume!==spec.id||actor?.f?.uid!==fighter.uid||actor.f.costume!==spec.id)return null;
  const library=root.CQC_NATIVE_WARDROBE?.state(fighter.uid,spec.id);
  if(library?.ready!==true||library.published!==true)return null;
  const entry=S?.getEntry(fighter.uid,fighter),original=S?.getEntry(fighter.uid,{costume:'original'});
  const descriptor=root.CQC_NATIVE_WARDROBE_INDEX?.entries?.find(d=>d.uid===fighter.uid&&d.id===spec.id);
  const ownedAssets=descriptor?.assets?.every(asset=>spec.assets[asset.file]&&Object.keys(spec.assets[asset.file]).every(key=>asset[key]===spec.assets[asset.file][key]));
  if(!entry||!original||!descriptor||descriptor.family!==spec.family||!Object.keys(spec.metadata).every(key=>descriptor.metadata?.[key]===spec.metadata[key])||descriptor.assets?.length!==Object.keys(spec.assets).length||ownedAssets!==true)return null;
  if(!same(entry.actionMap,spec.actionMap)||!same(entry.phaseMap,spec.phaseMap)||!same(entry.costumeConcept,spec.concept))return null;
  const concept=entry.costumeConcept;
  const frames=[entry.actions,entry.oppositeActions].flatMap(actions=>Object.values(actions||{}).flatMap(a=>a.frames||[]));
  const valid=entry.uid===fighter.uid&&entry.pass21Revision===spec.revision&&entry.displayHeight===spec.displayHeight
   &&concept?.schema==='cqc.costume-design/1'&&concept.family===spec.family&&concept.sourceUID===fighter.uid
   &&same(entry.actionMap,spec.actionMap)&&same(entry.phaseMap,spec.phaseMap)
   &&frames.length>0&&frames.every(frame=>spec.assets[frame.file]?.sha256===frame.sha256);
  return valid?entry:null;
 }
 // A one-tick signature may go straight from anticipation to recovery
 // between two paints. Mark only the real attack instance, never the slot.
 const shownSignatures=new WeakSet();
 function drawSignature(context,actor,fighter,x,y,face,scale,pose){
  const attack=actor?.attack,move=attack?.def;
  if(move?.active!==1||!fighter?.costume||actor.f?.uid!==fighter.uid||actor.f.costume!==fighter.costume||
     shownSignatures.has(attack))return false;
  if(pose.ko||pose.hit||pose.getup){
   shownSignatures.add(attack);
   return false;
  }
  if(!attack.activated||!pose.animationActive||pose.moveSlot!==attack.name||pose.moveKind!==move.kind||
     pose.moveTag!==move.tag||!Number.isFinite(attack.t)||!Number.isFinite(move.startup)||attack.t<move.startup||
     (pose.attackPhase!=='active'&&pose.attackPhase!=='recovery'))return false;
  const sprites=root.CQC_COMBAT_SPRITES;
  const entry=sprites?.getPlayableEntry?.(fighter.uid,fighter);
  if(!entry?.versusBeats?.[attack.name])return false;
  const frame=pose.attackPhase==='active'?pose:{...pose,attack:true,attackPhase:'active',phaseProgress:0,
   attackTime:move.startup/60,actionTime:move.startup/60};
  if(!sprites.draw(context,fighter,x,y,face,scale,frame))return false;
  shownSignatures.add(attack);
  return true;
 }
 function drawNative(context,actor,fighter,x,y,face,scale,pose){
  if(root.CQC_PASS40_VS_DELAYED_BURSTS?.drawNative?.(context,actor,fighter,x,y,face,scale,pose))return true;
  if(drawSignature(context,actor,fighter,x,y,face,scale,pose))return true;
  const entry=reviewedEntry(actor,fighter),S=root.CQC_COMBAT_SPRITES;
  if(!entry)return false;
  const attack=actor.attack,move=attack?.def;
  let paintedPose=pose,deferred=false,record=null;
  if(attack&&(pose.ko||pose.hit||pose.getup))actors.set(actor,{attack,painted:true,suppressed:true});
  const eligible=!!attack&&attack.activated===true&&move?.kind==='projectile'&&move.active===1
   &&Number.isFinite(attack.t)&&Number.isFinite(move.startup)&&move.startup>0&&attack.t>=move.startup
   &&pose.animationActive===true&&pose.moveSlot===attack.name&&pose.moveKind===move.kind&&pose.moveTag===move.tag
   &&!pose.ko&&!pose.hit&&!pose.getup&&['shoot','deploy'].includes(S.actionName(pose,entry));
  if(eligible){
   record=actors.get(actor);
   if(!record||record.attack!==attack){record={attack,painted:false};actors.set(actor,record);}
   if(pose.attackPhase==='recovery'&&!record.painted){
    // The engine can advance through the sole active tick before the next RAF paint.
    // Present its existing first active frame once; subsequent recovery is unchanged.
    paintedPose={...pose,attack:true,attackPhase:'active',phaseProgress:0,
     attackTime:move.startup/60,actionTime:move.startup/60};deferred=true;
   }
  }
  const painted=S.draw(context,fighter,x,y,face,scale,paintedPose)===true;
  if(painted&&record&&paintedPose.attackPhase==='active'){
   if(!record.painted){activePaints++;if(deferred)deferredPaints++;}
   record.painted=true;
  }
  return painted;
 }
 root.CQC_PASS22_NATIVE_PROJECTILE_PRESENTATION=Object.freeze({drawNative,
  status:()=>({schema:'cqc.native-one-tick-projectile-presentation/1',uids:Object.keys(specs),activePaints,deferredPaints,
   sourcePixelsEdited:false,simulationChanged:false,actionMapsChanged:false,phaseMapsChanged:false})});
})(globalThis);
