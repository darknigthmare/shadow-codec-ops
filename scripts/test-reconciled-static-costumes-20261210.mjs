import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';
const runtime = new URL('../public/cqc/',import.meta.url);
const source = await readFile(new URL('src/cqc-reconciled-static-costumes-20261210.js',runtime),'utf8');
const bytes = await readFile(new URL('data/costume-archives-p50-20261210.json',runtime));
const manifest = JSON.parse(bytes);
function create(overrides = {}) {
  const registered = [];
  const baseCatalog = {schema:'cqc.combat-costumes/1',entries:{sentinel:{options:[{id:'original'},{id:'same-period-reviewed'}]}}};
  const root = vm.createContext({URL,TextDecoder,Blob,crypto:webcrypto,console,CQC_COMBAT_COSTUME_CATALOG:baseCatalog,CQC_PASS19_COSTUMES:{registerBatch:items => {registered.push(items);throw Error('Historical viewer must not admit costumes');}},...overrides});
  vm.runInContext(source,root);
  return {root,api:root.CQC_RECONCILED_STATIC_COSTUMES_20261210,registered,baseCatalog};
}

test('all 3369 historical dossiers retain one authored direction and cannot alter the combat wardrobe', () => {
  const {root,api,registered,baseCatalog} = create();
  assert.equal(createHash('sha256').update(bytes).digest('hex'),api.catalogPin.sha256);
  const result = api.normalizeManifest(manifest);
  assert.equal(result.entries.length,3369);
  assert.equal(result.entries.filter(row=>row.generationGuard).length,11);
  for(const entry of result.entries) {
    assert.equal(entry.combatSelectable,false);
    assert.deepEqual(Array.from(entry.availableDirections),['right']);
    if(entry.generationGuard) assert.equal(api.sourceURL(entry),null);
  }
  assert.equal(api.combatOptionsAdded,0);
  assert.deepEqual(registered,[]);
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG,baseCatalog);
  assert.equal(result.entries.find(row=>row.uid==='archive__xof_hospital_1984').uid,'archive__xof_hospital_1984');
  assert.equal(result.entries.find(row=>row.uid==='oc__parallaxe').uid,'oc__parallaxe');
});

test('source loading accepts pinned repository PNG only and preserves guard failures', () => {
  const {api} = create();
  const entry = manifest.entries.find(row=>row.source?.immutableURL&&!row.generationGuard);
  assert.match(api.sourceURL(entry),/^https:\/\/raw\.githubusercontent\.com\/darknigthmare\/shadow-codec-ops\/[a-f0-9]{40}\//);
  for(const url of ['https://evil.example/pose.png','https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/main/pose.png','http://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+ 'a'.repeat(40)+'/pose.png']) {
    assert.throws(()=>api.sourceURL({...entry,source:{...entry.source,immutableURL:url}}),/non épinglée/);
  }
  const guarded = manifest.entries.find(row=>row.generationGuard&&row.source);
  assert.equal(api.sourceURL(guarded),null);
  assert.throws(()=>api.normalizeManifest({...manifest,entries:[{...entry,facing:'left'}]}),/Orientation/);
  assert.throws(()=>api.normalizeManifest({...manifest,entries:[entry,entry]}),/double/);
  assert.throws(()=>api.normalizeManifest({...manifest,entries:[{...entry,frame:{...entry.frame,rect:[0,0,entry.source.width+1,2]}}]}),/hors/);
});

test('metadata is fetched on demand, checked by SHA and reused without background costume registration',async () => {
  let requests = 0;
  const {api,registered} = create({fetch:async url => {requests++;assert.match(url,/manifest\.json$/);return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};}});
  assert.equal(requests,0);
  const [a,b] = await Promise.all([api.load(),api.load()]);
  assert.equal(a,b);assert.equal(requests,1);assert.equal(a.entries.length,3369);assert.deepEqual(registered,[]);
  const bad = create({fetch:async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([0,1,2]).buffer})});
  await assert.rejects(bad.api.load(),/empreinte/);
});

