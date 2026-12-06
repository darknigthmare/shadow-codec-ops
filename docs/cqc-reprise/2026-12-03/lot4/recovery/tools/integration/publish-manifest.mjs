import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildRuntimeManifest, verifyRuntime} from '/workspace/shadow-codec-ops/scripts/sync-cqc-runtime.mjs';
const root='/workspace/shadow-codec-ops/public/cqc';
const base=JSON.parse(await readFile('/tmp/cqc-lot4-20261203/inventory/base-runtime-manifest.json','utf8'));
const {manifest,files}=await buildRuntimeManifest(root);
const current=new Map(manifest.files.map(row=>[row.path,row]));
const changed=[];
for(const row of base.files){
 assert.ok(current.has(row.path),'Historical runtime path removed: '+row.path);
 const next=current.get(row.path);
 if(next.sha256!==row.sha256){
  assert.ok(/\.(js|html)$/.test(row.path),'Historical binary changed: '+row.path);
  changed.push(row.path);
 }
}
assert.deepEqual(manifest.externalReferences,base.externalReferences,'External references policy must remain unchanged');
for(const [name,file] of files){
 const currentBytes=await readFile(path.join(root,name));
 assert.ok(currentBytes.equals(file.bytes),'Unexpected runtime transformation during in-place reconciliation: '+name);
}
const text=JSON.stringify(manifest,null,2)+'\n';
const result={schema:'cqc.lot4-runtime-reconciliation/1',status:'PASS',baselineFiles:base.files.length,currentFiles:manifest.files.length,newFiles:manifest.files.filter(row=>!base.files.some(old=>old.path===row.path)).map(row=>row.path),historicalSourcesChanged:changed,historicalFilesRemoved:0,historicalBinariesChanged:0,externalReferences:manifest.externalReferences.entries.length,manifestSHA256:createHash('sha256').update(text).digest('hex')};
await writeFile('/tmp/cqc-lot4-20261203/integration/manifest-next.json',text);
if(process.argv.includes('--write')){
 await writeFile(path.join(root,'runtime-manifest.json'),text);
 await verifyRuntime(root);
 result.written=true;
}
await writeFile('/tmp/cqc-lot4-20261203/integration/manifest-reconciliation.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({status:result.status,currentFiles:result.currentFiles,newFiles:result.newFiles.length,historicalSourcesChanged:result.historicalSourcesChanged,sha256:result.manifestSHA256,written:!!result.written}));
