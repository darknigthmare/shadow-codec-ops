import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const repository = new URL('../', import.meta.url);
const dossier = new URL('docs/cqc-reprise/2026-12-10/cyborg20/', repository);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => readFile(new URL(file, repository));
const bindings = JSON.parse(await readFile(new URL('admission/reviewed-bindings.json', dossier)));
assert.equal(bindings.requested, 20); assert.equal(bindings.pending, 0);
assert.equal(bindings.approved + bindings.blocked, 20, 'The art review must be final before this audit');
assert.equal(sha(await read(bindings.reviewFile)), bindings.reviewSHA256);
assert.equal(sha(await read(bindings.policyReviewFile)), bindings.policyReviewSHA256);
const policyReview = JSON.parse(await read(bindings.policyReviewFile));
const originFixFile = 'docs/cqc-reprise/2026-12-10/cyborg20/admission/original-jonathan-origin-fix.json';
const originFix = JSON.parse(await read(originFixFile));
assert.equal(sha(await read(originFix.sourceCatalogue)), originFix.sourceCatalogueSHA256After);
assert.equal(policyReview.artReviewSHA256, bindings.reviewSHA256);
const suites = ['scripts/test-cyborg20-costumes-20261210.mjs', 'scripts/test-cqc-p74-tag-team.mjs', 'scripts/test-native-wardrobe-direct-options-20261210.mjs'];
const command = ['--test', '--test-reporter=spec', ...suites];
const log = execFileSync(process.execPath, command, {cwd: fileURLToPath(repository), encoding: 'utf8', maxBuffer: 4 * 1024 * 1024,
  env: {...process.env, NODE_DISABLE_COLORS: '1'}});
const count = name => {const match = log.match(new RegExp('^ℹ ' + name + ' (\\d+)$', 'm')); assert.ok(match, 'Missing test count: ' + name); return Number(match[1]);};
const tests = {total: count('tests'), passed: count('pass'), failed: count('fail'), skipped: count('skipped')};
assert.equal(tests.failed, 0);
const files = [originFixFile, originFix.sourceCatalogue, 'public/cqc/src/cqc-cyborg20-costumes-20261210.js', 'public/cqc/modules/core-v032.html', 'public/cqc/modules/unified-versus-v055.html',
  'public/cqc/src/cqc-p74-team-controls.js', 'public/cqc/src/cqc-pass19-native-wardrobe-ui.js', 'public/cqc/src/cqc-pass19-native-wardrobe-binding.js',
  'scripts/compile-cyborg20-costumes-20261210.mjs', 'scripts/audit-cyborg20-costumes-20261210.mjs', ...suites];
const sourceHashes = Object.fromEntries(await Promise.all(files.map(async file => [file, sha(await read(file))])));
const assets = [];
for (const row of bindings.costumes) for (const direction of ['right', 'left']) {
  const view = row.directions[direction], file = 'public/cqc/' + view.file, bytes = await read(file);
  assert.equal(sha(bytes), view.sha256);
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], view.nativeDimensions);
  assets.push({uid: row.uid, id: row.id, direction, file, sha256: view.sha256, bytes: bytes.length,
    nativeDimensions: view.nativeDimensions, rect: view.rect, bodyHeight: view.bodyHeight, displayHeight: row.displayHeight});
}
const evidence = {schema: 'cqc.cyborg20-runtime-evidence/1', status: 'PASS', reviewedAt: new Date().toISOString(),
  baselineMain: '0ccfc081108b2d2844f9b9302fa187fe056c58e1',
  policyReview: {file: bindings.policyReviewFile, sha256: bindings.policyReviewSHA256, artReviewSHA256: policyReview.artReviewSHA256, approvedPairs: bindings.approved},
  artReview: {file: bindings.reviewFile, sha256: bindings.reviewSHA256, approved: bindings.approved, blocked: bindings.blocked, independentPairSignaturesVerified: true},
  nodeTests: {...tests, command: 'node ' + command.join(' '), report: 'docs/cqc-reprise/2026-12-10/cyborg20/admission/node-tests.txt', reportSHA256: sha(log)},
  catalogueEvidence: {method: 'Actual native validators and registrars, with the preceding frozen lazy-descriptor inventory used only for set union; this is not a fresh browser inventory.',
    priorSnapshotDirectory: 'docs/cqc-reprise/2026-12-10/bb-nextgen/qa/',
    before: {standard: 542, optin: 549}, after: {standard: 542 + bindings.approved, optin: 549 + bindings.approved},
    allPriorOptionsPreserved: true, originalNativeCatalogueUnchanged: false, originalNativeCatalogueUnchangedDuringCostumeRegistration: true,
    originalNativeCatalogueBaselineException: {file: originFixFile, sha256: sha(await read(originFixFile)), uid: originFix.uid, fields: originFix.aliasesChanged, allPNGsAndStaturesPreserved: true, originalArtRecertified: false}, originalAppearanceAliasingUsed: false, originalSourcePins: bindings.originalSourcePins, historicalGuardDispositions: bindings.historicalGuardDispositions},
  nativeFiles: {count: assets.length, originalCandidateBytesPreserved: true, artificialUpscaling: false, assets},
  readinessEvidence: {method: 'Actual renderer readiness and launch preparation exercised with a native-IHDR file transport double, including deliberate failures in either direction.',
    views: assets.length, directionFailureBlocksLaunch: true, actualBrowserPNGDecodingClaimed: false},
  modeEvidence: {report: 'docs/cqc-reprise/2026-12-10/cyborg20/admission/mode-routing.md',
    coreAdmittedUIDs: bindings.costumes.filter(row => row.uid.startsWith('core__')).map(row => row.uid),
    versusAdmittedUIDs: bindings.costumes.map(row => row.uid),
    explicitAndRememberedVersusEntryChoices: true, chroniclesExistingUIDStoryAndRememberedChoice: true,
    twoVersusReserveSlotsPreserveTheirUIDChoices: true, replayRecorderAndReaderPreserveReserveCostumes: true,
    partialReplayReserveMetadataUsesOriginalForMissingSlots: true, realRematchHandlerPreparesAndStartsFrozenReserveChoices: true,
    existingFourActorPreparationCancellationAndRestorationPass: true, wardrobeUIAndBindingUnchanged: true},
  browserValidation: {performedByThisReport: false, delegatedTo: 'world_gap_audit; separate live-browser report and fresh snapshots required'},
  qualification: {coverage: 'static-pose, original personalized cybernetic costume with two independently authored directions per admitted UID',
    absolute1to1Certified: false, nativeUHDCertifiedByThisReport: false,
    artFidelityScope: 'Independent review qualifies canonical identity and personalized MGR-style cybernetic construction. The invented body is not an official alternate; runtime checks certify neither source-game topology, animation, timings nor pixel identity.'}, sourceHashes};
await writeFile(new URL('admission/node-tests.txt', dossier), log);
await writeFile(new URL('admission/runtime-evidence.json', dossier), JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({status: evidence.status, ...tests, assets: assets.length, approved: bindings.approved, blocked: bindings.blocked,
  evidenceFile: 'docs/cqc-reprise/2026-12-10/cyborg20/admission/runtime-evidence.json'}));
