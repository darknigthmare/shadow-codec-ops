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
  assert.ok(html.indexOf('cqc-machines-signaux.js')>0&&
    html.indexOf('cqc-machines-signaux.js')<html.indexOf('cqc-pass18-machine-bridge.js'));
  await load('cqc-machines-signaux.js');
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
  return {box,bytes,contract,additions,parts,data,catalog,create,bridgeFactory};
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

test('Command poses reach a one-tick contact on both cameras while the supports and the axe grip stay seated',async()=>{
  const {box,parts,bridgeFactory}=await runtime('unified-versus-v055');
  const bridge=bridgeFactory({registry:{},reducedMotion:()=>true});
  const defs=parts.normalizeCatalog(box.CQC_MACHINE_PARTS_CATALOG);
  const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  const actors=[
    ['core__khamsin','chainsaw_axe_head'],['completion__mk2_mgs4','camera'],['completion__mk3_mgs4','camera'],
    ['completion__dwarf_gekko_mgs4','arm2_hand']
  ];
  for(const [uid,effector] of actors)for(const face of [-1,1]){
    const f={uid},id=bridge.physical(f,face),machine=defs.get(id);
    const rest=parts.pose(machine,bridge.inspectPlayablePose(f,face,1,{action:'idle'}));
    const supports=effector==='arm2_hand'?['arm0_hand','arm1_hand']:['near_foot','far_foot'];
    const contacts=new Set();
    for(const slot of slots){
      const label=uid+'/'+face+'/'+slot;
      const move=Object.freeze({slot,startup:12,active:1,recovery:18});
      const positions=[];
      for(const [attackPhase,phaseProgress] of [['startup',0],['startup',.5],['active',0],['recovery',.5],['recovery',1]]){
        const pose=bridge.inspectPlayablePose(f,face,1,Object.freeze({
          moveSlot:slot,versusMove:move,animationActive:true,attack:attackPhase==='active',attackPhase,phaseProgress
        }));
        assert.equal(pose.reducedMotion,true);
        const live=parts.pose(machine,pose);
        for(const support of supports){
          const a=rest.get(support).matrix,b=live.get(support).matrix;
          assert.ok(Math.hypot(a[4]-b[4],a[5]-b[5])<.01,label+' '+support);
        }
        if(uid==='core__khamsin')assert.ok(pose.pass28KhamsinGrip.reachable,label+' grip');
        const matrix=live.get(effector).matrix;
        if(attackPhase==='active'&&effector==='arm2_hand'){
          assert.ok(matrix[4]*face>0,label+' electrode reaches the opponent side');
        }
        positions.push(matrix.slice(4,6).map(v=>Math.round(v*100)).join('/'));
      }
      assert.equal(positions[0],positions.at(-1),label+' rest');
      assert.ok(new Set(positions).size>=3,label+' missing motion');
      contacts.add(positions[2]);
    }
    assert.equal(contacts.size,slots.length,uid+'/'+face+' repeated contact pose');
  }
});

