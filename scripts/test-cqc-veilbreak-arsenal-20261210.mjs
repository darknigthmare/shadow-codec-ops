import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const repo = new URL('../', import.meta.url);
const read = async file => JSON.parse(await readFile(new URL(file, repo), 'utf8'));
const data = await read('public/cqc/data/veilbreak-content.json');
const field = 'docs/cqc-reprise/2026-12-12/field/';
const collections = await Promise.all(['gala','chassis','retro','derive','revenant'].map(name => read(field + name + '/admission.json')));
const fieldCostumes = new Set(collections.flatMap(batch => batch.assets.map(a => a.id)));
const fieldPortraits = new Map((await read(field + 'portraits/admission.json')).assets.map(a => [a.actorId, a.path]));
const effects = await read('docs/cqc-reprise/2026-12-12/projectiles/veilbreak-flight-effects.json');
const portraits = await read('docs/cqc-reprise/2026-12-12/portraits/admission.json');
const manifest = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-image-manifest.json');
const historical = await read('docs/cqc-reprise/pass74/veilbreak/image-manifest.json');
const admission = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-art-admission.json');
const reviews = await read('docs/cqc-reprise/2026-12-10/qa/veilbreak-art-review.json');
const ledger = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-generation-ledger.json');
const definitions = new Map([...data.props, ...data.projectiles].map(row => [row.id, row]));
const digest = value => createHash('sha256').update(value).digest('hex');

