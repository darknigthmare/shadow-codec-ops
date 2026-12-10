import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {buildRuntimeManifest, verifyRuntime} from '../../../../../scripts/sync-cqc-runtime.mjs';

const repo = fileURLToPath(new URL('../../../../../', import.meta.url));
const root = path.join(repo, 'public/cqc');
const previous = gunzipSync(await readFile(new URL('./baseline-runtime-manifest.json.gz', import.meta.url)));
assert.equal(createHash('sha256').update(previous).digest('hex'), '97542eed6d82996d53d0ac14b3cece5cb9b8d59aad9d1000218afd6a3da34d2c');
const baseline = JSON.parse(previous);
const {manifest, files} = await buildRuntimeManifest(root);
const current = new Map(manifest.files.map(row => [row.path, row]));
const changed = [];
for (const row of baseline.files) {
  assert.ok(current.has(row.path), 'Historical runtime path removed: ' + row.path);
  if (current.get(row.path).sha256 !== row.sha256) {
    assert.match(row.path, /\.(html|js)$/, 'Historical art/data changed: ' + row.path);
    changed.push(row.path);
  }
}
assert.deepEqual(manifest.externalReferences, baseline.externalReferences, 'Existing external policy changed');
for (const [name, file] of files) {
  assert.ok((await readFile(path.join(root, name))).equals(file.bytes), 'Unexpected generated source change: ' + name);
}
const json = JSON.stringify(manifest, null, 2) + '\n';
await writeFile(path.join(root, 'runtime-manifest.json'), json);
await verifyRuntime(root);
const receipt = {
  schema: 'cqc.pw-completion-runtime-integrity/1', status: 'PASS',
  baselineMain: 'e3335fe1e6640b09ee376da84163b6d8ae64adff',
  baselineFiles: baseline.files.length, files: manifest.files.length,
  historicalFilesRemoved: 0, historicalArtAndDataChanged: 0,
  externalRoutesPreserved: baseline.externalReferences.entries.length,
  changedHistoricalSources: changed, totalBytes: manifest.totalBytes,
  manifestSHA256: createHash('sha256').update(json).digest('hex'),
};
await writeFile(new URL('./runtime-integrity.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