test('filters and placement preserve incarnation identity and the native ground datum',()=> {
  const {api} = create();const rows = api.normalizeManifest(manifest).entries;
  const selected = api.filter(rows,{uid:'core__snake_pw',origin:'official',query:'navy blue'});
  assert.equal(selected.length,1);assert.equal(selected[0].costumeId,'official--jungle-fatigues-navy-blue');
  const {frame} = selected[0],p = api.placement(frame,260,300);
  assert.ok(Math.abs(p.y+frame.pivot[1]*frame.rect[3]*p.scale-282)<1e-8);
  assert.ok(Math.abs(p.x+frame.pivot[0]*frame.rect[2]*p.scale-130)<1e-8);
});

test('sixteen concurrent paints retain bitmap leases beyond the twelve-entry cache eviction',async()=> {
  const buffers = new Map(),bitmaps = [];
  const rows = Array.from({length:16},(_,index)=> {
    const data = new Uint8Array([index]);const sha = createHash('sha256').update(data).digest('hex');
    const url = 'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+'a'.repeat(40)+'/pose'+index+'.png';buffers.set(url,data.buffer);
    return {uid:'core__snake_pw',costumeId:'test-'+index,facing:'right',family:'canonical',source:{immutableURL:url,verified:true,sha256:sha,width:1,height:1},frame:{rect:[0,0,1,1],pivot:[.5,1]}};
  });
  const {api} = create({devicePixelRatio:1,fetch:async url=>({ok:true,arrayBuffer:async()=>buffers.get(url)}),createImageBitmap:async()=> {await Promise.resolve();const bitmap={width:1,height:1,closed:false,close(){this.closed=true;}};bitmaps.push(bitmap);return bitmap;}});
  let draws=0;
  const canvas=()=>({clientWidth:100,clientHeight:100,getContext:()=>({setTransform(){},clearRect(){},save(){},translate(){},scale(){},restore(){},drawImage(bitmap){assert.equal(bitmap.closed,false);draws++;}})});
  assert.ok((await Promise.all(rows.map(row=>api.paint(canvas(),row)))).every(Boolean));
  assert.equal(draws,16);assert.equal(bitmaps.filter(bitmap=>bitmap.closed).length,4);
});

test('a late archive portrait cannot overwrite a more recently opened costume detail',async()=> {
  for(const fails of [false,true]){
    let releaseFirst;const draws=[];
    const rows=[0,1].map(index=>{const data=new Uint8Array([index]);return{source:{immutableURL:'https://raw.githubusercontent.com/darknigthmare/shadow-codec-ops/'+'a'.repeat(40)+'/detail'+index+'.png',verified:true,sha256:createHash('sha256').update(data).digest('hex'),width:1,height:1},frame:{rect:[0,0,1,1],pivot:[.5,1]},family:'canonical',data};});
    const response=index=>({ok:!(index===0&&fails),arrayBuffer:async()=>rows[index].data.buffer});
    const {api}=create({fetch:url=>url.endsWith('detail0.png')?new Promise(resolve=>{releaseFirst=()=>resolve(response(0));}):Promise.resolve(response(1)),createImageBitmap:async blob=>({id:new Uint8Array(await blob.arrayBuffer())[0],width:1,height:1,close(){}})});
    const canvas={clientWidth:100,clientHeight:100,getContext:()=>({setTransform(){},clearRect(){},save(){},translate(){},scale(){},restore(){},drawImage(bitmap){draws.push(bitmap.id);}})};
    const older=api.paint(canvas,rows[0]);assert.equal(await api.paint(canvas,rows[1]),true);releaseFirst();
    assert.equal(await older,false);assert.deepEqual(draws,[1]);
  }
});

async function combatRuntime(existingAlias=false) {
  const root=vm.createContext({URL,TextDecoder,Blob,crypto:webcrypto,console,setTimeout,clearTimeout});
  for(const file of ['src/cqc-sprite-catalog.js','src/cqc-sprite-renderer.js','src/cqc-pass17-costumes.js','src/cqc-pass19-costume-request-data.js','src/cqc-pass19-costumes.js','src/cqc-pass21-wardrobe-policy.js','src/cqc-parallaxe-static-costumes.js','src/cqc-missing-static-costumes-20261203.js','src/cqc-lot3-static-costumes-20261203.js','src/cqc-lot4-static-costumes-20261203.js']) vm.runInContext(await readFile(new URL(file,runtime),'utf8'),root,{filename:file});
  root.CQC_PASS21_WARDROBE_POLICY.install();
  root.CQC_COMBAT_SPRITES.configure(root.CQC_COMBAT_SPRITE_CATALOG);
  if(existingAlias){const fixture=JSON.parse(await readFile(new URL('../docs/cqc-reprise/2026-12-10/costumes/registered-options.json',import.meta.url),'utf8'))[0];fixture.option.id='same-period-tuxedo-already-reviewed';root.CQC_PASS19_COSTUMES.registerBatch([fixture]);}
  const previous=JSON.parse(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG)),native=JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG);
  vm.runInContext(source,root,{filename:'src/cqc-reconciled-static-costumes-20261210.js'});
  return{root,previous,native};
}

