import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const runtime = new URL('../public/cqc/', import.meta.url);
const definitions = [
  ['tts_rex_hangar', 'src/cqc-lot4-tts-rex-hangar-20261203.js']
];
async function load() {
  const context = vm.createContext({ module: { exports: {} } });
  vm.runInContext(await readFile(new URL('src/cqc-stage-layers.js', runtime), 'utf8'), context);
  for (const [, file] of definitions) {
    const source = await readFile(new URL(file, runtime), 'utf8');
    vm.runInContext(source, context);
    vm.runInContext(source, context);
  }
  return { context, engine: context.module.exports };
}

test('the Twin Snakes stage extension is idempotent and passes the real native-plane contract', async () => {
  const { context, engine } = await load();
  const stages = context.CQC_STAGE_LAYER_DATA.stages;
  assert.deepEqual(Array.from(stages, stage => stage.id), definitions.map(([id]) => id));
  for (const stage of stages) {
    assert.deepEqual(Array.from(engine.validateStage(stage)), []);
    assert.equal(stage.review.absolute1to1Certified, false);
    assert.equal(stage.geometry.collisionChange, false);
    assert.equal(stage.coreVisualDefinition.id, stage.id);
    assert.ok(['hangar', 'cave'].includes(stage.coreVisualDefinition.template));
    assert.ok(stage.targetCoreIDs.includes(stage.id));
    assert.ok(stage.targetEpisodeIDs.includes(stage.id));
  }
});

test('every delivered plane retains its exact native PNG and bounded source crop', async () => {
  const { context } = await load();
  for (const stage of context.CQC_STAGE_LAYER_DATA.stages) {
    for (const layer of stage.layers) {
      const image = await readFile(new URL(layer.file, runtime));
      assert.equal(createHash('sha256').update(image).digest('hex'), layer.sha256);
      assert.equal(image.readUInt32BE(16), layer.width);
      assert.equal(image.readUInt32BE(20), layer.height);
      const crop = layer.sourceRect || { x: 0, y: 0, width: layer.width, height: layer.height };
      assert.ok(crop.x >= 0 && crop.y >= 0);
      assert.ok(crop.x + crop.width <= layer.width && crop.y + crop.height <= layer.height);
      assert.ok(Math.abs(layer.rect.width / layer.rect.height - crop.width / crop.height) < 1e-8);
    }
  }
});

test('the declared Twin Snakes stage support remains at the fighter floor through camera and zoom', async () => {
  const { context, engine } = await load();
  for (const stage of context.CQC_STAGE_LAYER_DATA.stages) {
    const ground = stage.layers.find(layer => layer.role === 'ground');
    const crop = ground.sourceRect;
    const scale = ground.rect.height / crop.height;
    const support = ground.rect.y + (stage.registration.nativeGroundSourceY - crop.y) * scale;
    assert.ok(Math.abs(support - 568) < 1e-8);
    for (const camera of [-220, 0, 220]) {
      for (const zoom of [.9, 1, 1.15]) {
        const transform = engine.layerTransform(ground, { camera, zoom });
        assert.ok(Math.abs(transform.y + support * transform.scale - 568) < 1e-8);
        for (const layer of stage.layers) {
          const lens = engine.layerTransform(layer, { camera, zoom });
          const left = lens.x + layer.rect.x * lens.scale;
          const right = left + layer.rect.width * lens.scale;
          assert.ok(left <= 0 && right >= 1280, `${stage.id}/${layer.id}: camera must not reveal a side gap`);
          if (layer.role === 'architecture') {
            assert.ok(lens.y + layer.rect.y * lens.scale <= 0, `${stage.id}: ceiling must cover the viewport top`);
            assert.ok(lens.y + (layer.rect.y + layer.rect.height) * lens.scale >= 568, `${stage.id}: architecture must meet the floor or extend behind it`);
          }
        }
        assert.ok(transform.y + (ground.rect.y + ground.rect.height) * transform.scale >= 720);
      }
    }
    for (const layer of stage.layers.filter(layer => layer.phase === 'foreground')) {
      assert.ok(layer.rect.y >= 609);
      assert.equal(layer.motion?.yAmplitude || 0, 0);
    }
  }
});


test('new native arenas enter both stage lists idempotently and resolve their own art', async () => {
  const { context } = await load();
  vm.runInContext(await readFile(new URL('src/cqc-pass12-stage-bridge.js', runtime), 'utf8'), context);
  const bridge = context.module.exports.createAdapter({ catalog: context.CQC_STAGE_LAYER_DATA });
  const historical = { id: 'existing', name: 'Existing stage', template: 'hangar' };
  const core = [historical], versus = [];
  assert.equal(bridge.appendCoreStages(core), 1);
  assert.equal(bridge.appendCoreStages(core), 0);
  assert.equal(bridge.appendVersusStages(versus), 1);
  assert.equal(bridge.appendVersusStages(versus), 0);
  assert.equal(core[0], historical);
  for (const [id] of definitions) {
    assert.equal(bridge.resolve(id, 'core'), id);
    assert.equal(bridge.resolve(id, 'episode'), id);
    assert.equal(core.find(stage => stage.id === id).episodeId, 'twin');
  }
  core[1].name = 'Local copy';
  assert.notEqual(context.CQC_STAGE_LAYER_DATA.stages[0].coreVisualDefinition.name, 'Local copy');
});


test('the real registry keeps the GameCube fight separate from PS1 and MGS4 scenes', async () => {
  const { context, engine } = await load();
  vm.runInContext(await readFile(new URL('src/cqc-lot3-tower-hind-20261203.js', runtime), 'utf8'), context);
  vm.runInContext(await readFile(new URL('src/cqc-pass26-stage-registry.js', runtime), 'utf8'), context);
  const registry = context.module.exports.createRegistry({ catalog: context.CQC_STAGE_LAYER_DATA, validateStage: engine.validateStage });
  assert.equal(registry.resolve('tts_rex_hangar', { titleID: 'twin' })?.id, 'tts_rex_hangar');
  assert.equal(registry.resolve('tts_rex_hangar', { titleID: 'mgs1' }), null);
  assert.equal(registry.resolve('tts_rex_hangar', { titleID: 'mgs4' }), null);
  assert.equal(registry.resolve('mgs1_tower_hind', { titleID: 'twin' }), null);
  assert.equal(registry.resolve('mgs1_tower_hind', { titleID: 'mgs1' })?.id, 'mgs1_tower_hind');
  assert.equal(registry.titleForEpisode('TTS'), 'twin');
  assert.equal(registry.choose({ titleID: 'twin' })?.stageId, 'tts_rex_hangar');
});