test('Walking chassis brace before a single tick, release the weapon on axis and plant the supporting foot',async()=>{
  const {box,parts,bridgeFactory}=await runtime('unified-versus-v055');
  const bridge=bridgeFactory({registry:{},reducedMotion:()=>true});
  const defs=parts.normalizeCatalog(box.CQC_MACHINE_PARTS_CATALOG);
  const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  const subjects=['archive__dwalker','archive__walker_gear','archive__virgil_at9','completion__gekko_mgs4'];
  for(const uid of subjects)for(const face of [-1,1]){
    const f={uid},id=bridge.physical(f,face),machine=defs.get(id);
    const terminal=uid==='archive__virgil_at9',organic=uid==='completion__gekko_mgs4';
    const joints=terminal?['red_optic','top_cap']:['hull','gun'];
    const fixed=terminal?['pedestal','body']:['far_foot'];
    const foot=organic&&face===1?'near_foot_other':'near_foot';
    const rest=parts.pose(machine,bridge.inspectPlayablePose(f,face,1,{action:'idle'}));
    const unique=new Set();
    for(const slot of slots){
      const label=uid+'/'+face+'/'+slot;
      const projectile=!terminal&&(slot==='special'||!organic&&['specialDown','super'].includes(slot));
      const move=Object.freeze({slot,startup:24,active:1,recovery:30,kind:projectile?'projectile':'melee'});
      const frames=[['startup',0],['startup',.5],['active',0],['recovery',.1],['recovery',.75],['recovery',1]];
      const result=[];
      for(const [attackPhase,phaseProgress] of frames){
        const pose=bridge.inspectPlayablePose(f,face,1,Object.freeze({
          moveSlot:slot,versusMove:move,animationActive:true,attack:attackPhase==='active',attackPhase,phaseProgress
        }));
        const live=parts.pose(machine,pose);
        const diff=key=>{
          const a=rest.get(key).matrix,b=live.get(key).matrix;
          return [b[4]-a[4],b[5]-a[5]];
        };
        for(const pin of fixed)assert.ok(Math.hypot(...diff(pin))<.01,label+' '+pin+' '+diff(pin));
        if(!terminal){
          const [dx,dy]=diff(foot);
          if(projectile||['specialBack','utility'].includes(slot))
            assert.ok(Math.hypot(dx,dy)<.01,label+' '+foot+' '+diff(foot));
          assert.ok(dy<=.01&&dx*face>=-.01,label+' foot direction');
          if(slot==='low'&&attackPhase==='active')assert.ok(dx*face>=12&&dy<=-5,label+' sweep');
          if(projectile&&attackPhase==='active'){
            const c=pose.channels;
            assert.ok(Math.hypot(c.pass34LightRecoilX,c.pass34LightRecoilY)>2,label+' recoil');
          }
        }
        result.push(joints.flatMap(name=>Array.from(live.get(name).matrix,n=>Math.round(n*1000))).join('/'));
      }
      assert.equal(result[0],result.at(-1),label+' release');
      assert.ok(new Set(result).size>=4,label+' incomplete phases');
      unique.add(result[2]);
    }
    assert.equal(unique.size,slots.length,uid+'/'+face+' repeated contact');
  }
});

test('Each stationary projection and AI pod routes ten signals through its own indicators',async()=>{
  const {box,parts,bridgeFactory}=await runtime('unified-versus-v055');
  const bridge=bridgeFactory({registry:{},reducedMotion:()=>true});
  const defs=parts.normalizeCatalog(box.CQC_MACHINE_PARTS_CATALOG);
  const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  const rigs=[...defs.values()].filter(x=>/^patriot_.*_authored_vr$|_pod_pw2010$/.test(x.id));
  assert.equal(rigs.length,9);
  for(const rig of rigs){
    const pod=rig.id.endsWith('_pod_pw2010');
    const rest=parts.pose(rig);
    const rooted=pod?['lower_cap','casing']:['network_projection'];
    const uid=Object.keys(box.CQC_PASS18_MACHINE_DATA.playable).find(k=>bridge.physical(k,1)===rig.id);
    assert.ok(uid,rig.id);
    const images=new Set();
    for(const slot of slots){
      const step=(phase,t)=>{
        const state=bridge.inspectPlayablePose({uid},1,1,{
          moveSlot:slot,versusMove:{slot},animationActive:true,attackPhase:phase,phaseProgress:t
        });
        const pose=parts.pose(rig,state);
        for(const pin of rooted)assert.deepEqual(pose.get(pin).matrix,rest.get(pin).matrix,uid+' '+pin);
        if(pod)assert.ok(pose.get('top_cap').matrix[5]>=rest.get('top_cap').matrix[5]);
        const commands=[];
        const c=new Proxy({globalAlpha:1},{
          get(target,name){
            if(name in target)return target[name];
            return (...args)=>{commands.push([name,...args]);return {addColorStop(){}};};
          }
        });
        box.CQC_MACHINES_SIGNAUX.paint(c,rig,state,parts);
        return commands;
      };
      assert.equal(step('startup',0).length,0);
      assert.equal(step('recovery',1).length,0);
      const image=step('active',0);
      assert.ok(image.length>=10);
      assert.notDeepEqual(image,step('startup',.55));
      assert.deepEqual(image,step('active',0));
      images.add(JSON.stringify(image));
    }
    assert.equal(images.size,10,uid);
    const disabled={animationActive:true,versusMove:{},attackPhase:'active',moveSlot:'special',flags:{part0Destroyed:true}};
    assert.equal(box.CQC_MACHINES_SIGNAUX.prepare(rig.id,disabled),disabled);
  }
});

