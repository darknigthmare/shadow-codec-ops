/* Engine and campaign path. Only the portal DOM and storage calls are stubbed. */
import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {freshSave,profile,acceptResult} from '../../../../../public/cqc/originals/veilbreak/campaign.js';
import '../../../../../public/cqc/src/cqc-p74-tag-team.js';
import '../../../../../public/cqc/src/cqc-pass8-combat-engine.js';
import '../../../../../public/cqc/originals/veilbreak/battle-finale.js';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const {fighters}=JSON.parse(readFileSync(new URL('data/veilbreak-content.json',root)));
const [a,b,c,d]=fighters;
const E=globalThis.CQCCombat048Pass8;
const trace={matches:[],portal:[],timeouts:[]};

function game(duo,rounds,options={}){
  return E.create(a,b,{skipIntro:true,seconds:1/60,veilbreakDraws:true,rounds,
    ...(duo?{teams:[[a,c],[b,d]]}:{}),...options});
}
function wait(s,count){for(let i=0;i<count;i++)E.step(s);}
function score(s){return [s.a.wins,s.b.wins];}
function checkScore(s,totals){
  assert.deepEqual(score(s),totals);
  if(s.teams)for(const [side,team] of s.teams.entries()){
    assert.equal(team.wins,totals[side]);
    assert.ok(team.members.every(p=>p.wins===team.wins));
  }
}
// X is an untouched, tied clock. A and B have an advantage of exactly one HP.
function play(duo,rounds,sequence,winner,collect=false){
  const s=game(duo,rounds);
  const rec={duo,rounds,sequence,steps:[]};
  const points=[0,0];
  let streak=0;
  for(const [index,marker] of [...sequence].entries()){
    assert.equal(s.phase,'fight');
    assert.equal(s.round,index+1);
    assert.equal(s.drawStreak,streak);
    assert.equal(s.matchDecided,false);
    const side=marker==='A'?0:marker==='B'?1:-1;
    if(side===0)s.b.life--;
    if(side===1)s.a.life--;
    E.step(s);
    if(side>=0)points[side]++;
    streak=side<0?streak+1:0;
    const final=index===sequence.length-1;
    assert.equal(s.phase,'roundEnd');
    assert.equal(s.phaseT,90);
    assert.equal(s.roundWinner,side);
    assert.equal(s.drawStreak,streak);
    assert.equal(s.matchDecided,final);
    assert.equal(s.events.at(-1).type,'roundEnd');
    assert.equal(s.events.at(-1).winner,side);
    assert.equal(s.events.at(-1).actor,side);
    checkScore(s,points);
    rec.steps.push({round:s.round,roundWinner:s.roundWinner,score:score(s),streak:s.drawStreak,decided:s.matchDecided});
    wait(s,89);
    assert.equal(s.finished,false);
    assert.equal(s.winner,null);
    E.step(s);
    assert.equal(s.finished,final);
    if(!final){
      assert.equal(s.phase,'intro');
      assert.equal(s.roundWinner,null);
      checkScore(s,points);
      wait(s,90);
    }
  }
  assert.equal(s.winner,winner);
  assert.equal(s.metrics.drawnRounds??0,sequence.split('X').length-1);
  assert.equal(s.metrics.roundEnd,sequence.length);
  assert.equal(s.metrics.matchEnd,1);
  assert.equal(s.events.at(-1).type,'matchEnd');
  assert.equal(s.events.at(-1).actor,winner);
  checkScore(s,points);
  const frame=s.frame;
  wait(s,180);
  assert.equal(s.frame,frame);
  assert.equal(s.metrics.matchEnd,1);
  if(winner===-1)assert.equal(globalThis.VeilbreakFinale.choose(s,'local'),null);
  if(collect)trace.matches.push({...rec,winner:s.winner,frames:frame,drawn:s.metrics.drawnRounds??0});
  return s;
}

