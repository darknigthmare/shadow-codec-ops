import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const ROOT='/workspace/shadow-codec-ops';
const BASE=ROOT+'/docs/cqc-reprise/2026-12-10/cyborg20';
const folder=BASE+'/qa-browser';
const sha=value=>createHash('sha256').update(value).digest('hex');
const j=async path=>JSON.parse(await readFile(path,'utf8'));
const artBytes=await readFile(BASE+'/qa/art-review.json'),art=JSON.parse(artBytes),approved=art.costumes.filter(row=>row.status==='approved'),approvedUIDs=new Set(approved.map(row=>row.uid));
const live=await j(folder+'/live-ui-report.json');
assert.equal(live.artReviewSHA256,sha(artBytes));assert.equal(live.allPass,true);assert.equal(live.cases.length,4);
const expectedSelections=approved.length*4+approved.filter(row=>row.uid.startsWith('core__')).length*4;
assert.equal(live.observedSelections,expectedSelections);assert.equal(live.expectedSelections,expectedSelections);
const visual=await j(folder+'/visual-inspection.json');assert.equal(visual.status,'PASS');assert.equal(visual.inspectedCases,4);
const snapshots=[];
for(const scope of ['standard','optin']){
 const baselinePath=folder+'/baseline-'+scope+'-runtime.json',finalPath=folder+'/final-'+scope+'-runtime.json';
 const baselineBytes=await readFile(baselinePath),finalBytes=await readFile(finalPath);
 assert.equal(sha(baselineBytes),live.baselineSHA256[scope],'Never overwrite baseline '+scope);
 const before=JSON.parse(baselineBytes),after=JSON.parse(finalBytes);
 assert.equal(before.costumePairs,scope==='standard'?542:549,'Exact task baseline');
 assert.equal(before.fighters,scope==='standard'?380:381);
 assert.equal(after.fighters,before.fighters,'No roster identity added or removed');
 assert.equal(after.costumePairs,before.costumePairs+approved.length,'Only reviewed cyborg choices are added');
 assert.deepEqual(after.bbRegistry,before.bbRegistry,'BB registry metadata preserved exactly');
 const beforeRows=new Map(before.rows.map(row=>[row.uid,row])),afterRows=new Map(after.rows.map(row=>[row.uid,row]));
 assert.deepEqual([...beforeRows.keys()],[...afterRows.keys()]);
 for(const [uid,beforeRow] of beforeRows){
  const afterRow=structuredClone(afterRows.get(uid));
  if(approvedUIDs.has(uid)){assert.equal(beforeRow.options.some(option=>option.id==='cyborg'),false);assert.equal(afterRow.options.filter(option=>option.id==='cyborg').length,1);afterRow.options=afterRow.options.filter(option=>option.id!=='cyborg');afterRow.available=afterRow.available.filter(option=>option.id!=='cyborg');}
  assert.deepEqual(afterRow,beforeRow,'Existing original/options/lazy metadata preserved '+uid);
 }
 const expectedKeys=approved.map(row=>row.uid+':cyborg').sort();
 assert.deepEqual([...after.cyborg20Registry.keys].sort(),expectedKeys);
 assert.equal(after.cyborg20Registry.accepted,approved.length);assert.equal(after.cyborg20Registry.approved,approved.length);assert.equal(after.cyborg20Registry.requested,20);assert.deepEqual(after.cyborg20Registry.pending,[]);
 assert.equal(after.cyborg20Registry.independentReportSHA256,sha(artBytes));
 snapshots.push({scope,baselineFile:baselinePath,baselineSHA256:sha(baselineBytes),finalFile:finalPath,finalSHA256:sha(finalBytes),fightersBefore:before.fighters,fightersAfter:after.fighters,costumesBefore:before.costumePairs,costumesAfter:after.costumePairs,delta:after.costumePairs-before.costumePairs,existingSnapshotRowMetadataPreserved:true,bbMetadataExact:true});
}
const protectedPins=await j(folder+'/protected-runtime-pins.json'),protection=[];
for(const row of protectedPins.files){
 const current=sha(await readFile(ROOT+'/public/cqc/'+row.path));
 assert.equal(current,row.currentSHA256,'Prepared UI/engine/PW/BB runtime bytes stay fixed: '+row.path);
 protection.push({file:'public/cqc/'+row.path,sha256:current,baselineManifestSHA256:row.sha256,baselineMatches:row.baselineMatches,preparedToFinalExact:true,qualification:row.baselineMatches?'Exact task baseline bytes.':'Two HTML entry modules already contained the cyborg loader at browser preparation; their prepared bytes remain exact. Semantic entry delta is integrator-checked separately.'});
}
const sourceMetadataPins=live.sourceMetadataPins;
for(const pin of sourceMetadataPins)assert.equal(sha(await readFile(pin.file)),pin.sha256,'Source geometry/art metadata is immutable: '+pin.file);
const screenshotFiles=[];
for(const report of live.cases)for(const key of ['wardrobeScreenshot','equippedSelectionScreenshot','combatScreenshot']){
 const path=report[key];assert.ok(path);screenshotFiles.push({mode:report.mode,viewport:report.viewport,kind:key,file:path,sha256:sha(await readFile(path))});
}
for(const report of live.cases)for(const slot of report.jonathanOriginalAlignment?.slots||[])for(const key of ['originalScreenshot','cyborgScreenshot']){
 const path=slot[key];screenshotFiles.push({mode:report.mode,viewport:report.viewport,kind:'jonathan-'+key,slot:slot.slot,file:path,sha256:sha(await readFile(path))});
}
for(const report of live.cases)for(const slot of report.jonathanOriginalAlignment?.slots||[])for(const key of ['originalRenderedCanvas','cyborgRenderedCanvas']){
 const image=slot[key];assert.ok(image);assert.equal(sha(await readFile(image.file)),image.sha256);screenshotFiles.push({mode:report.mode,viewport:report.viewport,kind:'jonathan-'+key,slot:slot.slot,...image});
}
const wardrobeCorrection=await j(folder+'/jonathan-wardrobe-after-fix.json');assert.equal(wardrobeCorrection.status,'PASS');
for(const c of wardrobeCorrection.cases)for(const slot of c.slots)screenshotFiles.push({kind:'jonathan-corrected-visible-wardrobe',viewport:c.viewport,slot:slot.slot,file:slot.screenshot,sha256:sha(await readFile(slot.screenshot))});
const originalCorrection=await j(folder+'/jonathan-pivot-fix-browser.json');assert.equal(originalCorrection.status,'PASS');
assert.equal(sha(await readFile(originalCorrection.catalogFile)),originalCorrection.afterCatalogSHA256);
assert.equal(originalCorrection.sourcePNGUnchanged,true);assert.equal(originalCorrection.otherEntriesCanonicalUnchanged,true);
for(const c of originalCorrection.cases)for(const key of ['idleScreenshot','walkScreenshot','idleAfterScreenshot']){
 const path=c[key];screenshotFiles.push({kind:'jonathan-corrected-'+key,costume:c.costume,file:path,sha256:sha(await readFile(path))});
}
const policyPath=BASE+'/qa/cyborg-policy-review.json',policyBytes=await readFile(policyPath);assert.equal(sha(policyBytes),'4512b81f2d1813b54813072cada00e4bb7ad4be73d042daef36336e1acea9a8e');
const registrarPath=ROOT+'/public/cqc/src/cqc-cyborg20-costumes-20261210.js',registrarBytes=await readFile(registrarPath);assert.equal(sha(registrarBytes),'8c6d3360934b41688852bf5ca86afc55fbba0faba78c32a28ca948452d77b4a6');
const sourceProofs=new Map();
for(const report of live.cases)for(const selection of report.wardrobeSelections)sourceProofs.set(selection.nativeDecode.url,selection.nativeDecode);
assert.equal(sourceProofs.size,approved.length*2);
for(const proof of sourceProofs.values()){
 const path=new URL(proof.url).pathname.replace(/^\/cqc\//,'');assert.equal(sha(await readFile(ROOT+'/public/cqc/'+path)),proof.sha256,'Every HTTP-decoded PNG remains byte-identical after the Original-only metadata fix');
}
for(const row of approved)for(const side of ['right','left']){
 const proof=[...sourceProofs.values()].find(proof=>proof.url.includes('/'+row.uid+'/')&&proof.url.endsWith('/'+side+'.png'));
 assert.ok(proof);assert.equal(proof.sha256,row[side+'SHA256']||row[side]?.sha256);
}
const result={schema:'cqc.cyborg20-final-browser-qa/1',observedAtUTC:new Date().toISOString(),status:'PASS',approvedCostumes:approved.length,selectedNativeViews:approved.length*2,wardrobeSelectionsAndEquipButtons:expectedSelections,realKeyboardCombats:4,viewports:[{width:1440,height:1000},{width:390,height:844}],environment:{...live.environment,rawCertificateBlockedAttempt:{file:folder+'/attempt1-certificate-blocked/live-ui-report.json',sha256:sha(await readFile(folder+'/attempt1-certificate-blocked/live-ui-report.json'))}},artReview:{file:BASE+'/qa/art-review.json',sha256:sha(artBytes)},liveUIReport:{file:folder+'/live-ui-report.json',sha256:sha(await readFile(folder+'/live-ui-report.json'))},snapshots,protectedRuntimeFiles:protection,sourceMetadataPins,visualInspection:{file:folder+'/visual-inspection.json',sha256:sha(await readFile(folder+'/visual-inspection.json')),...visual},screenshots:screenshotFiles,sourceHTTPPNGDecodes:[...sourceProofs.values()],browserIconObservation:live.browserIconPolicy,networkAndJSResult:live.networkAndJSResult,strictGlobalZeroNetworkErrorsClaimed:false,runtimeRegistrar:{file:registrarPath,sha256:sha(registrarBytes)},independentPolicySupplement:{file:policyPath,sha256:sha(policyBytes)},selectionCaptureSupplement:{file:folder+'/selection-capture-supplement.json',sha256:sha(await readFile(folder+'/selection-capture-supplement.json'))},additionalAffectedWardrobeChecks:{file:folder+'/jonathan-wardrobe-after-fix.json',sha256:sha(await readFile(folder+'/jonathan-wardrobe-after-fix.json')),checks:4},targetedOriginalMetadataCorrection:{file:folder+'/jonathan-pivot-fix-browser.json',sha256:sha(await readFile(folder+'/jonathan-pivot-fix-browser.json')),beforeCatalogSHA256:originalCorrection.beforeCatalogSHA256,afterCatalogSHA256:originalCorrection.afterCatalogSHA256,authorizedMetadataChanges:originalCorrection.authorizedMetadataChanges,otherEntriesUnchanged:true,allOriginalPNGBytesUnchanged:true,qualification:'Root authorized next_batch_inventory to fix only Original Jonathan facing-right idle pivotX and its jump alias after real in-world defect proof. Main152 wardrobe checks are retained; affected Core Original/cyborg idle and real walk-to-idle transitions are revalidated separately after the new catalog freeze. New cyborg source/art axes remain unchanged. The shared preview fit legitimately increases after removal of the erroneous horizontal margin; Original and cyborg remain equal in standingHeight/floor/bodyX/staturePixels and retain physical displayHeight220.'},nativeSourcePixelsEdited:false,registryOrRuntimeCodeModifiedByQA:false,existingBaselinesModified:false,absolute1to1Certified:false,native4KCertified:false,qualification:'Original UI controls, preview-before-Equip, exact reviewed native PNG bytes and source rects, no mirroring, shared Original stature/floor/bodyX/staturePixels convention. Four short local real keyboard combat attempts with no position/gauge/HP/victory injection and no campaign-victory claim. Core native drawing is observed on offscreen scene and its real blit to game canvas.'};
await writeFile(folder+'/final-browser-qa.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',approved:approved.length,nativePNGs:sourceProofs.size,selections:expectedSelections,combats:4,snapshots:snapshots.map(row=>({scope:row.scope,before:row.costumesBefore,after:row.costumesAfter})),report:folder+'/final-browser-qa.json'}));
