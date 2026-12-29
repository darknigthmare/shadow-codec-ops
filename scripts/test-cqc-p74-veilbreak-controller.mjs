import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const data=JSON.parse(readFileSync(root+'public/cqc/data/veilbreak-content.json','utf8'));
const source=readFileSync(root+'public/cqc/originals/veilbreak/battle.js','utf8');
// Execute the actual small client functions; the combat simulation remains the production engine.
function harness(){const c=vm.createContext({console,data});for(const path of ['public/cqc/src/cqc-p74-tag-team.js','public/cqc/src/cqc-pass8-combat-engine.js','public/cqc/originals/veilbreak/battle-finale.js'])vm.runInContext(readFileSync(root+path,'utf8'),c);const extracted=['validate','constraints','cpuInput','phaseCue','updateBosses','finish'].map(name=>{
  const start=source.indexOf('\nfunction '+name+'(');
  assert.notEqual(start,-1,'Missing client function '+name);
  const end=source.indexOf('\nfunction ', start+1);
  assert.notEqual(end,-1,'Missing end of client function '+name);
  return source.slice(start,end);
}).join('\n');vm.runInContext(`const cues=[];
const reportPhase=channel=>(world,actor,index)=>{
  if(world!==state||actor!==state.b)throw Error('wrong boss signal owner');
  cues.push([channel,actor.f.id,index,bossState.get(actor).index]);
};
const sound={phaseCue:reportPhase('audio')};
globalThis.VeilbreakFlight={phaseCue:reportPhase('visual')};
const window=globalThis,clearInputs=()=>{},music={pause(){}},finale={play(shot,end){end();}};
const Engine=CQCCombat048Pass8,clone=x=>JSON.parse(JSON.stringify(x)),allMembers=s=>s.teams?s.teams.flatMap(t=>t.members):[s.a,s.b];const all=[...data.fighters,...data.enemies,...data.bosses],actorsById=new Map(all.map(f=>[f.id,f])),actorsByUid=new Map(all.map(f=>[f.uid,f])),stagesById=new Map(data.stages.map(s=>[s.id,s]));let state,config={difficulty:'normal',mode:'cpu'},bossState=new WeakMap(),stationaryAnchors=new WeakMap(),phaseMessage=null,lastCpu=[Engine.empty(),Engine.empty()],reported=false,token='test-result-token',messages=[];const post=(type,payload)=>messages.push({type,...payload}),showDialog=()=>{};\n`+extracted,c);return expression=>vm.runInContext(expression,c);}
test('all 20 authored bosses transition monotonically without changing the running attack or granting life/resources',()=>{const run=harness();for(const boss of data.bosses){run(`state=Engine.create(clone(data.fighters[0]),clone(actorsById.get(${JSON.stringify(boss.id)})),{skipIntro:true});bossState=new WeakMap();updateBosses();Engine.start(state,state.b,'specialForward');`);const oldStartup=run('state.b.attack.def.startup'),oldResource=run('state.b.r');run('state.b.life=6600;updateBosses()');assert.equal(run('bossState.get(state.b).index'),1,boss.id);assert.equal(run('state.b.attack.def.startup'),oldStartup,boss.id+' attack already started');assert.equal(run('state.b.f.combat.moves.specialForward.startup'),boss.phases[1].combatOverrides.specialForward.startup);assert.equal(run('state.b.r'),oldResource);assert.equal(run('state.b.life'),6600);run('state.b.life=8000;updateBosses()');assert.equal(run('bossState.get(state.b).index'),1,'healing never reverses a phase');run('state.b.life=3300;updateBosses()');assert.equal(run('bossState.get(state.b).index'),2);assert.equal(run('state.b.life'),3300);assert.equal(run('state.b.r'),oldResource);run('Engine.reset(state);updateBosses()');assert.equal(run('bossState.get(state.b).index'),0);assert.equal(run('state.b.f.combat.moves.specialForward.startup'),boss.combat.moves.specialForward.startup);}});
test('authored stationary, jump and block restrictions constrain inputs but preserve valid attacks',()=>{const run=harness(),id='vb_enemy_fixed_sentry';assert.ok(data.enemies.some(f=>f.id===id));const result=JSON.parse(run(`JSON.stringify(constraints({f:actorsById.get('${id}')},{left:true,right:true,dash:true,jump:true,guard:true,slot:'special'}))`));assert.equal(result.left,false);assert.equal(result.right,false);assert.equal(result.dash,false);assert.equal(result.jump,false);assert.equal(result.slot,'special');for(const boss of data.bosses){const allowed=run(`constraints({f:actorsById.get(${JSON.stringify(boss.id)})},{jump:true,guard:true}).jump`);assert.equal(allowed,boss.controllerRequirements.jumpAllowed!==false);}});
test('configuration rejects unknown actors/stages, invalid modes/seeds and duplicate team members',()=>{const run=harness();const valid={fighterId:data.fighters[0].id,opponentId:data.bosses[0].id,stageId:data.stages[0].id,reserveId:data.fighters[1].id,opponentReserveId:data.enemies[0].id,mode:'cpu',difficulty:'normal',duo:true,seed:123};assert.equal(run(`validate(${JSON.stringify(valid)}).opponentId`),data.bosses[0].id);for(const change of [{fighterId:'missing'},{stageId:'missing'},{mode:'remote'},{difficulty:'secret'},{seed:-1},{seed:1.5},{reserveId:valid.fighterId},{opponentReserveId:valid.opponentId}])assert.throws(()=>run(`validate(${JSON.stringify({...valid,...change})})`));});
test('recruit decision throttling does not repeat one-shot attacks, jumps or team requests',()=>{const run=harness();run(`state=Engine.create(clone(data.fighters[0]),clone(data.fighters[1]),{skipIntro:true});state.frame=7;config.difficulty='recruit';lastCpu[1]={left:true,right:false,down:false,guard:true,jump:true,dash:true,tech:true,slot:'super',teamAction:'assist'};`);const input=JSON.parse(run('JSON.stringify(cpuInput(1))'));assert.equal(input.left,true);assert.equal(input.guard,true);for(const name of ['jump','dash','tech'])assert.equal(input[name],false);assert.equal(input.slot,null);assert.equal(input.teamAction,null);});
test('match results are sent once with the session token and actual engine outcome',()=>{const run=harness();run(`state=Engine.create(clone(data.fighters[0]),clone(data.fighters[1]),{skipIntro:true});state.winner=1;state.frame=1234;state.metrics={damage:14,tagComplete:2};finish();finish();`);const messages=JSON.parse(run('JSON.stringify(messages)'));assert.equal(messages.length,1);assert.deepEqual(messages[0],{type:'vb-result',token:'test-result-token',finale:false,result:{winner:1,frames:1234,metrics:{damage:14,tagComplete:2},mode:'cpu'}});});

