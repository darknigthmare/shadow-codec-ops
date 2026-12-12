import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';

const root = new URL('../public/cqc/', import.meta.url);
const read = file => readFile(new URL(file, root));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const copy = obj => JSON.parse(JSON.stringify(obj));
const adapterFile = 'cqc-pass21-native-machine-costume-adapter.js';
const registrationFile = 'cqc-pass21-native-machine-costume-registration.js';

// Load the real catalog and patches in each module's order. Core builds a
// preliminary catalog before appending the P18 cameras and installing again.
async function runtime(moduleName) {
  const box = vm.createContext({console, crypto, URL, TextEncoder, TextDecoder, Uint8Array,
    AbortController, setTimeout, clearTimeout, queueMicrotask});
  box.window = box;
  async function load(file) {
    vm.runInContext(String(await read('src/'+file)), box, {filename:file});
  }
  async function factory(file) {
    box.module = {exports:{}};
    await load(file);
    const api = box.module.exports;
    delete box.module;
    return api;
  }
  const html = String(await read('modules/'+moduleName+'.html'));
  let installing = false;
  for (const [,file] of html.matchAll(/<script [^>]*src="\.\.\/src\/([^"]+)"/g)) {
    if (file==='cqc-pass18-machine-bridge.js') break;
    if (file==='cqc-machine-parts-renderer-v1.js' || file==='cqc-pass18-machine-catalog.js') installing=true;
    if (!installing) continue;
    await load(file);
    if (file==='cqc-pass28-rig-install.js') installing=false;
  }
  const bridgeFactory = (await factory('cqc-pass18-machine-bridge.js')).createBridge;
  const adapter = await factory(adapterFile);
  const pins = (await factory(registrationFile)).sourcePins;
  async function pinned(pin) {
    const bytes = await read(pin.path);
    assert.equal(bytes.length,pin.bytes);
    assert.equal(sha(bytes),pin.sha256);
    return bytes;
  }
  const bytes = await pinned(pins.contract);
  const contract = JSON.parse(bytes);
  const additions = await Promise.all(pins.descriptors.map(async pin=>JSON.parse(await pinned(pin))));
  const live = box.CQC_MACHINE_PARTS_CATALOG;
  const parts = box.CQC_MACHINE_PARTS;
  const data = box.CQC_PASS18_MACHINE_DATA;
  const catalog = {schema:live.schema,machines:live.machines.filter(m=>
    contract.rows.some(r=>r.sourceRigCameras.some(c=>c.id===m.id)))};
  assert.equal(catalog.machines.length,3);
  const create = (override={}) => adapter.create({
    catalog, data, parts, bridgeFactory, sourceContractBytes:bytes, ...override,
    // Source bytes are real. Chromium separately verifies decoding and drawing.
    rendererOptions:{resolveURL:file=>file, fetch:async file=>new Response(await read(file)),
      decode:async bytes=>{const b=Buffer.from(bytes);return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};}}
  });
  return {box,bytes,contract,additions,parts,data,catalog,create};
}

