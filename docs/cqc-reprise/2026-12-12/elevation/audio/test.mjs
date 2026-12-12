/* Validate the collected, unaccelerated Chromium sessions offline. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const records=JSON.parse(readFileSync(new URL('browser.json',import.meta.url)));
const yes=['click','keyboard','touch','story','bossRush','extras'];
const mute=['muted','masterZero','sfxZero'];
const late=['synthetic','saveData'];

test('The only launch capability is a one-match intention sent to the same-origin frame',()=>{
  assert.equal(records.policy,'document-user-activation-required');
  assert.deepEqual(records.sessions.map(v=>v.mode),[...yes,...mute,...late]);
  assert.deepEqual(Object.keys(records.hashes),['veilbreak.js','battle-audio.js','battle.js']);
  for(const [name,sha] of Object.entries(records.hashes)){
    const source=readFileSync(new URL('../../../../../public/cqc/originals/veilbreak/'+name,import.meta.url),'utf8');
    let content=source;
    if(name==='battle.js'){
      content=source.slice(source.indexOf("addEventListener('message',e=>"),source.indexOf('const dataReady='));
      for(const check of ['e.source!==parent','parent===window','e.origin!==origin','vb-start','e.data.token',
        'e.data.launchSound===true','navigator.userActivation?.hasBeenActive','!navigator.connection?.saveData'])
        assert.ok(content.includes(check)&&content.indexOf(check)<content.indexOf('sound.unlock()'),check);
    }
    assert.equal(createHash('sha256').update(content).digest('hex'),sha,name);
  }
});
for(const run of records.sessions){
  const {mode,first,afterGesture}=run;
  test(mode+' leaves player preferences untouched and never sends an external request',()=>{
    assert.deepEqual(run.errors,[]);
    assert.deepEqual(run.external,[]);
    assert.equal(run.preferencesUnchanged,true);
    assert.deepEqual(first.messages,[{intent:!late.includes(mode),activated:true}]);
  });
  if(yes.includes(mode))test(mode+' starts one real non-silent entrance before ENGAGEZ without an in-fight gesture',()=>{
    assert.equal(first.enabled,true);
    assert.equal(first.context,'running');
    assert.equal(first.intros,1);
    assert.deepEqual(first.starts.slice(0,2).map(s=>s.phase),['intro','fight']);
    assert.equal(first.starts.filter(s=>s.phase==='intro').length,1);
    const [start,engage]=first.starts;
    assert.ok(start.frame>=1&&start.frame<=59);
    assert.equal(engage.frame,100);
    for(const cue of [start,engage])assert.ok(cue.nonzero&&cue.state==='running');
  });
  else test(mode+' creates no context at launch and never replays an expired entrance',()=>{
    assert.equal(first.enabled,late.includes(mode));
    assert.equal(first.context,'idle');
    assert.equal(first.intros,0);
    assert.deepEqual(first.starts,[]);
    if(late.includes(mode)){
      assert.equal(afterGesture.context,'running');
      assert.equal(afterGesture.intros,0);
      assert.deepEqual(afterGesture.starts,[]);
    }
  });
}
