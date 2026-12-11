import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {buildRuntimeManifest, verifyRuntime} from '../../../../../scripts/sync-cqc-runtime.mjs';

const repo = fileURLToPath(new URL('../../../../../', import.meta.url));
const root = path.join(repo, 'public/cqc');
const previous = gunzipSync(await readFile(new URL('../input/baseline-runtime-manifest.json.gz', import.meta.url)));
assert.equal(createHash('sha256').update(previous).digest('hex'), '8dec7a92ccba09376c2c7709f89b9ee6b85894b5b7af3e38833b03db10608276');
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
const fixFile = 'docs/cqc-reprise/2026-12-10/cyborg20/admission/original-jonathan-origin-fix.json';
const fix = JSON.parse(await readFile(path.join(repo, fixFile), 'utf8'));
const catalogueName = 'src/cqc-pass18-sprite-catalog.js';
const catalogue = await readFile(path.join(root, catalogueName), 'utf8');
const digest = text => createHash('sha256').update(text).digest('hex');
assert.equal(digest(catalogue), fix.sourceCatalogueSHA256After);
assert.equal(fix.sourceCatalogueSHA256Before, baseline.files.find(row => row.path === catalogueName).sha256);
assert.equal(catalogue.split(fix.exactAfterFragment).length - 1, 2);
assert.equal(digest(catalogue.split(fix.exactAfterFragment).join(fix.exactBeforeFragment)), fix.sourceCatalogueSHA256Before);
assert.deepEqual(changed, ['modules/core-v032.html', 'modules/unified-versus-v055.html', catalogueName]);
const receipt = {
  schema: 'cqc.cyborg20-runtime-integrity/1', status: 'PASS',
  baselineMain: '0ccfc081108b2d2844f9b9302fa187fe056c58e1',
  baselineFiles: baseline.files.length, files: manifest.files.length,
  historicalFilesRemoved: 0, historicalArtAndDataChanged: 1, historicalPixelArtFilesChanged: 0,
  metadataOnlyCorrection: {uid: fix.uid, file: catalogueName, substitutions: 2, field: 'right idle/jump pivot[0]', report: fixFile, reportSHA256: digest(await readFile(path.join(repo, fixFile)))},
  externalRoutesPreserved: baseline.externalReferences.entries.length,
  changedHistoricalSources: changed, totalBytes: manifest.totalBytes,
  manifestSHA256: createHash('sha256').update(json).digest('hex'),
};
await writeFile(new URL('./runtime-integrity.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