for(const duo of [false,true]){
  const mode=duo?'2v2':'1v1';
  for(const [rounds,sequence,winner] of [
    [1,'X',-1],[2,'XX',-1],[2,'ABX',-1],[3,'AABBX',-1],
    [2,'AXX',0],[2,'BXX',1],[3,'ABAXX',0],[3,'BABXX',1],
    [2,'XAXBX',-1],[2,'XAXA',0],[2,'XBXB',1],[2,'BAA',0],[3,'AABBB',1]
  ])test(mode+' first to '+rounds+', '+sequence+' ends once, with correct points and round transitions',
    ()=>play(duo,rounds,sequence,winner,true));

  test(mode+' timeout with full timer and untouched actors ends on the second tie',()=>{
    const s=game(duo,2,{seconds:99,skipIntro:false});
    const frames=100+99*60+90+90+99*60+90;
    wait(s,frames);
    assert.equal(s.finished,true);
    assert.equal(s.frame,frames);
    assert.equal(s.winner,-1);
    assert.equal(s.drawStreak,2);
    assert.equal(s.metrics.matchEnd,1);
    checkScore(s,[0,0]);
    trace.timeouts.push({mode,frames:s.frame,score:score(s),winner:s.winner});
  });
  test(mode+' unbounded clock and training stay open',()=>{
    for(const options of [{seconds:0},{training:true}]){
      const s=game(duo,1,options);
      wait(s,300);
      assert.equal(s.phase,'fight');
      assert.equal(s.finished,false);
      assert.equal(s.metrics.drawnRounds,undefined);
    }
  });
  test(mode+' unequal negative health on simultaneous KO cannot select a winner',()=>{
    const s=game(duo,1,{seconds:0});
    s.a.life=-6;s.b.life=-25;
    if(duo)for(const team of s.teams)team.members[1].life=0;
    E.step(s);
    assert.equal(s.roundWinner,-1);
    wait(s,90);
    assert.equal(s.winner,-1);
    assert.equal(s.events.at(-1).actor,-1);
    checkScore(s,[0,0]);
  });
  test(mode+' clearing scores starts a new tie sequence',()=>{
    const s=game(duo,2);
    E.step(s);
    assert.equal(s.drawStreak,1);
    E.reset(s,{keepWins:false});
    assert.equal(s.drawStreak,0);
    assert.equal(s.matchDecided,false);
    wait(s,91);
    assert.equal(s.drawStreak,1);
    assert.equal(s.matchDecided,false);
  });
  test(mode+' legacy play continues indefinitely without opt-in',()=>{
    for(const value of [false,undefined,'true',1]){
      const s=game(duo,1,{veilbreakDraws:value});
      wait(s,181*4);
      assert.equal(s.round,5);
      assert.equal(s.finished,false);
      assert.equal(s.winner,null);
      assert.equal('drawStreak' in s,false);
      assert.equal('matchDecided' in s,false);
      assert.equal(s.metrics.drawnRounds,undefined);
      checkScore(s,[0,0]);
    }
  });
}
test('Both active light hits on the same step count as a real double KO',()=>{
  const s=E.create(a,a,{rounds:1,veilbreakDraws:true,skipIntro:true});
  s.a.x=550;s.b.x=620;s.a.life=s.b.life=50;
  E.step(s,[{slot:'light'},{slot:'light'}]);
  wait(s,a.combat.moves.light.startup-1);
  const impacts=s.events.filter(e=>e.type==='damage');
  assert.deepEqual(impacts.map(e=>e.actor),[0,1]);
  assert.equal(impacts[0].frame,impacts[1].frame);
  assert.deepEqual([s.a.life,s.b.life],[0,0]);
  assert.equal(s.roundWinner,-1);
  wait(s,90);
  assert.equal(s.winner,-1);
  trace.doubleKO={frame:impacts[0].frame,amounts:impacts.map(e=>e.amount),winner:s.winner};
});
test('Team timeout tolerates one unit of floating-point error, not one missing HP',()=>{
  for(const delta of [-1,0,1]){
    const s=game(true,1);
    s.a.life=5000;s.teams[0].members[1].life=5016;
    s.b.life=5001;s.teams[1].members[1].life=5015+delta;
    if(!delta)assert.notEqual(globalThis.CQC_P74_TEAMS.vitality(s,0),globalThis.CQC_P74_TEAMS.vitality(s,1));
    wait(s,91);
    assert.equal(s.winner,delta===0?-1:delta>0?1:0);
  }
});
test('A double knockout of the two active fighters alone still hands off to the reserves',()=>{
  const s=game(true,1,{seconds:99});
  s.a.life=s.b.life=0;
  wait(s,globalThis.CQC_P74_TEAMS.RULES.knockoutDelay);
  assert.equal(s.phase,'fight');
  assert.equal(s.a.f.id,c.id);
  assert.equal(s.b.f.id,d.id);
  assert.equal(s.drawStreak,0);
});

