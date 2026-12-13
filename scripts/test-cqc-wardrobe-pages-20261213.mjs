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
