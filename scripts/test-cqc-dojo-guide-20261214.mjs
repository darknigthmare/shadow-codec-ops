import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const ctx=vm.createContext({});
for (const module of ['cqc-pass8-combat-engine','cqc-dojo-guide']) {
  vm.runInContext(readFileSync(new URL('../public/cqc/src/'+module+'.js', import.meta.url),'utf8'),ctx);
}
const {CQCCombat048Pass8:engine,CQC_DOJO_GUIDE:guide}=ctx;
const commands={light:'A',heavy:'V'};
const trial={route:['light','heavy'],type:'link'};
const player=()=>({
  slot:0,chainDepth:0,cooldowns:{},
  f:{combat:{links:[trial.route]}},
  attack:{name:'light',id:1,t:4,confirmed:true,def:{kind:'melee',startup:4,active:3,recovery:20}}
});
test('The guide uses the simulation deadline for short and long recoveries',()=>{
  const p=player();
  assert.equal(engine.linkFramesLeft(p,'heavy'),15);
  p.attack.def.recovery=2;
  assert.equal(engine.linkFramesLeft(p,'heavy'),5);
  p.attack.t=8;
  assert.equal(engine.linkFramesLeft(p,'heavy'),1);
  p.attack.t=9;
  assert.equal(engine.linkFramesLeft(p,'heavy'),0);
  p.attack.t=5;p.chainDepth=2;
  assert.equal(engine.linkFramesLeft(p,'heavy'),0);
  p.chainDepth=0;
  assert.equal(engine.linkFramesLeft(p,'low'),0);
  p.attack.confirmed=false;
  assert.equal(engine.linkFramesLeft(p,'heavy'),0);
});
test('The guide follows remapped keys, ignores an opponent’s hits and never changes the match',()=>{
  const g=guide.begin(trial,commands);
  const s={frame:15,a:player(),events:[{type:'damage',actor:1,slot:'light',blocked:true,frame:15}]};
  const prior=JSON.stringify(s);
  guide.tick(g,trial,s,{},null,engine);
  assert.equal(g.step,'open');
  assert.match(g.note,/V/);
  assert.equal(JSON.stringify(s),prior);
  s.frame++;
  s.events.push({type:'denied',actor:0,frame:16,why:'Technique en récupération'});
  guide.tick(g,trial,s,{slot:'heavy'},s.a.attack,engine);
  assert.equal(g.step,'retry');
  assert.equal(g.clears,0);
  s.frame++;
  guide.tick(g,trial,s,{},s.a.attack,engine);
  assert.equal(g.step,'open');
});
test('Only a validated exercise earns a clear and a fresh exercise starts at normal speed',()=>{
  const g=guide.begin(trial,commands);
  g.speed=.5;
  const s={frame:1,a:player(),events:[{type:'confirmCancel',actor:0,from:'light',slot:'heavy',frame:1}]};
  s.a.attack={...s.a.attack,name:'heavy',id:2};
  guide.tick(g,trial,s,{slot:'heavy'},null,engine);
  assert.equal(g.step,'second');
  assert.equal(g.clears,0);
  for(let i=0;i<3;i++)guide.tick(g,{...trial,done:true},s,{},null,engine);
  assert.equal(g.clears,1);
  const retry=guide.begin(trial,commands,g);
  assert.deepEqual([retry.clears,retry.speed,retry.remaining],[1,.5,0]);
  assert.equal(guide.begin(trial,commands).speed,1);
});
