import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const repo = new URL('../', import.meta.url);
const read = async file => JSON.parse(await readFile(new URL(file, repo), 'utf8'));
const data = await read('public/cqc/data/veilbreak-content.json');
const manifest = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-image-manifest.json');
const historical = await read('docs/cqc-reprise/pass74/veilbreak/image-manifest.json');
const admission = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-art-admission.json');
const reviews = await read('docs/cqc-reprise/2026-12-10/qa/veilbreak-art-review.json');
const ledger = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-generation-ledger.json');
const definitions = new Map([...data.props, ...data.projectiles].map(row => [row.id, row]));
const digest = value => createHash('sha256').update(value).digest('hex');

test('new native object admission preserves the existing actor, stage, campaign and VFX definitions', async () => {
  const baseline = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-gameplay-baseline.json');
  for (const [key, record] of Object.entries(baseline.lists)) {
    assert.equal(digest(JSON.stringify(data[key])), record.sha256, key);
  }
  assert.equal(data.canonical, false);
  assert.equal(admission.newImages.length, 8);
  assert.equal(data.production.generatedArtCounts.total, 107);
  assert.equal(data.production.arsenalAssets.generatedImages, 37);
  assert.equal(data.production.arsenalAssets.missingImages, 3);
});

test('eight new isolated PNGs keep the reviewed native hashes, dimensions and explicit data links', async () => {
  const reviewed = new Map(reviews.items.map(row => [row.id, row]));
  for (const row of admission.newImages) {
    const proof = reviewed.get(row.id);
    assert.equal(proof?.verdict, 'accepted_closest');
    assert.equal(proof.sha256, row.sha256);
    const bytes = await readFile(new URL(row.path, repo));
    assert.equal(digest(bytes), row.sha256, row.id);
    assert.equal(bytes.readUInt32BE(0), 0x89504e47);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [row.width, row.height]);
    assert.equal(definitions.get(row.id)?.asset, row.path.replace(/^public\/cqc\//, ''));
    assert.equal(definitions.get(row.id)?.artStatus, 'generated_isolated_object');
    assert.equal(row.sourcePixelsChanged, false);
    assert.equal(row.nativeUHD, false);
  }
  const publishedStates = data.props.flatMap(row => row.states.filter(state => state.asset).map(state => row.id + ':' + state.name));
  assert.deepEqual(publishedStates.sort(), ['vb_prop_ceramic_plate:intacte', 'vb_prop_floor_clamp:armée']);
});

test('all 99 previously delivered native images remain byte-identical and the current manifest has no duplicates', async () => {
  const current = new Map(manifest.assets.map(row => [row.id, row]));
  assert.equal(current.size, 107);
  for (const row of historical.assets) {
    const bytes = await readFile(new URL(row.path, repo));
    assert.equal(digest(bytes), row.sha256, row.id);
    assert.equal(current.get(row.id)?.sha256, row.sha256);
  }
});

test('three twice-refused objects remain unavailable and are never substituted by another illustration', () => {
  const expected = ['vb_proj_drone_round', 'vb_proj_pdw_round', 'vb_proj_piledriver_round'];
  assert.deepEqual(manifest.missing.map(row => row.id).sort(), expected);
  for (const id of expected) {
    assert.equal(definitions.get(id).asset, null);
    assert.equal(definitions.get(id).artStatus, 'generation_blocked_no_asset');
    const attempts = ledger.attempts.filter(row => row.id === id);
    assert.equal(attempts.length, 2);
    assert.ok(attempts.every(row => row.result === 'provider_refused_no_image' && row.requestId));
    assert.equal(manifest.assets.some(row => row.id === id), false);
  }
  assert.deepEqual(ledger.counts, {requests:16, successes:8, providerRefusals:8, unresolvedAssets:3});
});