test('the client reports a completed victory before closing the illustration and sends each message once',()=>{
 const run=harness();
 run(`state=Engine.create(clone(data.fighters[0]),clone(data.fighters[1]),{skipIntro:true});
 state.winner=1;state.finished=true;state.frame=1234;state.metrics={damage:14,tagComplete:2};
 finish();finish();`);
 const messages=JSON.parse(run('JSON.stringify(messages)'));
 assert.deepEqual(messages,[
  {type:'vb-result',token:'test-result-token',finale:true,result:{
   winner:1,frames:1234,metrics:{damage:14,tagComplete:2},mode:'cpu',
   clip:{winner:data.fighters[1].id,foe:data.fighters[0].id,index:0}
  }},
  {type:'vb-finale-end',token:'test-result-token'}
 ]);
});

test('Boss signals follow the adopted phase once per channel and never announce a reset',()=>{
  const run=harness();
  for(const boss of data.bosses){
    run(`cues.length=0;
      state=Engine.create(clone(data.fighters[0]),clone(actorsById.get(${JSON.stringify(boss.id)})),{skipIntro:true});
      bossState=new WeakMap();updateBosses();
      for(const life of [6600,6600,8000,3300,3300]){state.b.life=life;updateBosses();}
      Engine.reset(state);updateBosses();`);
    const observed=JSON.parse(run('JSON.stringify(cues)'));
    assert.deepEqual(observed,[1,2].flatMap(index=>
      ['audio','visual'].map(channel=>[channel,boss.id,index,index])));
  }
});
