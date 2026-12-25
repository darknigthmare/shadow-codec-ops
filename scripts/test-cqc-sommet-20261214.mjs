import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../public/cqc/'+path,import.meta.url));
const source=name=>read('src/cqc-'+name+'.js').toString();
const sandbox={window:{}};
runInNewContext(source('releve-actions'),sandbox);
const rows=structuredClone(sandbox.window.CQC_SOMMET_ACTIONS);
const sha=file=>createHash('sha256').update(read(file)).digest('hex');
function load(list=rows) {
  const ctx={CQC_SOMMET_ACTIONS:list};
  runInNewContext(source('zombie-archive'),ctx);
  return ctx.CQC_ZOMBIE_ARCHIVE.supplement;
}
function native(row) {
  const idle=(file,sha256)=>({idle:{frames:[{file,sha256,rect:[0,0,40,70],pivot:[.5,1]}]}});
  return {uid:row.uid,coverage:'static-pose',facing:1,mirror:!row.oppositeSource,
    baseFrameHeight:70,review:{status:'approved'},actions:idle(row.source,row.sourceSHA256),
    ...(row.oppositeSource?{oppositeActions:idle(row.oppositeSource,row.oppositeSHA256)}:{})};
}

test('Twelve isolated action sheets expand the intended choices without changing either rest pose',()=>{
  const play=load();
  assert.equal(rows.length,12);
  const unique=new Set();
  for(const [i,row] of rows.entries()){
    const data=native(row),before=structuredClone(data),raw=Object.freeze(data);
    const entry=play(raw,row.id),sheet=row.sheet;
    assert.equal(play(raw,row.id),entry);
    assert.equal(play(raw,'unrelated'),raw);
    assert.equal(entry.coverage,'action-frames');
    assert.equal(entry.actions.idle,raw.actions.idle);
    assert.equal(entry.oppositeActions?.idle,raw.oppositeActions?.idle);
    assert.equal(sha(row.source),row.sourceSHA256);
    if(row.oppositeSource)assert.equal(sha(row.oppositeSource),row.oppositeSHA256);
    assert.equal(sheet.file,'assets/wardrobe-archive/releve-actions-0'+(19+i)+'.png');
    assert.equal(sha(sheet.file),sheet.sha256);
    const bytes=read(sheet.file);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[1536,1024,6]);
    unique.add(sheet.sha256);
    for(const [action,cell] of Object.entries(sheet.cells)){
      const frame=entry.actions[action].frames[0];
      assert.deepEqual([...frame.rect],[cell.x,cell.y,cell.w,cell.h]);
      assert.equal(entry.sourceFrameHeights[frame.file],sheet.standingHeight);
      assert.equal(frame.reflected,undefined);
      if(row.oppositeSource){
        const other=entry.oppositeActions[action].frames[0];
        assert.equal(other.reflected,true);
        assert.deepEqual(other.rect,frame.rect);
      }
    }
    assert.equal(Object.keys(entry.actionMap).length,10);
    if(row.uid==='archive__screaming_beauty' && row.id==='mgs4-nextgen')
      assert.equal(entry.actionMap.utility,'guard','The Sommet stance stays distinct from the seven Envol outfits');
    for(const name of Object.values(entry.actionMap))assert.ok(sheet.cells[name],name);
    assert.deepEqual(data,before);
  }
  assert.equal(unique.size,12);
});

test('Stale or crossed native views, repeated links and invalid rectangles leave all rests intact',()=>{
  for(const mutate of [
    data=>{data[0].sourceSHA256=data[1].sourceSHA256},
    data=>{data[0].oppositeSource=data[1].oppositeSource},
    data=>{data[0].sheet=data[1].sheet},
    data=>{data.push(data[0])},
    data=>{delete data[0].sheet.cells.guard},
    data=>{data[0].sheet.cells.guard=data[0].sheet.cells.hit},
    data=>{data[0].sheet.cells.attack.pivot[1]=NaN},
    data=>{data[0].sheet.cells.walk.w=1537}
  ]){
    const data=structuredClone(rows);
    mutate(data);
    const raw=native(rows[0]);
    assert.equal(load(data)(raw,rows[0].id),raw);
  }
});

test('P17 gets its own impact and prone cells with both views pinned to the supplied atlas',()=>{
  const play=load(),ctx={};
  runInNewContext(source('pass17-costume-catalog'),ctx);
  let count=0;
  for(const rec of Object.values(ctx.CQC_COMBAT_COSTUME_CATALOG.entries)){
    const original=rec.options.find(o=>o.id==='nextgen').sprite;
    const entry=play(original,'nextgen');
    assert.equal(play(original,'original'),original);
    for(const dir of ['actions','oppositeActions']){
      const base=original[dir],now=entry[dir];
      assert.equal(base.ko,undefined);
      assert.equal(now.walk,base.walk);
      for(const action of ['hit','ko']){
        const tile=now[action].frames[0];
        assert.equal(tile.file,base.idle.frames[0].file);
        assert.equal(sha(tile.file),tile.sha256);
        assert.notDeepEqual(tile.rect,base.crouch.frames[0].rect);
        assert.notDeepEqual(tile.rect,base.guard.frames[0].rect);
        count++;
      }
    }
    const stale=structuredClone(original);
    stale.oppositeActions.idle.frames[0].sha256='0'.repeat(64);
    assert.equal(play(stale,'nextgen'),stale);
  }
  assert.equal(count,24);
});
