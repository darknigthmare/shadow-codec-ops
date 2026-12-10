import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildRuntimeManifest,verifyRuntime} from '/workspace/shadow-codec-ops/scripts/sync-cqc-runtime.mjs';
const repo='/workspace/shadow-codec-ops',root=repo+'/public/cqc';
const base=JSON.parse(await readFile('/tmp/cqc-raccord-20261210/baseline-runtime-manifest.json','utf8'));
const {manifest,files}=await buildRuntimeManifest(root);
const byPath=new Map(manifest.files.map(row=>[row.path,row]));const changed=[];
for(const row of base.files){assert.ok(byPath.has(row.path),'Historical runtime path removed: '+row.path);if(row.sha256!==byPath.get(row.path).sha256){assert.ok(/\.(html|js)$/.test(row.path),'Historical binary changed: '+row.path);changed.push(row.path);}}
assert.deepEqual(manifest.externalReferences,base.externalReferences,'The499 existing external routes must remain unchanged');
for(const [name,file]of files){assert.ok((await readFile(path.join(root,name))).equals(file.bytes),'Unexpected generated/runtime source mismatch: '+name);}
const text=JSON.stringify(manifest,null,2)+'\n';await writeFile(path.join(root,'runtime-manifest.json'),text);await verifyRuntime(root);
const receipt={schema:'cqc.reconciled-runtime-integrity/1',status:'PASS',baselineFiles:base.files.length,currentFiles:manifest.files.length,newFiles:manifest.files.filter(row=>!base.files.some(old=>old.path===row.path)).map(row=>row.path),changedHistoricalSources:changed,historicalPathsRemoved:0,historicalBinariesChanged:0,externalRoutes:manifest.externalReferences.entries.length,totalBytes:manifest.totalBytes,manifestSHA256:createHash('sha256').update(text).digest('hex')};
await writeFile(repo+'/docs/cqc-reprise/2026-12-10/qa/runtime-integrity.json',JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',files:receipt.currentFiles,totalMiB:receipt.totalBytes/1024**2,manifestSHA256:receipt.manifestSHA256,changed}));