for (const name of ['core-v032','unified-versus-v055']) {
  test(name+' verifies P21 sources, parented rigs, attachment sockets and destruction poses', async()=>{
    const {box,contract,parts,catalog,create,additions} = await runtime(name);
    const original = JSON.stringify(catalog);
    const registry = await create();
    try {
      const result = await registry.registerBatch(additions);
      assert.equal(result.accepted,2);
      assert.equal(result.simulationMutation,false);
      assert.equal(result.verifiedNativeSourcePins.length,7);
      const defs = parts.normalizeCatalog(catalog);
      const geometry = box.CQC_PASS28_MACHINE_GEOMETRY;
      let joints=0, inherited=0, retro=0;
      for (const {uid,option} of additions) {
        const actor = {uid,costume:option.id};
        assert.ok(registry.ownsOption(uid,option));
        const row = contract.rows.find(r=>r.uid===uid);
        assert.equal(row.originalDisplayHeight,uid==='completion__mk2_mgs4'?155:133);
        for (const camera of option.machineParts.cameras) {
          const {sourceRigID:id,face,bindings} = camera;
          const machine = defs.get(id);
          assert.equal(registry.ready(actor,face),true);
          assert.deepEqual(copy(registry.bounds(actor,face)),row.sourceRigCameras.find(c=>c.face===face).nativeBounds);
          const poses = [
            {}, {action:'walk',channels:{nearSwing:12,farSwing:-12,nearKnee:-6,cameraSweep:10,arm1Bend:-10}},
            {action:'light',phaseProgress:.5}, {action:'special',phaseProgress:.5}, {action:'service'},
            {action:'dead',channels:{collapse:1}},
            ...[0,1,2].map(n=>({flags:{['part'+n+'Destroyed']:true},channels:{['destroy'+n+'Frames']:23}}))
          ];
          for (const [i,pose] of poses.entries()) {
            const state = box.CQC_PASS28_RIG_SETUP.presentationPose(id,{origin:[0,0],channels:{},flags:{},...pose});
            const expected = parts.pose(machine,state);
            const actual = registry.inspectPose(actor,face,state);
            assert.equal(actual.size,expected.size);
            for (const binding of bindings) {
              const partId = binding.partID;
              const a = actual.get(partId), b = expected.get(partId);
              assert.deepEqual(a.matrix,b.matrix,partId);
              assert.equal(a.visible,b.visible);
              assert.equal(a.opacity,b.opacity);
              if (binding.retainSource || (partId==='hull' && face===-1 && state.flags.pass30MkService)) {
                assert.deepEqual(a,b,partId);
                if (!i) inherited++;
                continue;
              }
              if (!i) retro++;
              assert.equal(a.source,binding.source);
              if (i>=5) continue; // detached pieces are intentionally no longer pinned
              const child = machine.parts.find(p=>p.parent===partId);
              const g = binding.geometryReview;
              const distal = g.nativeDistalXY || g.nativeDistalOrPalmXY;
              if (!child || !distal) continue;
              const endpoint = geometry.point(a,a.rect,distal);
              const matrix = actual.get(child.id).matrix;
              assert.ok(Math.hypot(endpoint.x-matrix[4],endpoint.y-matrix[5])<1e-8, id+'/'+partId);
              if (!i) joints++;
            }
          }
        }
      }
      assert.deepEqual({joints,inherited,retro},{joints:22,inherited:9,retro:42});
      assert.equal(JSON.stringify(catalog),original);
    } finally {registry.dispose();}
  });
}

test('P21 rejects stale source rigs, state, swapped textures and undeclared inheritance atomically', async()=>{
  const {create,bytes,catalog,data,additions} = await runtime('unified-versus-v055');
  await assert.rejects(create({sourceContractBytes:Buffer.concat([bytes,Buffer.from(' ')])}),/contract SHA256 differs/);
  const id='mk2_mgs4_ps3_2008';
  const drift = copy(catalog);
  drift.machines.find(m=>m.id===id).parts.find(p=>p.id==='camera').offset[0]++;
  const state = copy(data);
  state.states[id].damageTargets.hull++;
  const samples = [
    [{catalog:drift},null,/live source rig differs/],
    [{data:state},null,/live source state differs/],
    [{},c=>c.bindings.pop(),/part coverage/],
    [{},c=>c.bindings.find(b=>b.partID==='hull').source='atlas',/invalid costume source/],
    [{},c=>c.bindings.find(b=>b.partID==='hull').variants[0].when='unrelated',/source variant changed/],
    [{},c=>c.bindings.find(b=>b.retainSource).pivot=[0,0],/source attachment changed/],
    [{},c=>c.bindings.find(b=>b.partID==='camera').parent='hull',/changes source skeleton/],
    [{},c=>c.sources[0].sha256='0'.repeat(64),/source SHA256 differs/]
  ];
  for (const [override,mutate,error] of samples) {
    const next = await create(override), batch=copy(additions);
    const mk = batch.find(row=>row.uid==='completion__mk2_mgs4');
    mutate?.(mk.option.machineParts.cameras.find(c=>c.face===-1));
    try {
      await assert.rejects(next.registerBatch(batch),error);
      assert.equal(next.status().ownedCostumes.length,0);
    } finally {next.dispose();}
  }
});
