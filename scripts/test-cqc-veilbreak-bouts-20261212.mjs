import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { freshSave, buildRoutes, encounterConfig } from '../public/cqc/originals/veilbreak/campaign.js';

const cqc = 'public/cqc/';
const vb = cqc+'originals/veilbreak/';
const qa = 'docs/cqc-reprise/2026-12-12/scale/qa/';
const evidence = 'docs/cqc-reprise/2026-12-12/elevation/qa/';
const hashes = {};
function source(file) {
  const b = readFileSync(new URL('../'+file,import.meta.url));
  hashes[file] = createHash('sha256').update(b).digest('hex');
  return b.toString('utf8');
}
const catalog = JSON.parse(source(cqc+'data/veilbreak-content.json'));
const bounds = JSON.parse(source(qa+'alpha-bounds.json'));
source(vb+'campaign.js');
const battle = source(vb+'battle.js');
const lead = freshSave();
const route = buildRoutes(catalog).campaign;
const actors = [...catalog.fighters,...catalog.enemies,...catalog.bosses];
const byId = new Map(actors.map(f=>[f.id,f]));
const host = vm.createContext({actorsByUid:new Map(actors.map(f=>[f.uid,f]))});
for (const lib of [cqc+'src/cqc-p74-tag-team.js',vb+'battle-space.js',vb+'battle-dojo.js',cqc+'src/cqc-pass8-combat-engine.js',vb+'battle-fx.js',vb+'battle-walk.js',vb+'rig-panels.js',vb+'battle-elevation.js',vb+'battle-mobility.js',vb+'battle-cadence.js',vb+'prop-states.js']) {
  vm.runInContext(source(lib),host,{filename:lib});
}

// Reuse the production controller functions verbatim, including phase changes,
// stationary anchors and input restrictions. Only audio, human input and the
// result dialog are external to this headless simulation.
const controller = battle.slice(battle.indexOf('function constraints('),battle.indexOf('function finish()'));
const tick = battle.slice(battle.indexOf('function tick()'),battle.indexOf('function teamStatus('));
const create = battle.slice(battle.indexOf('state=Engine.create('),battle.indexOf('reported=false;paused=false;bossState='));
const helpers = battle.match(/^const clone=.*$/m)?.[0];
assert.ok(controller.includes('function updateBosses()') && tick.includes('Engine.step(state,inputs)'));
assert.ok(create.startsWith('state=Engine.create(') && create.endsWith(';') && helpers);
const play = vm.runInContext(`
(function play(config,leadA,leadB,veilbreakBounds){
  const window=globalThis, machinePacks=new Map();
  const Engine=CQCCombat048Pass8, fx=VeilbreakFX, sound={tick(){}};
  const dojo=VeilbreakDojo.recorder(Engine.empty),cadence=VeilbreakCadence.create(sound);
  const paused=false, loading=false, bossState=new WeakMap(), stationaryAnchors=new WeakMap();
  let state, stationaryPresent=new Set(), phaseMessage=null, lastCpu=[Engine.empty(),Engine.empty()];
  let reports=0;
  function finish(){reports++;}
  const $=id=>id==='dummySelect'?{value:'idle'}:{checked:false};
  function playerInput(side){return config.mode==='training'?Engine.empty():cpuInput(side);}
  ${helpers}
  ${controller}
  ${tick}
  ${create}
  updateBosses();
  const view=VeilbreakSpace.view(state);
  const xStart=state.b.x, yStart=state.b.y;
  if(config.mode==='training'){
    for(let n=0;n<240;n++){
      tick();
      if(state.b.x!==xStart||state.b.y!==yStart||state.b.attack||state.b.life!==state.b.max)
        throw Error('Training dummy moved for '+config.opponentId);
    }
    return {idleFrames:state.frame};
  }
  const rounds=[];
  const maxTicks=6*(state.timerStart+500);
  const minLife=[state.a.life,state.b.life];
  let nearest=Infinity, distanceSum=0, fightFrames=0;
  const actions=[{},{}];
  for(let n=0;n<maxTicks&&!state.finished;n++){
    const prior=state.phase;
    tick();
    if(state.phase==='fight'){
      for(const player of [state.a,state.b]){
        if(player.attack?.t!==1)continue;
        const moves=actions[player.slot], name=player.attack.name;
        moves[name]=(moves[name]||0)+1;
      }
      const d=CQC_PASS19_VERSUS_SPATIAL.bodyDistance(state.a,state.b);
      nearest=Math.min(nearest,d);
      distanceSum+=d;
      fightFrames++;
    }
    if(state.b.f.controllerRequirements?.stationary&&(state.b.x!==xStart||state.b.y!==yStart))
      throw Error('Stationary opponent moved for '+config.opponentId);
    if(!Number.isFinite(state.a.life+state.b.life+state.a.x+state.b.x+state.a.y+state.b.y))
      throw Error('Non-finite simulation for '+config.opponentId);
    if(state.options.training||state.options.freeMeter||state.options.freeResource||state.options.autoheal)
      throw Error('Unexpected assistance');
    minLife[0]=Math.min(minLife[0],state.a.life);
    minLife[1]=Math.min(minLife[1],state.b.life);
    if(prior==='fight'&&state.phase==='roundEnd')
      rounds.push({round:state.round,frame:state.frame,reason:state.a.life<=0||state.b.life<=0?'KO':'time',
                   winner:state.roundWinner,life:[state.a.life,state.b.life]});
  }
  return {finished:state.finished,frames:state.frame,winner:state.winner,score:[state.a.wins,state.b.wins],
          rounds, reports,engineEnds:state.metrics.matchEnd,weakContacts:state.metrics.weakContacts||0,bossPhases:state.metrics.bossPhase||0,
          minLife,stationary:!!state.b.f.controllerRequirements?.stationary,zoom:view.zoom,minDistance:Math.round(nearest),meanDistance:Math.round(distanceSum/fightFrames),actions};
})`,host,{filename:'veilbreak-headless-bout.js'});

