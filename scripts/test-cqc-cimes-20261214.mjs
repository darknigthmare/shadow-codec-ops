import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const runtime=read('src/cqc-zombie-archive.js').toString();
const sandbox={window:{}};
runInNewContext(read('src/cqc-releve-actions.js').toString(),sandbox);
const rows=structuredClone(sandbox.window.CQC_CIMES_ACTIONS);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const play=(links=rows)=>{
  const ctx={CQC_CIMES_ACTIONS:links};
  runInNewContext(runtime,ctx);
  return ctx.CQC_ZOMBIE_ARCHIVE.supplement;
};
function rest(r){
  const poses=(file,sha256,rect)=>({idle:{frames:[{file,sha256,rect}]}});
  return {uid:r.uid,coverage:'static-pose',facing:1,mirror:!r.oppositeSource,
    review:{status:r.oppositeSource?'approved':'archive'},
    actions:poses(r.source,r.sourceSHA256,r.sourceRect),
    ...(r.oppositeSource?{oppositeActions:poses(r.oppositeSource,r.oppositeSHA256,r.oppositeSourceRect)}:{})};
}

test('Each of the 13 Cimes outfits has six separate poses and keeps its own original views',()=>{
  const supplement=play(),digests=new Set(),rests=new Set();
  assert.equal(rows.length,13);
  assert.equal(rows.filter(r=>r.oppositeSource).length,3);
  for(const [index,r] of rows.entries()){
    const {sheet}=r,base=rest(r),before=structuredClone(base),actual=supplement(base,r.id);
    assert.equal(actual.coverage,'action-frames');
    assert.equal(supplement(base,r.id),actual);
    assert.equal(supplement(base,'original'),base);
    assert.deepEqual(base,before);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-0'+(31+index)+'.png');
    const png=read(sheet.file);
    assert.equal(hash(png),sheet.sha256);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[1536,1024,6]);
    digests.add(sheet.sha256);
    for(const side of ['actions','oppositeActions']){
      if(!base[side])continue;
      assert.equal(actual[side].idle,base[side].idle);
      const first=base[side].idle.frames[0];
      rests.add(first.file+':'+first.rect);
      assert.equal(hash(read(first.file)),first.sha256);
      for(const [name,cell] of Object.entries(sheet.cells)){
        const f=actual[side][name].frames[0];
        assert.deepEqual([...f.rect],[cell.x,cell.y,cell.w,cell.h]);
        assert.deepEqual([...f.pivot],cell.pivot);
        assert.equal(f.file,sheet.file);
        assert.equal(!!f.reflected,side==='oppositeActions');
      }
    }
    const map=actual.actionMap;
    assert.equal(Object.keys(map).length,10);
    for(const name of Object.values(map))assert.ok(sheet.cells[name]);
    assert.equal(map.specialForward,'attack');
    assert.equal(map.specialBack,({core__snake_mgs2:'crouch',core__sundowner:'guard'})[r.uid]||'walk');
    assert.equal(map.specialDown,r.uid==='core__sundowner'?'guard':'crouch');
  }
  assert.equal(digests.size,13);
  assert.equal(rests.size,16);
});

test('An atlas digest alone never admits the adjacent outfit, even on the same fighter',()=>{
  const supplement=play();
  for(const a of rows){
    for(const b of rows){
      if(a===b||a.uid!==b.uid)continue;
      const base=rest(a);
      assert.equal(supplement(base,b.id),base);
      assert.equal(supplement(base,a.id).archiveActionFrame.file,a.sheet.file);
      assert.equal(supplement(base,b.id),base);
    }
    for(const side of ['actions','oppositeActions']){
      const base=structuredClone(rest(a));
      if(!base[side])continue;
      base[side].idle.frames[0].rect[0]++;
      assert.equal(supplement(base,a.id),base);
    }
  }
});

test('Incomplete, duplicated and crossed action records retain the static entry',()=>{
  for(const mutate of [
    links=>links.push(links[0]),
    links=>delete links[0].sourceRect,
    links=>links[0].sheet=links[1].sheet,
    links=>links[0].sheet.cells.ko=links[0].sheet.cells.hit,
    links=>delete links[0].sheet.cells.hit,
    links=>links[0].sheet.cells.attack.pivot[1]=1.1
  ]){
    const links=structuredClone(rows),base=rest(rows[0]);
    mutate(links);
    assert.equal(play(links)(base,rows[0].id),base);
  }
});