const portal=readFileSync(new URL('originals/veilbreak/veilbreak.js',root),'utf8');
const onResult=portal.slice(portal.indexOf('function onResult('),portal.indexOf('\nfunction setup('));
for(const [mode,index] of [['local',0],['cpu',0],['campaign',39],['bossrush',19]]){
  test(mode+' handles the real draw without awarding a win, replay, or next encounter',()=>{
    const s=play(false,2,'ABX',-1);
    const message={winner:s.winner,metrics:s.metrics,frames:s.frame,mode:mode==='local'?'local':'cpu'};
    const save=freshSave(),p=profile(save,a.id);
    p.campaign=39;p.bossrush=19;
    const initial=structuredClone(save);
    const nodes={},context={
      active:{mode,index,fighterId:a.id,config:{opponentId:b.id}},save,acceptResult,
      routes:{campaign:Array(40).fill({title:'Dernière étape'}),bossrush:Array(20).fill({title:'Dernier contrat'})},
      all:()=>fighters,persist:()=>{},syncSelection:()=>{},resultRun:null,
      closeBattle:()=>{context.active=null;},
      $:id=>nodes[id]??={opened:0,showModal(){this.opened++;}}
    };
    runInNewContext(onResult,context);
    context.onResult(message,true);
    context.onResult(message,true);
    assert.equal(nodes.resultDialog.opened,1);
    assert.equal(nodes.resultTitle.textContent,'Égalité.');
    assert.equal(nodes.resultKicker.textContent,mode==='local'?'VERSUS LOCAL':'MATCH NUL');
    assert.equal(nodes.resultNext.hidden,true);
    assert.equal(context.resultRun.advanced,false);
    assert.deepEqual(save,initial);
    trace.portal.push({mode,title:nodes.resultTitle.textContent,kicker:nodes.resultKicker.textContent,
      detail:nodes.resultText.textContent,next:!nodes.resultNext.hidden,advanced:context.resultRun.advanced});
  });
}
after(()=>{
  if(process.env.CQC_DRAW_WRITE==='1')writeFileSync(new URL('draw.json',import.meta.url),JSON.stringify(trace)+'\n');
  else assert.deepEqual(trace,JSON.parse(readFileSync(new URL('draw.json',import.meta.url))));
});
const chromium=JSON.parse(readFileSync(new URL('browser.json',import.meta.url)));
for(const duo of [false,true])test('Chromium '+(duo?'2v2':'1v1')+' announces each draw once and exposes neither a victory replay nor progress',()=>{
  const r=chromium.sessions.find(v=>v.duo===duo);
  assert.deepEqual(r.errors,[]);
  assert.equal(r.messages.length,1);
  const [m]=r.messages;
  assert.equal(m.finale,false);
  assert.equal(m.result.winner,-1);
  assert.equal(m.result.frames,490);
  assert.equal(m.result.metrics.matchEnd,1);
  assert.equal(m.result.metrics.drawnRounds,2);
  assert.equal(m.trace.options.draws,true);
  assert.deepEqual(m.cadence.wins,[0,0]);
  assert.deepEqual(m.audio,{intro:2,taunt:0,win:0,draw:2,outro:0});
  assert.deepEqual(m.trace.events,[{round:1,final:false,winner:-1},{round:2,final:true,winner:-1}]);
  assert.ok(m.trace.labels.includes('ÉGALITÉ'));
  assert.equal(r.title,'Égalité.');
  assert.equal(r.replay,false);
  assert.equal(r.next,false);
  assert.match(r.campaign,/0\s*\/\s*40/);
});
