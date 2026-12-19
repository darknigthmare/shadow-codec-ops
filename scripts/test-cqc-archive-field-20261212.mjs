import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const dir='docs/cqc-reprise/2026-12-12/field/archive/';
const get=name=>JSON.parse(read(dir+name+'.json'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const source=read('public/cqc/src/cqc-pass19-native-wardrobe-library.js');
const before=get('before'),after=get('after'),summary=get('summary');

test('both clients restore both exact native looks, not a stale or superseded selection',()=>{
  assert.equal(after.sourceSHA256,digest(source));
  for(const mode of ['core','versus']){
    const pre=before.sessions[mode],post=after.sessions[mode];
    assert.deepEqual(pre.equipped,post.equipped);
    assert.deepEqual(post.equipped,post.reopened);
    assert.deepEqual(post.stalePin,['original','retro-msx']);
    assert.deepEqual(post.newIntent,['original','retro-msx']);
    for(const slot of [0,1]){
      const old=pre.reopened[slot],now=post.reopened[slot];
      assert.equal(now.uid,['core__eva_mgs3','core__johnny_mgs4'][slot]);
      assert.equal(old.state,'dormant');
      assert.equal(old.chosen,'original');
      assert.deepEqual(old.journal,now.journal);
      assert.equal(now.input,now.chosen);
      assert.equal(now.chosen,'retro-msx');
      assert.ok(now.ready&&now.published);
      assert.equal(new Set(now.views).size,2);
      const file=post.localRequestsOnResume.find(path=>path.includes('/'+now.uid+'/')&&path.endsWith('.json'));
      assert.equal(digest(read('public/cqc/'+file)),now.journal.metadataSHA256);
      const hashes=post.localRequestsOnResume.filter(f=>f.includes('/'+now.uid+'/')&&f.endsWith('.png')).map(f=>digest(read('public/cqc/'+f)));
      assert.ok(now.views.every(h=>hashes.includes(h)));
    }
  }
});

test('pinned selection resumes only in a visible selector, once per entry, without publishing failed bytes',async()=>{
  const host=vm.createContext({URL,AbortController,TextDecoder,TextEncoder});
  vm.runInContext(source.toString(),host);
  vm.runInContext(read('public/cqc/src/cqc-pass21-native-retro-costumes.js').toString(),host);
  const pin=host.CQC_PASS21_NATIVE_RETRO_INDEX.entries.find(d=>d.uid==='core__eva_mgs3');
  const {uid,id,metadata}=pin;
  for(const condition of ['eligible','hidden','external','loading','running','direct','not-pinned','wrong-hash','wrong-actor','wrong-slot']){
    const requests=[];
    const pref={id,metadataSHA256:metadata.sha256};
    if(condition==='not-pinned')delete pref.metadataSHA256;
    if(condition==='wrong-hash')pref.metadataSHA256='0'.repeat(64);
    const choices={chosen:()=>condition==='direct'?'tuxedo':'original',select:()=>assert.fail('unverified commit'),updateUI(){}};
    const slot={[uid]:pref};
    const root={CQC_COMBAT_COSTUME_CATALOG:{entries:{}},
      document:{getElementById:()=>({hidden:condition==='hidden'})},
      __CQC055Versus:{externalEmbed:condition==='external',getLoadingState:()=>condition==='loading',diagnostics:()=>({running:condition==='running'})},
      localStorage:{getItem:key=>key==='cqc-native-wardrobe-journal-v1'?JSON.stringify({slots:condition==='wrong-slot'?[{},slot]:[slot,{}]}):null}
    };
    const library=host.CQC_NATIVE_WARDROBE_LIBRARY.create({root,choices,baseURL:'https://example.test/cqc/',crypto:webcrypto,
      renderer:{configureCostumes:()=>({rejected:[]})},wardrobe:{selectable:()=>true},
      index:{schema:'cqc.native-wardrobe-index/1',entries:[pin]},
      fetch:async url=>{requests.push(url);return {ok:true,url,arrayBuffer:async()=>new ArrayBuffer(16)};}
    });
    library.bindSlots({getFighters:()=>[{uid:condition==='wrong-actor'?'core__amanda_pw':uid}]});
    choices.updateUI();choices.updateUI();
    await new Promise(resolve=>setImmediate(resolve));
    choices.updateUI();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(requests.length,condition==='eligible'?1:0,condition);
    const state=library.state(uid,id);
    assert.equal(state.published,false,condition);
    assert.equal(state.state,condition==='eligible'?'failed':'dormant',condition);
    library.dispose();
  }
});

test('all admitted menu and wardrobe entries are reachable on their exact UID and mode',()=>{
  const {keys,failures}=get('catalogue');
  assert.deepEqual(failures,[]);
  assert.equal(digest(read(dir+'catalogue.json')),summary.input.catalogueSHA256);
  assert.equal(new Set(keys.map(r=>r.slice(0,3).join(':'))).size,keys.length);
  for(const [mode,counts] of Object.entries(summary.modes)){
    const group=keys.filter(r=>r[0]===mode);
    assert.equal(group.length,counts.controls);
    assert.ok(group.every(r=>r[4]||r[5]));
    const only=group.filter(r=>!r[4]);
    assert.equal(only.length,counts.onDemandOnly);
    assert.equal(only.filter(r=>!r[8]).length,counts.onDemandLocal);
    assert.ok(only.every(r=>r[6]==='index'&&r[5]&&/^[a-f0-9]{64}$/.test(r[9])));
  }
  assert.equal(summary.modes.versus.onDemandOnly,318);
  assert.equal(summary.modes.core.onDemandOnly,155);
});

test('source accounting retains open requests and distinguishes drawings from pinned metadata',()=>{
  assert.equal(digest(read(dir+'sources.json')),summary.input.sourcesSHA256);
  const q=read('docs/cqc-reprise/2026-12-12/kinetics/archive/queue.csv');
  assert.equal(digest(q),summary.input.queueSHA256);
  const sources=get('sources'),files=new Map();
  for(const [mode,uid,id,path,sha,size] of sources){
    assert.ok(mode&&uid&&id);
    assert.match(path,/^[0-9a-f]{40}\//);
    assert.match(sha,/^[0-9a-f]{64}$/);
    assert.ok(size>0);
    files.set(sha,path);
  }
  assert.equal(files.size,summary.external.distinctHashes);
  assert.equal([...files.values()].filter(path=>path.endsWith('.json')).length,summary.external.filesByType['.json']);
  assert.equal(summary.missing.requests,2154);
  assert.deepEqual(summary.missing.exactUIDFamilyHits,[]);
  const lines=read(dir+'matches.csv').toString().trim().split('\n').slice(1);
  assert.equal(lines.length,summary.external.cachedOrTrackedExact);
  assert.equal(lines.filter(row=>files.get(row.slice(0,64)).endsWith('.json')).length,summary.external.metadataFound);
  const pages=read(dir+'poses.csv').toString().trim().split('\n').slice(1).map(row=>row.split(','));
  assert.equal(pages.length,summary.missing.pages);
  assert.equal(pages.reduce((a,r)=>a+Number(r[2]),0),summary.missing.rightRecords);
  assert.equal(pages.reduce((a,r)=>a+Number(r[2])*Number(r[3]),0),summary.missing.cachedRightRequests);
});
