import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url));
const ctx={};
ctx.window=ctx;
for(const file of ['releve-actions','zombie-archive','sprite-renderer']){
  runInNewContext(read('src/cqc-'+file+'.js').toString(),ctx);
}
const rows=structuredClone(ctx.CQC_ECLAT_ACTIONS);
const bases=[...ctx.CQC_ONDE_ACTIONS,...ctx.CQC_FLUX_ACTIONS];
const slots=['light','heavy','special','specialDown','super','specialBack'];
const {supplement}=ctx.CQC_ZOMBIE_ARCHIVE;
const {selectFrame}=ctx.CQC_COMBAT_SPRITES;
function baseFor(r){
  return bases.find(b=>b.uid===r.uid&&b.id===r.id);
}
function rest(b){
  const idle=(file,sha256,rect)=>({idle:{frames:[{file,sha256,rect}],fps:1,loop:true}});
  return {uid:b.uid,facing:1,coverage:'static-pose',mirror:!b.oppositeSource,
    review:{status:b.oppositeSource?'approved':'archive'},
    actions:idle(b.source,b.sourceSHA256,b.sourceRect),
    ...(b.oppositeSource?{oppositeActions:idle(b.oppositeSource,b.oppositeSHA256,b.oppositeSourceRect)}:{})};
}
function active(slot){
  const parry=slot==='specialBack';
  return {moveSlot:slot,moveKind:parry?'parry':'melee',moveTag:parry?'counter':'blade',
    animationActive:true,attackPhase:'active',attack:!parry,guard:parry};
}

test('Éclat links 12 unique sheets to the exact approved appearance and keeps its rest drawings',()=>{
  const keys=new Set(),digests=new Set();
  assert.equal(rows.length,12);
  for(const [i,r] of rows.entries()){
    const n=i<7?444+i:490+i,b=baseFor(r),sheet=r.sheet;
    assert.equal(r.uid,i<7?'core__fox':'archive__raiden_rising_proto');
    assert.equal(sheet.file,'assets/wardrobe-archive/techniques-'+n+'.png');
    assert.equal(b.sheet.file,sheet.file.replace('techniques','releve-actions'));
    assert.equal(r.sourceSHA256,b.sheet.sha256);
    assert.equal(createHash('sha256').update(read(sheet.file)).digest('hex'),sheet.sha256);
    const original=rest(b),e=supplement(original,r.id);
    assert.equal(supplement(original,r.id),e);
    assert.equal(e.actions.idle,original.actions.idle);
    assert.equal(e.oppositeActions?.idle,original.oppositeActions?.idle);
    assert.deepEqual(Object.keys(e.techniqueFrames),slots);
    assert.equal(e.sourceFrameHeights[sheet.file],sheet.standingHeight);
    assert.equal(e.archiveActionFrame.file,b.sheet.file);
    assert.equal(original.techniqueFrames,undefined);
    keys.add(r.uid+':'+r.id);
    digests.add(sheet.sha256);
  }
  assert.equal(keys.size,12);
  assert.equal(digests.size,12);
});

test('Éclat selects each active drawing on both sides, with its own start and return',()=>{
  for(const r of rows){
    const base=baseFor(r),e=supplement(rest(base),r.id);
    for(const actions of [e.actions,e.oppositeActions||e.actions]){
      const view={...e,actions};
      for(const slot of slots){
        const pose=active(slot),selected=selectFrame(view,pose);
        assert.equal(selected.technique,slot);
        assert.equal(selected.action,slot==='specialBack'?'guard':'attack');
        const {x,y,w,h,pivot}=r.sheet.cells[slot];
        assert.equal(selected.frame.file,r.sheet.file);
        assert.deepEqual([...selected.frame.rect],[x,y,w,h]);
        assert.deepEqual([...selected.frame.pivot],pivot);
        assert.equal(!!selected.frame.reflected,!!e.oppositeActions);
        const beats={light:{startup:'guard',recovery:'walk'},heavy:{startup:'crouch',recovery:'guard'}}[slot]||e.versusBeats[slot];
        for(const attackPhase of ['startup','recovery']){
          const step=selectFrame(view,{...pose,attackPhase,attack:false});
          assert.equal(step.frame,actions[beats[attackPhase]].frames[0]);
          assert.equal(step.technique,undefined);
        }
        for(const change of [{hit:true},{ko:true},{getup:true},{animationActive:false},
          {moveKind:undefined},{moveTag:'strike'},{moveSlot:'throw'},{moveSlot:'specialForward'}]){
          const fallback=selectFrame(view,{...pose,...change});
          assert.equal(fallback.technique,undefined);
          assert.notEqual(fallback.frame.file,r.sheet.file);
        }
      }
    }
  }
});

test('A damaged or stale optional sheet cannot displace the six basic actions',()=>{
  const original=ctx.CQC_ECLAT_ACTIONS;
  try{
    for(const mutate of [
      a=>a.push(a[0]),a=>a.splice(0,1),a=>{a[0].sourceSHA256='0'.repeat(64)},
      a=>{a[0].sheet.sha256=a[0].sourceSHA256},a=>{a[0].sheet.file=a[1].sheet.file},
      a=>{a[0].sheet.width=0},a=>{a[0].sheet.standingHeight=-1},
      a=>{delete a[0].sheet.cells.light},a=>{a[0].sheet.cells.heavy.x=-1},
      a=>{a[0].sheet.cells.super.pivot[1]=1.01},a=>{a[0].sheet.cells.super=a[0].sheet.cells.light}
    ]){
      ctx.CQC_ECLAT_ACTIONS=structuredClone(rows);
      mutate(ctx.CQC_ECLAT_ACTIONS);
      const b=baseFor(rows[0]),entry=supplement(rest(b),b.id);
      assert.equal(entry.techniqueFrames,undefined);
      assert.equal(selectFrame(entry,active('light')).frame.file,b.sheet.file);
      assert.equal(Object.keys(entry.actions).length,7);
    }
  }finally{ctx.CQC_ECLAT_ACTIONS=original;}
});