test('new native object admission preserves the existing actor, stage, campaign and VFX definitions', async () => {
  const baseline = await read('docs/cqc-reprise/2026-12-10/world/veilbreak-gameplay-baseline.json');
  assert.equal(fieldCostumes.size, 50);
  assert.equal(fieldPortraits.size, 40);
  for (const [key, record] of Object.entries(baseline.lists)) {
    const list = structuredClone(data[key]);
    // Remove only the separately verified cosmetic and layer admissions before comparing historical bytes.
    if (key === 'fighters') for (const actor of list) {
      actor.costumes = actor.costumes.filter(outfit => !fieldCostumes.has(outfit.id));
      for (const outfit of actor.costumes) {
        outfit.sprite = null;
        outfit.artStatus = 'missing';
        delete outfit.pivot;
        delete outfit.bounds;
      }
      for (const scene of [...actor.story.intro, ...actor.story.ending]) scene.imageAsset = null;
      for (const scene of actor.neutralisations) {
        assert.equal(scene.status, 'illustrated_victory_sequence');
        assert.ok(scene.imageAsset);
        delete scene.imageAsset;
        scene.status = 'concept_animation_and_controller_pending';
      }
      actor.portrait = null;
      actor.assetRequirements.find(a => a.id === actor.id + '_portrait').status = 'missing';
      const jump = actor.assetRequirements.find(a => a.id === actor.id + '_jump');
      assert.equal(jump.status, 'illustrated');
      assert.equal(jump.poses, 'battle-elevation.js');
      jump.status = 'missing';
      delete jump.poses;
      assert.equal(jump.motion, 'battle-mobility.js');
      delete jump.motion;
      for (const pose of ['taunt', 'victory']) {
        const art = actor.assetRequirements.find(a => a.id === actor.id + '_' + pose);
        assert.equal(art.status, 'illustrated');
        assert.equal(art.poses, 'battle-signs.js');
        assert.equal(art.animation, 'battle-cadence.js');
        art.status = 'missing';
        delete art.poses;
        delete art.animation;
      }
    }
    if (key === 'enemies' || key === 'bosses') for (const actor of list) {
      assert.equal(actor.portrait, fieldPortraits.get(actor.id));
      actor.portrait = null;
    }
    if (key === 'stages') for (const stage of list) {
      delete stage.musicTrack;
      stage.audioStatus = 'missing';
      stage.musicBrief = stage.musicBrief.replace(/Ligne de flottaison · .+$/, 'Composition originale à produire.');
      stage.parallaxStatus = 'planned_separate_layers_missing';
      delete stage.layerOrder;
      for (const plane of stage.layers) {
        plane.asset = null;
        plane.status = 'missing';
        delete plane.render;
      }
    }
    assert.equal(digest(JSON.stringify(list)), record.sha256, key);
  }
  assert.equal(data.canonical, false);
  assert.equal(admission.newImages.length, 8);
  assert.equal(data.production.reconciliation20261210.currentNativeImages, 107);
  assert.equal(manifest.assets.filter(row => ['projectiles', 'props'].includes(row.category)).length, 37);
  assert.equal(manifest.missing.length, 3);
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

test('three twice-refused physical concepts keep their original history, separate from flight effects', () => {
  const expected = ['vb_proj_drone_round', 'vb_proj_pdw_round', 'vb_proj_piledriver_round'];
  assert.deepEqual(manifest.missing.map(row => row.id).sort(), expected);
  assert.deepEqual([...data.production.arsenalAssets.unavailableObjectConceptIds].sort(), expected);
  for (const id of expected) {
    const concept = definitions.get(id).objectConcept;
    assert.equal(concept.artStatus, 'generation_blocked_no_asset');
    assert.equal(concept.generationResult.imageReturned, false);
    assert.deepEqual(concept.generationResult.attempts, manifest.missing.find(row => row.id === id).attempts);
    const attempts = ledger.attempts.filter(row => row.id === id);
    assert.equal(attempts.length, 2);
    assert.ok(attempts.every(row => row.result === 'provider_refused_no_image' && row.requestId));
    assert.equal(manifest.assets.some(row => row.id === id), false);
  }
  assert.deepEqual(ledger.counts, {requests:16, successes:8, providerRefusals:8, unresolvedAssets:3});
});

test('all 40 arsenal entries have distinct illustrations, including three original in-flight effects', async () => {
  const {arsenalAssets: arsenal, generatedArtCounts: counts} = data.production;
  assert.equal(data.production.artEvidenceSource, 'docs/cqc-reprise/2026-12-12/projectiles/veilbreak-flight-effects.json');
  assert.equal(arsenal.actualImages, data.production.artEvidenceSource);
  assert.equal(effects.baseManifest, 'docs/cqc-reprise/2026-12-10/world/veilbreak-image-manifest.json');
  assert.equal(digest(await readFile(new URL(effects.baseManifest, repo))), effects.baseManifestSha256);
  assert.equal(definitions.size, 40);
  assert.equal(arsenal.generatedImages, definitions.size);
  assert.equal(arsenal.missingImages, 0);
  assert.equal(arsenal.isolatedObjects, 37);
  assert.equal(arsenal.flightEffects, 3);
  assert.equal(counts.projectiles, 20);
  assert.equal(counts.total, 120 + counts.alternativeCostumes + counts.parallaxLayers + counts.dossierEmblems + counts.storyScenes + counts.rigParts + fieldPortraits.size + counts.victoryScenes + counts.servicePoseSheets + counts.outfitPoseSheets + counts.walkSheets + counts.defenseSheets + counts.lowSheets + counts.attitudeSheets+counts.jumpSheets+counts.impulseSheets);
  const all = [...manifest.assets, ...effects.assets, ...portraits.assets];
  assert.equal(new Set(all.map(row => row.id)).size, 120);
  const byId = new Map(all.map(row => [row.id, row]));
  const images = new Set();
  for (const [id, entry] of definitions) {
    const image = byId.get(id);
    assert.equal('public/cqc/' + entry.asset, image.path, id);
    assert.equal(digest(await readFile(new URL(image.path, repo))), image.sha256, id);
    images.add(image.sha256);
  }
  assert.equal(images.size, 40);
});

test('all ten illustrated agents retain their source sprite and a separate native portrait at delivery size', async () => {
  const entries = new Map(portraits.assets.map(item => [item.actorId, item]));
  assert.equal(entries.size, 10);
  assert.equal(data.production.generatedArtCounts.portraits, entries.size + fieldPortraits.size);
  assert.equal(new Set(portraits.assets.map(item => item.sha256)).size, entries.size);
  for (const actor of data.fighters) {
    const entry = entries.get(actor.id);
    assert.equal(entry.id, actor.id + '_portrait');
    assert.equal(actor.assetRequirements.find(a => a.id === entry.id).status, 'illustrated');
    assert.equal(actor.portrait, entry.path);
    assert.equal(actor.sprite, entry.reference);
    assert.equal(digest(await readFile(new URL('public/cqc/' + actor.sprite, repo))), entry.referenceSha256);
    const native = await readFile(new URL(entry.sourcePath, repo));
    const web = await readFile(new URL('public/cqc/' + actor.portrait, repo));
    assert.equal(digest(native), entry.nativeSHA256);
    assert.equal(digest(web), entry.sha256);
    assert.equal(web.toString('ascii', 8, 16), 'WEBPVP8 ');
    const dimensions = [native.readUInt32BE(16), native.readUInt32BE(20)];
    assert.deepEqual(dimensions, [entry.width, entry.height]);
    assert.deepEqual([web.readUInt16LE(26) & 0x3fff, web.readUInt16LE(28) & 0x3fff], dimensions);
    assert.ok(web.length < native.length);
  }
});

test('native transparent flight effects match the eight existing special and super slots', async () => {
  const profiles = [...data.fighters, ...data.enemies, ...data.bosses];
  assert.deepEqual(effects.assets.map(row => row.id).sort(), manifest.missing.map(row => row.id).sort());
  let slots = 0;
  for (const row of effects.assets) {
    const def = definitions.get(row.id);
    const png = await readFile(new URL(row.path, repo));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.equal(png[25], 6, 'RGBA PNG');
    assert.equal(png.length, row.bytes);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [row.width, row.height]);
    assert.deepEqual(def.generationResult.nativeDimensions, [row.width, row.height]);
    assert.equal(def.generationResult.sha256, row.sha256);
    assert.equal(def.visualBrief, row.sourceBrief);
    assert.equal(def.artStatus, 'generated_flight_effect');
    assert.equal(def.orientation, 'right');
    assert.ok(def.trailSeparate && def.impactSeparate && !def.canonical);
    for (const ownerId of def.owner_ids) {
      const {moves} = profiles.find(p => p.id === ownerId).combat;
      for (const key of ['special', 'super']) {
        assert.equal(moves[key].kind, 'projectile');
        assert.equal(moves[key].asset_id, row.id);
        slots++;
      }
    }
  }
  assert.equal(slots, 8);
});
