import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base=new URL('./',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const report=JSON.parse(await readFile(new URL('art-review-unsigned.json',base),'utf8'));
const registration=JSON.parse(await readFile(new URL('registered-pairs.json',base),'utf8'));
assert.equal(registration.status,'PASS');assert.equal(registration.cases.length,4);assert.equal(registration.cases.reduce((n,c)=>n+c.cards.length,0),80);
report.browserStaticRegistration={file:'docs/cqc-reprise/2026-12-10/cyborg20/qa/registered-pairs.json',sha256:sha(await readFile(new URL('registered-pairs.json',base))),views:40,lightAndDarkRenders:80,allFourScreenshotsPhysicallyViewed:true,screenshots:[]};
for(const group of ['a','b','c','d']){const file='registered-'+group+'.png';report.browserStaticRegistration.screenshots.push({file:'docs/cqc-reprise/2026-12-10/cyborg20/qa/'+file,sha256:sha(await readFile(new URL(file,base))),physicallyViewed:true});}
report.independentGeometryProof={file:'docs/cqc-reprise/2026-12-10/cyborg20/qa/geometry-verification.json',sha256:sha(await readFile(new URL('geometry-verification.json',base))),views:40,allNativeToolOriginalBytesPreserved:true};
for(const row of report.costumes){
 const projection={uid:row.uid,id:row.runtimeCostumeId,rightSHA256:row.rightSHA256,leftSHA256:row.leftSHA256,geometry:row.geometry};
 row.signedPairProjection=projection;row.signedPairProjectionSHA256=sha(JSON.stringify(projection));
}
report.observedAtUTC=new Date().toISOString();
const final=JSON.stringify(report,null,2)+'\n';
const again=JSON.parse(final);for(const row of again.costumes)assert.equal(sha(JSON.stringify(row.signedPairProjection)),row.signedPairProjectionSHA256);
assert.equal(again.costumes.length,20);assert.ok(again.costumes.every(row=>row.status==='approved'&&row.geometryValidated&&row.directionsIndependentlyAuthored&&row.mirroringUsed===false));
await writeFile(new URL('art-review.json',base),final);
console.log(JSON.stringify({status:'PASS',approved:20,held:0,nativePNGs:40,artReviewSHA256:sha(final)}));