test('Late rigs keep the other foot down, fold both Tripods and separate missile and gun recoil',async()=>{
  const {box,parts,bridgeFactory}=await runtime('unified-versus-v055');
  const bridge=bridgeFactory({registry:{},reducedMotion:()=>true});
  const defs=parts.normalizeCatalog(box.CQC_MACHINE_PARTS_CATALOG);
  const slots=['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility'];
  const actors=['gekko_suicide_mgs4','gekko_missile_mgs4','gekko_mgr',
    'dwarf_gekko_humanoid_mgr','dwarf_gekko_trenchcoat_mgs4','hammerhead_mgr'];
  for(const name of actors)for(const face of [-1,1]){
    const actor={uid:'pass19__'+name},id=bridge.physical(actor,face),machine=defs.get(id);
    const air=name==='hammerhead_mgr',duo=name.startsWith('dwarf'),coat=name.includes('trenchcoat');
    const rest=parts.pose(machine,bridge.inspectPlayablePose(actor,face,1,{action:'idle'}));
    const unique=new Set();
    for(const slot of slots){
      const label=id+'/'+slot;
      const gun=air&&slot==='special'||name==='gekko_mgr'&&slot==='specialForward';
      const missile=air&&slot==='specialDown'||name.includes('missile')&&slot==='special';
      const move=Object.freeze({slot,startup:12,active:1,recovery:18,kind:gun||missile?'projectile':'melee'});
      const check=(attackPhase,phaseProgress,reducedMotion=true)=>{
        const request=Object.freeze({moveSlot:slot,versusMove:move,animationActive:true,attack:attackPhase==='active',
          attackPhase,phaseProgress,reducedMotion,flags:Object.freeze({})});
        const pose=bridge.inspectPlayablePose(actor,face,1,request);
        const live=parts.pose(machine,pose),at=attackPhase==='active';
        if(!air&&!coat)for(const key of duo||missile||gun?['near_foot','far_foot']:['far_foot']){
          const a=rest.get(key).matrix,b=live.get(key).matrix;
          assert.ok(Math.hypot(a[4]-b[4],a[5]-b[5])<.01,label+' '+key);
        }
        if(duo&&at&&slot==='light'){
          const hand=coat?'far_hand':'near_hand';
          assert.ok((live.get(hand).matrix[4]-rest.get(hand).matrix[4])*face>65,label+' palm');
        }
        if(coat){
          const open=at&&['throw','special','super'].includes(slot);
          assert.equal(live.get('coat_open').visible,open,label+' open');
          assert.equal(live.get('coat').visible,!open,label+' concealed');
        }
        if(at&&(missile||gun)){
          const c=pose.channels,k=air?'pass34HammerheadRecoil':'pass34LightRecoil';
          assert.equal(Math.hypot(c[k+'X'],c[k+'Y'])>2,gun,label+' barrel');
        }
        const keys=air?['near_canard','gun']:duo?['near_hand','far_hand','lower_unit']:['near_foot','hull','optic'];
        return keys.flatMap(k=>Array.from(live.get(k).matrix,n=>Math.round(n*1000))).join('/');
      };
      const neutral=check('startup',0),start=check('startup',.45),impact=check('active',0),end=check('recovery',1);
      assert.equal(neutral,end,label+' return');
      assert.equal(new Set([neutral,start,impact]).size,3,label+' ease');
      unique.add(impact);
    }
    assert.equal(unique.size,slots.length,id+' contacts');
  }
});
