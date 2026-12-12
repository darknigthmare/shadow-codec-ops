import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const env=vm.createContext({});
for(const file of ['src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-dojo.js']) {
  vm.runInContext(read(file),env);
}
const engine=env.CQCCombat048Pass8;
const recorder=()=>env.VeilbreakDojo.recorder(engine.empty);
const {fighters}=JSON.parse(read('data/veilbreak-content.json'));
const fight=()=>engine.create(structuredClone(fighters[0]),structuredClone(fighters[1]),{training:true,seed:85});
const command=(opts={})=>({...engine.empty(),teamAction:null,...opts});

test('recorded training commands reproduce the seeded simulation without moving J1',()=>{
  const take=recorder(),first=fight(),second=fight();
  take.record();
  const inputs=Array.from({length:160},(_,n)=>command({
    left:n<75,slot:n===77?'light':n===119?'heavy':null,guard:n>140
  }));
  for (const move of inputs) engine.step(first,take.inputs(first,move));
  take.stop();
  assert.equal(first.a.x,380);
  assert.ok(first.b.x<900 && first.metrics.start>=2);
  assert.equal(take.length,inputs.length);
  assert.equal(take.timeline()[0].name,'Avant');
  assert.equal(take.timeline().reduce((n,r)=>n+r.ticks,0),inputs.length);
  assert.ok(take.play());
  for(const _ of inputs) engine.step(second,take.inputs(second,engine.empty()));
  assert.deepEqual(second,first);
  assert.equal(take.snapshot().loops,1);
  assert.ok(!take.active);
});

test('lead-in is ignored, a cancelled take preserves the last recording, and only 600 ticks fit',()=>{
  const take=recorder(),s=fight();
  assert.equal(take.play(),false);
  take.record();
  for(let i=0;i<620;i++)take.inputs(s,command());
  assert.equal(take.mode,'armed');
  assert.equal(take.snapshot().cursor,0);
  take.inputs(s,command({jump:true}));
  for(let i=1;i<600;i++)take.inputs(s,command());
  assert.equal(take.length,600);
  assert.equal(take.mode,'idle');
  take.record();
  take.stop();
  assert.equal(take.length,600);
  take.reset(true);
  assert.ok(take.play());
  assert.ok(take.inputs(s,command())[1].jump);
  take.reset();
  assert.equal(take.length,0);
  assert.ok(!take.active && !take.play());
});

test('relative movement changes side, directional specials and team commands keep their meaning',()=>{
  const take=recorder(),s=fight();
  s.b.face=-1;
  take.record();
  const live=command({left:true,slot:'specialForward'});
  take.inputs(s,live);
  live.left=false;
  take.inputs(s,command({teamAction:'assist'}));
  take.stop();
  take.play('loop',2);
  s.b.face=1;
  for(let i=0;i<3;i++){
    const player=command({slot:'heavy'});
    assert.equal(take.inputs(s,player)[1].slot,null);
    assert.equal(take.inputs(s,player)[1].slot,null);
    const [j1,j2]=take.inputs(s,player);
    assert.strictEqual(j1,player);
    assert.ok(j2.right && !j2.left);
    assert.equal(j2.slot,'specialForward');
    j2.right=false;
    assert.equal(take.inputs(s,player)[1].teamAction,'assist');
  }
  assert.equal(take.snapshot().loops,3);
});

test('reply waits for a block or hit, honours the exact delay, then guards again',()=>{
  const take=recorder(),s=fight();
  take.record();
  take.inputs(s,command({slot:'light'}));
  take.stop();
  take.play('reply',2);
  const step=()=>take.inputs(s,command())[1];
  assert.ok(step().guard);
  s.b.blockstun=4;
  assert.ok(step().guard);
  s.b.blockstun=1;
  assert.equal(step().slot,null);
  s.b.blockstun=0;
  s.b.hit=3;
  assert.ok(step().guard,'new hit restarts the delay');
  s.b.hit=1;
  assert.equal(step().slot,null);
  s.b.hit=0;
  assert.equal(step().slot,null);
  assert.equal(step().slot,'light');
  assert.equal(take.mode,'waiting');
  assert.ok(step().guard);
});

test('zero-delay reply accepts an attack on the first actionable Pass8 frame',()=>{
  const take=recorder(),s=fight();
  take.record();
  take.inputs(s,command({slot:'light'}));
  take.stop();
  take.play('reply',0);
  s.b.blockstun=3;
  for(let n=0;n<3;n++)engine.step(s,take.inputs(s,command()));
  assert.equal(s.b.blockstun,0);
  assert.equal(s.b.attack.name,'light');
  assert.equal(s.b.attack.t,1);
});
