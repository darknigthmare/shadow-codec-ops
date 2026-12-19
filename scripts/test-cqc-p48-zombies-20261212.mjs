import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { compile,moduleURL } from '../docs/cqc-reprise/2026-12-12/scale/archive/restore-p48.mjs';

const archive=new URL('../docs/cqc-reprise/2026-12-12/scale/archive/',import.meta.url);
const cqc=new URL('../public/cqc/',import.meta.url);
const code=read(moduleURL,'utf8');
const sha=data=>createHash('sha256').update(data).digest('hex');
const original=JSON.parse(read(new URL('source-P48_RUNTIME5_GIT_VALIDATION_PUBLIC_V1.json',archive)));
const ids=['core__end','core__volgin'];
const vs='modules/unified-versus-v055.html';
const core='modules/core-v032.html';
const previous={schema:'cqc.native-wardrobe-index/1',entries:ids.map(uid=>({uid,id:'cyborg'}))};

function load(route=vs) {
  const calls=[];
  const pass40=Object.fromEntries(['register','emission','poseFor','selectFrame','drawNative'].map(key=>[key,()=>null]));
  const context={location:{pathname:'/cqc/'+route},URL,CQC_PASS40_VS_DELAYED_BURSTS:pass40,
    CQC_PASS46_NATIVE_ORIGINS:{owns:p=>p?.f?.uid==='prior',presentationOrigin:()=>'prior'},
    CQC_NATIVE_WARDROBE_INDEX:structuredClone(previous), CQC_NATIVE_WARDROBE:{configureIndex(index){calls.push(index);}}};
  runInNewContext(code,context,{filename:'cqc-p48-zombies-20261212.js'});
  assert.equal(calls.length,1);
  assert.equal(calls[0],context.CQC_NATIVE_WARDROBE_INDEX);
  return context;
}

test('P48 adapter is reproducible and only present in the approved Versus route',()=>{
  assert.equal(original.commit,'37ac8168a63b807f43d68e62ef6a2800157d0fa1');
  const source=read(new URL('source-p48-runtime.txt',archive),'utf8');
  assert.equal(compile(source),code);
  assert.throws(()=>compile(source+' '));
  const html=read(new URL(vs,cqc),'utf8');
  const tag='<script src="../src/cqc-p48-zombies-20261212.js"></script>';
  assert.equal(html.split(tag).length,2);
  assert.ok(html.indexOf('cqc-pass46-vs-delayed-bursts-v1.js')>=0);
  assert.ok(html.indexOf(tag)>html.indexOf('cqc-pass46-vs-delayed-bursts-v1.js'));
  assert.ok(!read(new URL(core,cqc),'utf8').includes('cqc-p48-zombies-20261212.js'));
  assert.deepEqual(structuredClone(load(core).CQC_NATIVE_WARDROBE_INDEX),previous);
});

test('Two additive Versus keys only, no overwrite or alternate incarnation',()=>{
  const ctx=load();
  const index=structuredClone(ctx.CQC_NATIVE_WARDROBE_INDEX);
  assert.deepEqual(index.entries.slice(0,2),previous.entries);
  assert.deepEqual(index.entries.slice(2).map(x=>x.uid+':'+x.id).sort(),ids.map(id=>id+':zombie'));
  assert.deepEqual([...ctx.CQC_PASS48_VS_DELAYED_BURSTS.status().allowlist].sort(),ids.map(id=>id+':zombie'));
  ctx.CQC_PASS48_NATIVE_BATCH_INDEX.install();
  assert.deepEqual(structuredClone(ctx.CQC_NATIVE_WARDROBE_INDEX),index);
  const tampered=structuredClone(index);
  tampered.entries[2].metadata.sha256='0'.repeat(64);
  assert.throws(()=>ctx.CQC_PASS48_NATIVE_BATCH_INDEX.compose(tampered),/déjà inscrit/);
  assert.deepEqual(structuredClone(ctx.CQC_NATIVE_WARDROBE_INDEX),index);
});