test('six independently reviewed PW pairs register once and preserve all previous options and original actors',async()=> {
  const {root,previous,native}=await combatRuntime();const receipt=root.CQC_RECONCILED_COMBAT_COSTUMES_20261210;
  assert.equal(receipt.requested,6);assert.equal(receipt.accepted,6);assert.equal(receipt.pending.length,0);assert.equal(root.CQC_LOT4_STATIC_COSTUMES_20261203.accepted,128);
  for(const [uid,record]of Object.entries(previous.entries))for(const old of record.options)assert.deepEqual(JSON.parse(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG.entries[uid].options.find(option=>option.id===old.id))),old);
  assert.equal(JSON.stringify(root.CQC_COMBAT_SPRITE_CATALOG),native);
  const installed=JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG);receipt.install();vm.runInContext(source,root);assert.equal(receipt.accepted,6);assert.equal(JSON.stringify(root.CQC_COMBAT_COSTUME_CATALOG),installed);
  for(const key of receipt.keys){const [uid,id]=key.split(':');assert.equal(root.CQC_COSTUMES_PASS17.select(0,uid,id),true);assert.equal(root.CQC_PASS19_COSTUMES.fighterFor({uid},0).costume,id);assert.equal(root.CQC_COSTUMES_PASS17.select(0,uid,'original'),true);assert.equal(Object.hasOwn(root.CQC_PASS19_COSTUMES.fighterFor({uid},0),'costume'),false);}
});

test('a same-incarnation canonical alias is preserved instead of producing a duplicate official costume',async()=> {
  const {root}=await combatRuntime(true);const receipt=root.CQC_RECONCILED_COMBAT_COSTUMES_20261210;
  assert.equal(receipt.accepted,5);assert.equal(receipt.coveredExisting.length,1);assert.equal(receipt.pending.length,0);
  assert.equal(receipt.coveredExisting[0].existing,'core__snake_pw:same-period-tuxedo-already-reviewed');
  assert.equal(root.CQC_COMBAT_COSTUME_CATALOG.entries.core__snake_pw.options.some(option=>option.id==='pw-tuxedo'),false);
});

test('twelve admitted native views match independent source SHA and exact stature/support calibration',async()=> {
  const {root}=await combatRuntime();const bindings=JSON.parse(await readFile(new URL('../docs/cqc-reprise/2026-12-10/costumes/reviewed-pw-bindings.json',import.meta.url),'utf8'));
  const rightFiles=new Set();
  for(const row of bindings.costumes){const entry=root.CQC_COMBAT_SPRITES.getEntry(row.uid,{costume:row.id});assert.equal(entry.mirror,false);assert.equal(entry.coverage,'static-pose');assert.equal(entry.displayHeight,230);
    for(const [direction,actions]of[['right',entry.actions],['left',entry.oppositeActions]]){
      assert.deepEqual(Object.keys(actions),['idle']);const frame=actions.idle.frames[0];const data=await readFile(new URL(frame.file,runtime));assert.equal(createHash('sha256').update(data).digest('hex'),row[direction+'SHA256']);assert.equal(frame.sha256,row[direction+'SHA256']);
      assert.ok(frame.rect[0]>=0&&frame.rect[1]>=0&&frame.rect[0]+frame.rect[2]<=data.readUInt32BE(16)&&frame.rect[1]+frame.rect[3]<=data.readUInt32BE(20));const bounds=frame.previewStatureBounds;assert.ok(Math.abs(bounds.bottom-bounds.top-entry.sourceFrameHeights[frame.file])<.001);assert.ok(Math.abs(bounds.bottom-frame.pivot[1]*frame.rect[3])<.001);assert.ok(Math.abs(frame.previewDatumX-frame.pivot[0]*frame.rect[2])<.001);
      if(direction==='right')rightFiles.add(frame.file);
    }
  }
  assert.equal(rightFiles.size,6);
});
