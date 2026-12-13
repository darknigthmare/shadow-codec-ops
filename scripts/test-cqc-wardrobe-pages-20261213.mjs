import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, Script } from 'node:vm';
import { createHash } from 'node:crypto';

const cqc = new URL('../public/cqc/', import.meta.url);
const read = file => readFileSync(new URL(file, cqc));
const source = name => new Script(read('src/cqc-' + name + '.js').toString(), {filename:name});
const sidecar = source('zombie-archive');
const ctx = createContext({});
ctx.window = ctx;
source('wardrobe-pages').runInContext(ctx);
const rows = ctx.CQC_WARDROBE_PAGES;
sidecar.runInContext(ctx);
const archive = ctx.CQC_ZOMBIE_ARCHIVE;

test('The new single poses are read before the archive adapter in Core and Versus', () => {
  for (const mode of ['core-v032','unified-versus-v055']) {
    const html = read('modules/'+mode+'.html').toString();
    const tag = '<script src="../src/cqc-wardrobe-pages.js"></script>';
    assert.equal(html.split(tag).length,2);
    assert.ok(html.indexOf(tag) < html.indexOf('cqc-zombie-archive.js'));
  }
});

test('Every wardrobe record has an incarnation-local ID, digest, usable pivot and complete frame', () => {
  const files = new Map(), seen = new Set(), counts = {};
  for (const row of rows) {
    const {uid,id,family,file,x,y,w,h,pivot,sha256} = row;
    const key = uid+':'+id;
    assert.ok(!seen.has(key),key);
    seen.add(key);
    counts[family]=(counts[family]||0)+1;
    if (!files.has(file)) {
      const data = read(file);
      assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      files.set(file,{hash:createHash('sha256').update(data).digest('hex'),
        width:data.readUInt32BE(16),height:data.readUInt32BE(20)});
    }
    const page = files.get(file);
    assert.equal(page.hash,sha256);
    assert.ok(x>=4 && y>=4 && x+w+4<=page.width && y+h+4<=page.height);
    assert.ok(pivot.every(v=>v>=0 && v<=1));
    const option=archive.optionFor(uid,id);
    assert.ok(option && archive.optionsFor(uid).includes(option),key);
    assert.equal(option.sprite.uid,uid);
    assert.equal(option.sprite.coverage,'static-pose');
    assert.equal(option.sprite.mirror,true);
    assert.equal(option.provenance.originalDesign,row.origin==='invented');
    assert.equal(option.provenance.canonicalAppearanceAttested,false);
    assert.ok(Object.isFrozen(option.sprite.actions.idle.frames[0]));
    assert.equal(archive.optionFor(uid,'original'),null);
  }
  assert.equal(files.size,206);
  assert.equal(seen.size,2039);
  assert.deepEqual(counts,{canonical:248,cyborg:279,furry:346,metalgear:341,retro:263,survive:288,tuxedo:274});
});

test('Archive poses cannot shadow a downloaded, preinstalled or malformed option', () => {
  const row=rows[0], {uid,id}=row;
  for (const fields of [
    {CQC_NATIVE_WARDROBE_INDEX:{entries:[{uid,id}]}},
    {CQC_COMBAT_COSTUME_CATALOG:{entries:{[uid]:{options:[{id}]}}}}
  ]) {
    const context=createContext({...fields,CQC_WARDROBE_PAGES:[row]});
    sidecar.runInContext(context);
    assert.equal(context.CQC_ZOMBIE_ARCHIVE.optionFor(uid,id),null);
  }
  const invalid=[{file:'../offsite.png'},{file:'assets/wardrobe-archive/../../pic.png'},{family:'cyborg'},
    {id:'original'},{sha256:''},{pivot:[0,-1]},{left:row},{scale:2}];
  const context=createContext({CQC_WARDROBE_PAGES:invalid.map(change=>({...row,...change}))});
  sidecar.runInContext(context);
  assert.equal(context.CQC_ZOMBIE_ARCHIVE.optionsFor(uid).length,0);
});

