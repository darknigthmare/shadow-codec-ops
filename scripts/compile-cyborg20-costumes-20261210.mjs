import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const rootArg = process.argv.indexOf('--root');
const repository = rootArg >= 0 ? path.resolve(process.argv[rootArg + 1]) : path.resolve(fileURLToPath(new URL('../', import.meta.url)));
assert.ok(rootArg < 0 || process.argv[rootArg + 1], 'An explicit compile root is required after --root');
const dossier = 'docs/cqc-reprise/2026-12-10/cyborg20/';
const script = 'public/cqc/src/cqc-cyborg20-costumes-20261210.js';
const reviewFile = dossier + 'qa/art-review.json';
const policyReviewFile = dossier + 'qa/cyborg-policy-review.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const key = row => row.uid + ':' + (row.runtimeCostumeId || row.id);
const pendingOnly = process.argv.includes('--pending');
const absolute = file => {
  assert.equal(typeof file, 'string');
  const target = path.resolve(repository, file);
  assert.ok(target.startsWith(repository + path.sep), 'File must stay in the repository: ' + file);
  return target;
};
const selection = JSON.parse(await readFile(absolute(dossier + 'input/selection.json')));
assert.equal(selection.requested, 20);
assert.equal(new Set(selection.rows.map(row => row.uid)).size, 20);
assert.equal(selection.baselineMain, '0ccfc081108b2d2844f9b9302fa187fe056c58e1');
for (const item of selection.rows) {
  assert.equal(item.officialAlternateCostume, false);
  assert.equal(item.originalAppearancePreserved, true);
  assert.equal(item.baseOriginal.displayHeight, item.displayHeight, 'Selected Original stature: ' + item.uid);
  assert.equal(sha(await readFile(absolute(item.baseOriginal.file))), item.baseOriginal.sha256, 'Preserved Original source: ' + item.uid);
  if (item.historicalGuardDisposition) {
    assert.equal(item.historicalGuardDisposition.historicalRecordPreserved, true);
    assert.equal(item.historicalGuardDisposition.retryAuthorizedByUser, true);
    assert.equal(item.historicalGuardDisposition.newAttemptUsesSameUIDAndFamily, true);
    assert.equal(item.historicalGuardDisposition.aliasesOrIdentityConcealmentForbidden, true);
    assert.equal(item.historicalGuardDisposition.newResultRequiresIndependentReview, true);
  }
}
const planned = selection.rows.map(row => ({uid: row.uid, id: row.costumeId, displayHeight: row.displayHeight}));
const reviewBytes = pendingOnly ? null : await readFile(absolute(reviewFile));
const review = reviewBytes ? JSON.parse(reviewBytes) : {costumes: []};
const reviewSHA256 = reviewBytes ? sha(reviewBytes) : null;
const policyReviewBytes = pendingOnly ? null : await readFile(absolute(policyReviewFile));
const policyReview = policyReviewBytes ? JSON.parse(policyReviewBytes) : {rows: []};
const policyReviewSHA256 = policyReviewBytes ? sha(policyReviewBytes) : null;
if (!pendingOnly) {
  assert.equal(policyReview.schema, 'cqc.cyborg20-independent-policy-review/1');
  assert.ok(typeof policyReview.reviewer === 'string' && policyReview.reviewer.trim(), 'An independent policy reviewer is required');
  assert.equal(policyReview.artReviewFile, reviewFile);
  assert.equal(policyReview.artReviewSHA256, reviewSHA256, 'Policy supplement must pin the independent art report');
  assert.equal(policyReview.rows.length, 20);
  assert.deepEqual(policyReview.rows.map(key).sort(), planned.map(key).sort(), 'Policy supplement must account for exactly the requested UID/IDs');
}
const additions = [], bindings = [], evidence = {}, copies = [];
for (const item of selection.rows) {
  const id = item.costumeId, pairKey = item.uid + ':' + id;
  assert.equal(id, 'cyborg');
  assert.equal(item.family, 'cyborg');
  assert.equal(item.kind, 'original-design');
  assert.ok(item.historicalGuardDisposition === null || item.uid === 'core__fear', 'Unexpected historical guard disposition');
  const signed = review.costumes.find(row => key(row) === pairKey);
  if (!signed || signed.status !== 'approved') {
    evidence[pairKey] = {decision: signed?.status === 'hold' ? 'hold' : 'pending', reason: signed?.reason || 'INDEPENDENT_REFERENCE_AND_NATIVE_PAIR_REVIEW_PENDING'};
    continue;
  }
  const policy = policyReview.rows.find(row => key(row) === pairKey);
  assert.ok(policy, 'Independent cyborg policy disposition: ' + pairKey);
  for (const field of ['rightSHA256', 'leftSHA256']) assert.equal(policy[field], signed[field], 'Policy supplement pair pin: ' + pairKey + ':' + field);
  for (const [field, expected] of Object.entries({artDirection: 'metal-gear-rising-revengeance', anatomy: 'full-body-cybernetic-reconstruction', cyberneticBody: true, MGRDesignReviewed: true, fullCyberneticBodyReviewed: true, personalizedDesignReviewed: true})) assert.equal(policy[field], expected, pairKey + ':' + field);
  assert.ok(Array.isArray(policy.identityCodes) && policy.identityCodes.length >= 2 && policy.identityCodes.every(code => typeof code === 'string' && code.trim()), 'Independently reviewed personalized identity codes');
  assert.ok(new Set(policy.identityCodes).size >= 2, 'At least two distinct personalized identity codes');
  assert.equal(signed.verdict, 'approved_closest_supported_static_pair');
  assert.equal(signed.sourceUID, item.uid);
  assert.equal(signed.family, item.family);
  assert.equal(signed.kind, item.kind);
  assert.equal(signed.label, item.label);
  assert.equal(signed.officialAlternateCostume, false);
  assert.equal(signed.directionsIndependentlyAuthored, true);
  assert.equal(signed.mirroringUsed, false);
  const sourceKind = signed.sourceKind || 'original-character';
  assert.ok(['official-game-reference', 'original-game-capture', 'original-game-model', 'official-art-reference', 'original-character'].includes(sourceKind), 'Native review sourceKind: ' + pairKey);
  assert.equal(signed.displayHeight, item.displayHeight);
  for (const flag of ['geometryValidated', 'nativePixelBytesUnchanged', 'rightPhysicallyViewed', 'leftPhysicallyViewed']) assert.equal(signed[flag], true, pairKey + ':' + flag);
  assert.equal(signed.absolute1to1Certified, false);
  assert.ok(Array.isArray(signed.limits) && signed.limits.length);
  assert.equal(sha(JSON.stringify(signed.signedPairProjection)), signed.signedPairProjectionSHA256, 'Signed pair projection');
  assert.equal(signed.signedPairProjection.uid, item.uid);
  assert.equal(signed.signedPairProjection.id, id);
  assert.deepEqual(signed.signedPairProjection.geometry, signed.geometry);
  const archivedReferences = signed.references || signed.sources;
  assert.ok(Array.isArray(archivedReferences) && archivedReferences.length);
  for (const reference of archivedReferences) {
    assert.ok(reference.url === null || /^https:\/\//.test(reference.url));
    assert.ok(reference.scope);
    assert.equal(sha(await readFile(absolute(reference.file))), reference.sha256, 'Reference bytes: ' + reference.file);
  }
  // An archived reference with an unknown URL remains in the signed dossier.
  // Only genuinely cited HTTPS references enter the runtime validator's sources.
  const references = archivedReferences.filter(reference => /^https:\/\//.test(reference.url));
  assert.ok(references.length, 'At least one cited canonical reference is required');
  const directions = {};
  for (const direction of ['right', 'left']) {
    const geometry = signed.geometry[direction];
    assert.equal(geometry.displayHeight, item.displayHeight);
    const sourceFile = signed[direction + 'File'] || signed.signedPairProjection[direction + 'File'];
    assert.ok(sourceFile?.startsWith(dossier) && sourceFile.includes('/candidates/'), 'Only archived candidates can be admitted');
    const bytes = await readFile(absolute(sourceFile));
    const digest = sha(bytes);
    assert.equal(digest, signed[direction + 'SHA256']);
    assert.equal(digest, signed.signedPairProjection[direction + 'SHA256']);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    const dimensions = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    assert.deepEqual(dimensions, geometry.nativeDimensions);
    if (signed.nativeUHD === true) {const ordered = [...dimensions].sort((a, b) => a - b); assert.ok(ordered[0] >= 2160 && ordered[1] >= 3840, 'Native UHD cannot be inferred from a smaller source');}
    assert.ok(Array.isArray(geometry.rect) && geometry.rect.length === 4);
    assert.ok(geometry.rect.every(Number.isFinite));
    const [x, y, width, height] = geometry.rect;
    assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= dimensions[0] && y + height <= dimensions[1]);
    assert.ok(Array.isArray(geometry.bodyBounds) && geometry.bodyBounds.length === 4 && geometry.bodyBounds.every(Number.isFinite));
    const [bodyX, bodyY, bodyWidth, bodyHeight] = geometry.bodyBounds;
    assert.ok(bodyX >= 0 && bodyY >= 0 && bodyWidth > 0 && bodyHeight > 0 && bodyX + bodyWidth <= width && bodyY + bodyHeight <= height);
    // QA signs vertical stature separately from the [x,y,width,height] body box.
    // The renderer requires all four fields; this exact projection adds no
    // new measurement and retains the original signed vertical bounds below.
    const body = {left: bodyX, top: geometry.previewStatureBounds.top, right: bodyX + bodyWidth, bottom: geometry.previewStatureBounds.bottom};
    assert.ok(Object.values(body).every(Number.isFinite));
    assert.ok(body.left >= 0 && body.top >= 0 && body.right <= width && body.bottom <= height && body.left < body.right && body.top < body.bottom);
    assert.ok(Array.isArray(geometry.pivot) && geometry.pivot.length === 2 && geometry.pivot.every(value => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.ok(Number.isFinite(geometry.bodyHeight) && geometry.bodyHeight > 0 && Number.isFinite(geometry.previewDatumX));
    assert.ok(Math.abs(body.bottom - body.top - geometry.bodyHeight) < 1e-8);
    const supportEdgeOffset = body.bottom - geometry.pivot[1] * height;
    assert.ok(Math.abs(supportEdgeOffset) <= 1 + 1e-8, 'A signed support pixel may differ from the exclusive stature edge by at most one native pixel');
    assert.ok(Math.abs(geometry.pivot[0] * width - geometry.previewDatumX) < 1e-8, 'Body centre must match the reviewed datum');
    const file = 'assets/cyborg20-20261210/' + item.uid + '/' + direction + '.png';
    copies.push({sourceFile, file, digest});
    directions[direction] = {file, sha256: digest, ...geometry, supportPivotToExclusiveStatureEdgePixels: supportEdgeOffset, signedPreviewStatureBounds: geometry.previewStatureBounds,
      previewStatureBounds: body, boundsProjection: 'signed-bodyBounds-horizontal-plus-signed-previewStatureBounds-vertical', candidateFile: sourceFile};
  }
  assert.notEqual(directions.right.sha256, directions.left.sha256, 'Separate authored directions');
  const frame = direction => {
    const {file, sha256, rect, pivot, previewDatumX, previewStatureBounds} = directions[direction];
    return {file, sha256, rect, pivot, previewDatumX, previewStatureBounds};
  };
  const option = {
    id, label: item.label, family: item.family,
    provenance: {kind: 'original-character-costume', authoredKind: item.kind, sourceUID: item.uid, originalDesign: true, canonicalAppearanceAttested: false,
      canonicalBaseAppearanceReferenced: true, incarnation: item.baseOriginal.incarnation, sources: references,
      scope: 'An original personalized full cybernetic chassis inspired by MGR body construction; canonical identity sources do not attest this invented costume.'},
    assetReview: {status: 'verified', independentArt: true,
      MGRDesignReviewed: policy.MGRDesignReviewed, fullCyberneticBodyReviewed: policy.fullCyberneticBodyReviewed, personalizedDesignReviewed: policy.personalizedDesignReviewed,
      independentPolicyReport: policyReviewFile, independentPolicyReportSHA256: policyReviewSHA256, reviewer: review.reviewer || 'world_gap_audit independent source and pair review', reviewedAt: '2026-12-10'},
    sprite: {uid: item.uid, name: item.name, game: item.game, incarnation: item.baseOriginal.incarnation,
      coverage: 'static-pose', displayHeight: item.displayHeight, baseFrameHeight: directions.right.bodyHeight,
      sourceFrameHeights: Object.fromEntries(Object.values(directions).map(view => [view.file, view.bodyHeight])),
      facing: 1, mirror: false, fallbackMissingActions: false, renderStyle: 'painted',
      costumeConcept: {schema: 'cqc.costume-design/1', artDirection: policy.artDirection, anatomy: policy.anatomy, cyberneticBody: policy.cyberneticBody, identityCodes: policy.identityCodes, sourceUID: item.uid, family: item.family, authoredKind: item.kind, originalDesign: true, canonicalAppearanceAttested: false,
        scope: 'Original personalized cybernetic body design; canonical identity and age preserved, no official costume or new incarnation claimed.'},
      review: {status: 'approved', reviewer: review.reviewer || 'world_gap_audit independent source and pair review', reviewedAt: '2026-12-10',
        sourceKind,
        checks: {identity: true, costume: true, equipment: true, anatomicalSides: true, singleFigure: true, transparentBackground: true},
        sources: references, archivedReferences, limits: signed.limits, fidelityStatus: 'closest_supported', absolute1to1Certified: false, nativeUHD: signed.nativeUHD === true,
        independentReport: reviewFile, independentReportSHA256: reviewSHA256, independentPolicyReport: policyReviewFile, independentPolicyReportSHA256: policyReviewSHA256, signedPairProjectionSHA256: signed.signedPairProjectionSHA256},
      actions: {idle: {fps: 0, loop: true, frames: [frame('right')]}},
      oppositeActions: {idle: {fps: 0, loop: true, frames: [frame('left')]}},
      nativeDirectionRegions: {schema: 'cqc.native-direction-regions/1', uid: item.uid,
        regions: ['right', 'left'].map((direction, index) => ({face: index ? -1 : 1, ...frame(direction)}))}
    }
  };
  additions.push({uid: item.uid, option});
  bindings.push({uid: item.uid, id, displayHeight: item.displayHeight, directions, independentPolicyReport: policyReviewFile, independentPolicyReportSHA256: policyReviewSHA256, policyIdentityCodes: policy.identityCodes, signedPairProjectionSHA256: signed.signedPairProjectionSHA256});
  evidence[pairKey] = {decision: 'approved', reason: 'REVIEWED_PAIR_AWAITING_NATIVE_INSTALLATION'};
}
if (!pendingOnly) {
  assert.equal(review.costumes.length, 20, 'The independent review must account for all requested UIDs');
  assert.ok(review.costumes.every(row => ['approved', 'hold'].includes(row.status)), 'Every requested pair needs an explicit approved/hold disposition');
  assert.deepEqual(review.costumes.map(key).sort(), planned.map(key).sort());
}
// Validate the whole signed dossier before making any candidate publicly reachable.
for (const {sourceFile, file, digest} of copies) {
  await mkdir(path.dirname(absolute('public/cqc/' + file)), {recursive: true});
  // Always replace the destination inode. Existing build/review views may
  // hardlink a previous public PNG; writing it in place would change them.
  const destination = absolute('public/cqc/' + file);
  const privateDirectory = await mkdtemp(destination + '.incoming-');
  try {
    const temporary = path.join(privateDirectory, 'native.png');
    await copyFile(absolute(sourceFile), temporary);
    assert.equal(sha(await readFile(temporary)), digest);
    await rename(temporary, destination);
    assert.equal(sha(await readFile(destination)), digest);
  } finally {await rm(privateDirectory, {recursive: true, force: true});}
}
const runtimeSource = `/* Independently reviewed original static cybernetic costumes. Original bodies remain untouched. */
(function (root) {
  'use strict';
  if (root.CQC_CYBORG20_COSTUMES_20261210) return;
  const planned = ${JSON.stringify(planned, null, 2)};
  const additions = ${JSON.stringify(additions, null, 2)};
  const evidence = ${JSON.stringify(evidence, null, 2)};
  const waiting = new Map(planned.filter(row => evidence[row.uid + ':' + row.id].decision !== 'hold').map(row => [row.uid + ':' + row.id, row]));
  const blocked = planned.filter(row => evidence[row.uid + ':' + row.id].decision === 'hold').map(row => Object.freeze({key: row.uid + ':' + row.id, reason: evidence[row.uid + ':' + row.id].reason}));
  const admitted = [], problems = new Map();
  function install() {
    const api = root.CQC_PASS19_COSTUMES, sprites = root.CQC_COMBAT_SPRITES;
    if (!api?.registerBatch || !sprites?.getEntry) return {accepted: admitted.length, pending: waiting.size, blocked: blocked.length};
    const available = [];
    for (const row of additions) {
      const key = row.uid + ':' + row.option.id;
      if (!waiting.has(key)) continue;
      if (!root.CQC_PASS19_COSTUME_REQUEST_DATA?.entries?.[row.uid] && !root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]) {problems.set(key, 'IDENTITY_NOT_REGISTERED'); continue;}
      if (root.CQC_COMBAT_COSTUME_CATALOG?.entries?.[row.uid]?.options?.some(option => option.id === row.option.id)) {problems.set(key, 'COSTUME_ID_COLLISION'); continue;}
      const original = sprites.getEntry(row.uid) || root.CQC_COMBAT_SPRITE_CATALOG?.entries?.[row.uid];
      if (original?.displayHeight !== row.option.sprite.displayHeight) {problems.set(key, 'ORIGINAL_STATURE_CHANGED_SINCE_REVIEW'); continue;}
      available.push(row);
    }
    if (available.length) {
      try {
        const result = api.registerBatch(available);
        if (result?.accepted !== available.length || result.rejected?.length) throw Error('Incomplete native registration');
        for (const row of available) {const key = row.uid + ':' + row.option.id; waiting.delete(key); problems.delete(key); admitted.push(key);}
      } catch (error) {
        for (const row of available) problems.set(row.uid + ':' + row.option.id, 'NATIVE_REGISTRATION_FAILED: ' + String(error?.message || error));
      }
    }
    return {accepted: admitted.length, pending: waiting.size, blocked: blocked.length};
  }
  root.CQC_CYBORG20_COSTUMES_20261210 = Object.freeze({version: 'cyborg20-static-costumes-20261210/1', coverage: 'static-pose',
    requested: planned.length, approved: additions.length, blocked: blocked.length, independentReportSHA256: ${JSON.stringify(reviewSHA256)}, independentPolicyReportSHA256: ${JSON.stringify(policyReviewSHA256)},
    get accepted() {return admitted.length;}, get keys() {return Object.freeze([...admitted]);},
    get pending() {return Object.freeze([...waiting.keys()]);}, get blockedReasons() {return Object.freeze([...blocked]);},
    get pendingReasons() {return Object.freeze([...waiting.keys()].map(key => Object.freeze({key, reason: problems.get(key) || evidence[key].reason})));}, install});
  install();
})(globalThis);
`;
await mkdir(absolute(dossier + 'admission'), {recursive: true});
await writeFile(absolute(script), runtimeSource);
await writeFile(absolute(dossier + 'admission/approved-options.json'), JSON.stringify(additions, null, 2) + '\n');
await writeFile(absolute(dossier + 'admission/reviewed-bindings.json'), JSON.stringify({schema: 'cqc.cyborg20-approved-bindings/1', reviewFile: reviewBytes ? reviewFile : null, reviewSHA256, policyReviewFile: policyReviewBytes ? policyReviewFile : null, policyReviewSHA256,
  baselineMain: selection.baselineMain, requested: 20, originalSourcePins: selection.rows.map(item => ({uid: item.uid, ...item.baseOriginal})),
  historicalGuardDispositions: selection.rows.filter(item => item.historicalGuardDisposition).map(item => ({uid: item.uid, disposition: item.historicalGuardDisposition})),
  approved: additions.length, blocked: Object.values(evidence).filter(row => row.decision === 'hold').length,
  pending: Object.values(evidence).filter(row => row.decision === 'pending').length, views: bindings.length * 2, costumes: bindings}, null, 2) + '\n');
console.log(JSON.stringify({script, approved: additions.length, pending: Object.values(evidence).filter(row => row.decision === 'pending').length,
  blocked: Object.values(evidence).filter(row => row.decision === 'hold').length, reviewSHA256}));
