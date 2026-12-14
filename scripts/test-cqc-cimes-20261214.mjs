import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const runtime=read('src/cqc-zombie-archive.js').toString();
const sandbox={window:{}};
runInNewContext(read('src/cqc-releve-actions.js').toString(),sandbox);
const cimes=structuredClone(sandbox.window.CQC_CIMES_ACTIONS);
const ascension=structuredClone(sandbox.window.CQC_ASCENSION_ACTIONS);
const crete=structuredClone(sandbox.window.CQC_CRETE_ACTIONS);
const front=structuredClone(sandbox.window.CQC_FRONT_ACTIONS);
const groups=[cimes,ascension,crete,front];
const rows=groups.flat();
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const play=(first=cimes,second=ascension,third=crete,fourth=front)=>{
  const ctx={CQC_CIMES_ACTIONS:first,CQC_ASCENSION_ACTIONS:second,CQC_CRETE_ACTIONS:third,CQC_FRONT_ACTIONS:fourth};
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

test('Each outfit in Cimes, Ascension, Crête and Front has six separate poses and keeps its own original views',()=>{
  const supplement=play(),digests=new Set(),rests=new Set();
  assert.equal(cimes.length,13);
  assert.equal(ascension.length,30);
  assert.equal(crete.length,25);
  assert.equal(front.length,49);
  assert.equal(front.filter(r=>r.oppositeSource).length,20);
  assert.equal(crete.filter(r=>r.oppositeSource).length,11);
  assert.equal(cimes.filter(r=>r.oppositeSource).length,3);
  assert.equal(ascension.filter(r=>r.oppositeSource).length,21);
  for(const [index,r] of rows.entries()){
    const {sheet}=r,base=rest(r),before=structuredClone(base),actual=supplement(base,r.id);
    assert.equal(actual.coverage,'action-frames');
    assert.equal(supplement(base,r.id),actual);
    assert.equal(supplement(base,'original'),base);
    assert.deepEqual(base,before);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-'+String(31+index).padStart(3,'0')+'.png');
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
    assert.equal(map.utility,['core__pain','core__viper'].includes(r.uid)?'crouch':'guard');
    assert.equal(map.specialForward,({core__ocelot_mgs2:'walk',core__armstrong:'crouch',
      core__ocelot:'walk',core__ocelot_mgsv:'walk',core__mistral:'crouch',core__end:'crouch',
      core__wolf:'guard',core__mantis:'walk',core__ocelot_mgs1:'walk'})[r.uid]||'attack');
    assert.equal(map.specialBack,({core__snake_mgs2:'crouch',core__sundowner:'guard',
      core__snake:'guard',core__ocelot_mgs2:'guard',core__armstrong:'guard',core__vamp:'crouch',
      core__mantis:'guard',core__ocelot_mgs1:'guard',core__ocelot:'guard',core__ocelot_mgsv:'guard',
      core__end:'crouch',core__volgin:'guard',core__mistral:'guard',core__liquid:'guard',core__boss:'guard'})[r.uid]||'walk');
    assert.equal(map.specialDown,({core__wolf:'walk',core__sundowner:'guard',
      core__armstrong:'guard',core__pain:'guard',core__end:'guard',core__volgin:'guard',core__boss:'attack'})[r.uid]||'crouch');
  }
  assert.equal(digests.size,117);
  assert.equal(rests.size,172);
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
    for(const group of groups){
      const links=structuredClone(group),base=rest(group[0]);
      mutate(links);
      const supplement=play(...groups.map(g=>g===group?links:g));
      assert.equal(supplement(base,group[0].id),base);
    }
  }
});

test('One unavailable collection leaves all other outfits playable',()=>{
  for(const missing of groups){
    const available=groups.filter(g=>g!==missing).flat();
    const supplement=play(...groups.map(g=>g===missing?null:g));
    for(const row of available)assert.equal(supplement(rest(row),row.id).coverage,'action-frames');
    for(const row of missing){
      const base=rest(row);
      assert.equal(supplement(base,row.id),base);
    }
  }
});