test('Complement poses keep their edition and cannot replace a P50 original', () => {
  const context=createContext({});
  context.window=context;
  source('wardrobe-pages').runInContext(context);
  source('complement-pages').runInContext(context);
  sidecar.runInContext(context);
  const pending=JSON.parse(read('data/costume-archives-p50-20261210.json')).entries
    .filter(o=>o.origin==='official' && !o.source);
  const entries=context.CQC_COMPLEMENT_PAGES, store=context.CQC_ZOMBIE_ARCHIVE;
  const key=r=>r.uid+':'+r.id;
  const used=new Set(rows.map(key)), files=new Map(), art=new Set();
  const xof='archive__xof_hospital_1984', families=new Set();
  for (const r of entries) {
    assert.equal(used.has(key(r)),false);
    used.add(key(r));
    if (r.uid===xof) {
      assert.equal(r.origin,'invented');
      families.add(r.family);
    } else {
      assert.ok(pending.some(p=>p.uid===r.uid && p.costumeId===r.id));
      assert.equal(r.origin,'official');
      assert.match(r.label,/Adaptation$/);
    }
    const option=store.optionFor(r.uid,r.id);
    assert.ok(option);
    assert.equal(option.provenance.sourceUID,r.uid);
    assert.equal(option.provenance.canonicalAppearanceAttested,false);
    assert.equal(store.optionsFor(r.uid).filter(o=>o.id===r.id).length,1);
    const {file,x,y,w,h}=r;
    if(!files.has(file)){
      const bytes=read(file);
      files.set(file,{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),
        digest:createHash('sha256').update(bytes).digest('hex')});
    }
    const page=files.get(file);
    assert.equal(page.digest,r.sha256);
    assert.ok(x>=4 && y>=4 && x+w+4<=page.width && y+h+4<=page.height);
    const frame=option.sprite.actions.idle.frames[0];
    assert.deepEqual(Array.from(frame.rect),[x,y,w,h]);
    assert.equal(frame.file,file);
    art.add([file,x,y,w,h].join());
  }
  assert.equal(entries.length,26);
  assert.equal(art.size,26);
  assert.deepEqual([...families].sort(),['cyborg','furry','metalgear','retro','survive','tuxedo','zombie']);
  assert.equal(store.optionFor('completion44__xof_trooper_44','official--hospital-raid'),null);
  for(const mode of ['core-v032','unified-versus-v055']){
    const html=read('modules/'+mode+'.html').toString();
    const tag='<script src="../src/cqc-complement-pages.js"></script>';
    assert.equal(html.split(tag).length,2);
    assert.ok(html.indexOf(tag)<html.indexOf('cqc-zombie-archive.js'));
  }
});

test('The additional zombie pose cannot displace an existing zombie or leak to another profile', () => {
  const context=createContext({});
  context.window=context;
  source('complement-pages').runInContext(context);
  const zombie=context.CQC_COMPLEMENT_PAGES.find(r=>r.family==='zombie');
  const other='completion44__xof_trooper_44';
  context.CQC_COMPLEMENT_PAGES=[zombie,{...zombie,uid:other}];
  context.CQC_NATIVE_WARDROBE_INDEX={entries:[{uid:zombie.uid,family:'zombie',id:'zombie'}]};
  sidecar.runInContext(context);
  for(const uid of [zombie.uid,other]) assert.equal(context.CQC_ZOMBIE_ARCHIVE.optionFor(uid,zombie.id),null);
});

test('P51/P52 restorations preserve the six previous choices and every original binding', () => {
  const context=createContext({});
  context.window=context;
  for(const script of ['wardrobe-pages','complement-pages','restauration-pages']){
    source(script).runInContext(context);
  }
  sidecar.runInContext(context);
  const store=context.CQC_ZOMBIE_ARCHIVE;
  const entries=context.CQC_RESTAURATION_PAGES;
  const sources=JSON.parse(readFileSync(new URL('../docs/cqc-reprise/2026-12-13/restitution/sources.json',import.meta.url)));
  const old=[...context.CQC_WARDROBE_PAGES,...context.CQC_COMPLEMENT_PAGES];
  const hashes=new Map();
  assert.equal(entries.length,10);
  assert.equal(new Set(entries.map(r=>r.uid+':'+r.id)).size,10);
  assert.equal(sources.length,10);
  let alternatives=0;
  for(const row of entries){
    const {uid,id,x,y,w,h,file,sha256}=row;
    const record=sources.find(r=>r.uid===uid && r.id===id);
    assert.ok(record);
    assert.equal(record.path,'docs/cqc-reprise/pass52/static-poses/catalogue/assets/source-pages/'+record.sha256+'.png');
    assert.deepEqual(record.rect.slice(2),[w,h]);
    assert.deepEqual(Array.from(row.pivot),record.pivot);
    assert.ok(!old.some(r=>r.uid===uid && r.id===id));
    assert.equal(store.optionFor(uid,'original'),null);
    const option=store.optionFor(uid,id);
    assert.equal(option.sprite.uid,uid);
    assert.equal(option.sprite.coverage,'static-pose');
    assert.equal(option.provenance.canonicalAppearanceAttested,false);
    const prior=old.find(r=>r.uid===uid && r.id===record.p50Id);
    if(prior){
      assert.equal(id,prior.id+'-archives');
      const retained=store.optionFor(uid,prior.id);
      assert.equal(retained.sprite.actions.idle.frames[0].file,prior.file);
      assert.notEqual(retained.label,option.label);
      alternatives++;
    } else assert.equal(id,record.p50Id);
    if(!hashes.has(file)){
      const bytes=read(file);
      hashes.set(file,{hash:createHash('sha256').update(bytes).digest('hex'),
        width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
    }
    const page=hashes.get(file);
    assert.equal(page.hash,sha256);
    assert.ok(x>=4&&y>=4&&x+w+4<=page.width&&y+h+4<=page.height);
  }
  assert.equal(alternatives,6);
  for(const uid of ['core__snake_acid2','core__venus']){
    assert.equal(store.optionFor(uid,'official--link-battle-color-b').sprite.uid,uid);
  }
  assert.equal(store.optionFor('npc53__malak_tpp','official--captive').sprite.archivePosture,.68);
  for(const mode of ['core-v032','unified-versus-v055']){
    const html=read('modules/'+mode+'.html').toString();
    const tag='<script src="../src/cqc-restauration-pages.js"></script>';
    assert.equal(html.split(tag).length,2);
    assert.ok(html.indexOf(tag)<html.indexOf('cqc-zombie-archive.js'));
  }
});
