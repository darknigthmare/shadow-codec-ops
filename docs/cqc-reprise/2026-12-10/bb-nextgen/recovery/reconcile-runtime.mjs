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
assert.equal(createHash('sha256').update(previous).digest('hex'), '8ff737930342d716b1778fcf330f2745d5f4fbf68fbbd922dae6424026856835');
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
  schema: 'cqc.bb-nextgen-runtime-integrity/1', status: 'PASS',
  baselineMain: '3822b82e9dbbc9997bc640332ae14151db5abafc',
  baselineFiles: baseline.files.length, files: manifest.files.length,
  historicalFilesRemoved: 0, historicalArtAndDataChanged: 0,
  externalRoutesPreserved: baseline.externalReferences.entries.length,
  changedHistoricalSources: changed, totalBytes: manifest.totalBytes,
  manifestSHA256: createHash('sha256').update(json).digest('hex'),
};
await writeFile(new URL('./runtime-integrity.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