test('VEILBREAK completes each of the 40 campaign matchups on normal rules via real CPU input',()=>{
  assert.equal(route.length,40);
  assert.equal(new Set(route.map(e=>e.opponentId)).size,40);
  const bouts=[];
  for(const [index,entry] of route.entries()){
    const config=encounterConfig(catalog,lead,'campaign',index);
    config.seed=20261212+index;
    const a=byId.get(config.fighterId), b=byId.get(config.opponentId);
    assert.equal(config.mode,'cpu');
    assert.equal(config.difficulty,'normal');
    assert.equal(config.duo,false);
    assert.equal(config.stageId,entry.stageId);
    assert.equal(b.id,entry.opponentId);
    const silhouette=(f)=>({...bounds[f.id],pivot:f.costumes?.find(c=>c.sprite===f.sprite)?.pivot});
    const result=play(config,structuredClone(a),structuredClone(b),{
      ['0:'+a.id]:silhouette(a),['1:'+b.id]:silhouette(b)
    });
    bouts.push({index:index+1,stage:entry.stageId,kind:entry.kind,opponent:b.id,seed:config.seed,...result});
    assert.ok(result.finished,b.id+' did not resolve within the simulation budget');
    assert.equal(result.reports,1,b.id);
    assert.equal(result.engineEnds,1,b.id);
    assert.ok([0,1].includes(result.winner),b.id);
    assert.equal(result.score[result.winner],2,b.id);
    assert.ok(Number.isFinite(result.minDistance)&&result.minDistance>=0,b.id);
    assert.ok(result.rounds.length>=2,b.id);
    if(entry.kind==='boss')assert.ok(result.bossPhases>=1,b.id);
  }
  const rounds=bouts.flatMap(b=>b.rounds);
  const report={schema:'veilbreak.campaign-bouts/1',fighter:lead.selected,difficulty:lead.difficulty,
    method:'Independent campaign encounters. Engine CPU controls both sides. One deterministic seed per matchup. No save mutation or forced outcomes.',
    hashes,completed:bouts.length,leadWins:bouts.filter(b=>b.winner===0).length,
    opponentWins:bouts.filter(b=>b.winner===1).length,rounds:rounds.length,
    undamagedLead:bouts.filter(b=>b.minLife[0]===10000).length,
    undamagedOpponents:bouts.filter(b=>b.minLife[1]===10000).length,
    timeouts:rounds.filter(r=>r.reason==='time').length,frames:bouts.reduce((n,b)=>n+b.frames,0),bouts};
  assert.ok(report.leadWins>0&&report.opponentWins>0,'Both sides must have winning matchups');
  assert.ok(report.timeouts < rounds.length/2,'Most rounds must end before the clock runs out');
  assert.equal(report.undamagedLead,0);
  assert.equal(report.undamagedOpponents,0);
  assert.ok(bouts.some(b=>b.stationary));
  if(process.env.CQC_RECORD_BOUTS==='1')
    writeFileSync(new URL('../'+evidence+'bouts.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
});

function duel(foe,mode,difficulty){
  const a=byId.get(lead.selected);
  return play({mode,difficulty,duo:false,opponentId:foe.id,seed:20261212},structuredClone(a),structuredClone(foe),{
    ['0:'+a.id]:{...bounds[a.id],pivot:a.costumes[0].pivot},['1:'+foe.id]:bounds[foe.id]
  });
}

test('All 40 passive training opponents hold their initial position without input',()=>{
  for(const foe of [...catalog.enemies,...catalog.bosses]){
    assert.equal(duel(foe,'training','normal').idleFrames,240,foe.id);
  }
});

test('Recruit and veteran retain their round targets with a stationary opponent and a giant boss',()=>{
  const fixed=catalog.enemies.find(f=>f.controllerRequirements?.stationary);
  const giant=byId.get('vb_boss_drydock_goliath');
  assert.ok(fixed&&giant);
  for(const foe of [fixed,giant])for(const [difficulty,wins] of [['recruit',1],['veteran',3]]){
    const result=duel(foe,'cpu',difficulty);
    assert.ok(result.finished,foe.id);
    assert.equal(result.score[result.winner],wins,foe.id);
  }
});

function campaignBout(agent,index,series=0){
  const config=encounterConfig(catalog,{...freshSave(),selected:agent.id},'campaign',index);
  config.seed=20261212+series*100007+index;
  const rival=byId.get(config.opponentId);
  const result=play(config,structuredClone(agent),structuredClone(rival),{
    ['0:'+agent.id]:{...bounds[agent.id],pivot:agent.costumes[0].pivot},['1:'+rival.id]:bounds[rival.id]
  });
  assert.equal(result.finished,true,rival.id);
  assert.equal(result.engineEnds,1,rival.id);
  assert.equal(result.reports,1,rival.id);
  return {opponent:rival.id,seed:config.seed,...result};
}

test('Blind Ledger can close into normal attacks against patrols, mobile bosses and large machines',()=>{
  const agent=byId.get('vb_blind_ledger');
  for(const id of ['vb_enemy_quay_patrol','vb_boss_gatekeeper_vey','vb_boss_rail_warden','vb_boss_drydock_goliath','vb_boss_custodian_k8']){
    const index=route.findIndex(row=>row.opponentId===id);
    assert.ok(index>=0);
    const bout=campaignBout(agent,index);
    assert.ok(bout.minDistance<=agent.combat.moves.light.reach,id);
    assert.ok(bout.actions[0].light>0,id);
    assert.ok(bout.actions[0].specialBack>0,id);
  }
});

// Optional offline audit. Keep the 1,200 full simulations out of the default CI budget.
if(process.env.CQC_RECORD_MATRIX==='1'){
  test('sample every agent and opponent in three independent normal campaign runs',()=>{
    const matrix={hashes,games:0,rounds:0,timeouts:0,noDamage:0,weakContacts:0,agents:[]};
    for(const agent of catalog.fighters){
      const row={agent:agent.id,wins:0,opponents:[]};
      for(const [index,entry] of route.entries()){
        const match={opponent:entry.opponentId,wins:0,rounds:0,timeouts:0,weakContacts:0};
        for(let series=0;series<3;series++){
          const bout=campaignBout(agent,index,series);
          if(bout.winner===0){match.wins++;row.wins++;}
          if(bout.minLife.includes(10000))matrix.noDamage++;
          match.rounds+=bout.rounds.length;
          match.timeouts+=bout.rounds.filter(r=>r.reason==='time').length;
          match.weakContacts+=bout.weakContacts;
          matrix.games++;
        }
        matrix.weakContacts+=match.weakContacts;
        matrix.rounds+=match.rounds;
        matrix.timeouts+=match.timeouts;
        row.opponents.push(match);
      }
      matrix.agents.push(row);
    }
    assert.equal(matrix.games,1200);
    writeFileSync(new URL('../'+evidence+'matrix.json',import.meta.url),JSON.stringify(matrix,null,2)+'\n');
  });
}