for (const uid of ids) test(uid+' keeps both original reviewed PNGs and unmodified metadata',()=>{
  const entry=load().CQC_NATIVE_WARDROBE_INDEX.entries.find(row=>row.uid===uid&&row.id==='zombie');
  assert.deepEqual([...entry.enabledModes],['versus']);
  assert.equal(entry.provenance.sourceUID,uid);
  const metadata=read(new URL(entry.metadata.path,cqc));
  const compressed=read(new URL(uid+'-zombie-metadata-v1.json.gz',archive));
  const pin=original.files.find(x=>x.path==='public/cqc/'+entry.metadata.path+'.gz');
  assert.equal(sha(compressed),pin.sha256);
  assert.ok(gunzipSync(compressed).equals(metadata));
  assert.equal(metadata.length,entry.metadata.bytes);
  assert.equal(sha(metadata),entry.metadata.sha256);
  const data=JSON.parse(metadata), sprite=data.option.sprite;
  assert.equal(data.uid,uid);
  assert.equal(data.id,'zombie');
  assert.equal(data.artAuditSHA256,entry.review.artAuditSHA256);
  assert.equal(sprite.review.artAuditSHA256,data.artAuditSHA256);
  assert.equal(sprite.review.reviewer,'Root P48');
  assert.equal(sprite.review.status,'approved');
  assert.equal(sprite.mirror,false);
  assert.equal(sprite.fallbackMissingActions,false);
  assert.equal(sprite.facing,1);
  assert.deepEqual(Object.keys(sprite.actions),Object.keys(sprite.oppositeActions));
  assert.equal(entry.assets.length,2);
  for(const [side,actions] of [['left',sprite.oppositeActions],['right',sprite.actions]]) {
    const asset=entry.assets.find(a=>a.file.includes('-'+side+'-raw-'));
    const bytes=read(new URL(asset.file,cqc));
    const historical=original.files.find(x=>x.path==='public/cqc/'+asset.file);
    assert.equal(sha(bytes),historical.sha256);
    assert.equal(asset.sha256,historical.sha256);
    assert.equal(bytes.length,asset.bytes);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
    assert.ok(actions.idle&&actions.walk&&actions.hit&&actions.ko);
    for(const action of Object.values(actions)) {
      assert.ok(action.frames.length>0);
      for(const frame of action.frames) {
        assert.equal(frame.file,asset.file);
        assert.equal(frame.sha256,asset.sha256);
        const [x,y,w,h]=frame.rect;
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height);
        assert.ok(frame.pivot.length===2&&frame.pivot.every(Number.isFinite));
      }
    }
  }
});

test('P48 only dispatches cosmetic previews for the exact Versus pair',()=>{
  const vsController=load().CQC_PASS46_NATIVE_ORIGINS;
  const coreController=load(core).CQC_PASS46_NATIVE_ORIGINS;
  for(const uid of ids) {
    const actor={f:{uid,costume:'zombie'}};
    assert.equal(vsController.owns(actor),true);
    assert.equal(vsController.presentationOrigin(actor,{kind:'melee'}),null);
    assert.equal(coreController.owns(actor),false);
    assert.equal(vsController.owns({f:{uid,costume:'cyborg'}}),false);
  }
  const prior={f:{uid:'prior',costume:'zombie'}};
  assert.equal(vsController.owns(prior),true);
  assert.equal(vsController.presentationOrigin(prior,{}),'prior');
});

test('Static manifest can reach the two local descriptors and all four PNG files',async()=>{
  const {discoverReferences}=await import('./sync-cqc-runtime.mjs');
  const files=new Set(original.files.filter(row=>row.path.includes('combat-costumes-pass48/')&&row.path.includes('/zombie/'))
    .map(row=>row.path.replace(/^public\/cqc\//,'').replace(/\.gz$/,'')));
  assert.equal(files.size,6);
  const discovered=discoverReferences(code,'src/cqc-p48-zombies-20261212.js',files);
  assert.deepEqual(discovered.omittedReferences,[]);
  assert.equal(discovered.references.length,2);
  const reached=new Set(discovered.references);
  for(const path of discovered.references) {
    const children=discoverReferences(read(new URL(path,cqc),'utf8'),path,files);
    assert.deepEqual(children.omittedReferences,[]);
    assert.equal(children.references.length,2);
    for(const child of children.references)reached.add(child);
  }
  assert.deepEqual(reached,files);
});
