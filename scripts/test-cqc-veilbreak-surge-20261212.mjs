import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {verify,phases} from '../docs/cqc-reprise/2026-12-12/surge/defense/verify.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const sha=file=>createHash('sha256').update(read(file)).digest('hex');
const proof=file=>JSON.parse(read('docs/cqc-reprise/2026-12-12/surge/'+file+'.json'));
const vb='public/cqc/originals/veilbreak/';
const game=JSON.parse(read('public/cqc/data/veilbreak-content.json'));
const looks=game.fighters.flatMap(f=>f.costumes);
const {generatedArtCounts:art,reconciliationSurge:pass}=game.production;

test('Defense • four native poses for every registered look, no duplicate sheet or missing registration',async()=>{
  const report=proof('defense/report'),qa=proof('defense/qa');
  assert.equal(pass.previousNativeImages,game.production.reconciliationBreakwater.currentNativeImages);
  assert.equal(art.total,pass.currentNativeImages+art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
  assert.equal(art.total,pass.previousNativeImages+art.defenseSheets+art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets);
  assert.equal(art.defenseSheets,80);
  assert.equal(art.defenseSheets,looks.length);
  assert.equal(pass.outfits,looks.length);
  assert.deepEqual(pass.states,phases);
  assert.equal(pass.defensivePoses,looks.length*phases.length);
  assert.equal(report.poses,pass.defensivePoses);
  assert.deepEqual(report.pending,[]);
  assert.deepEqual(qa.errors,[]);
  assert.equal(qa.reducedMotion,true);
  assert.deepEqual(report.data.map(o=>o.id),looks.map(o=>o.id));
  assert.deepEqual(qa.arena,looks.map(o=>o.id));
  const names=readdirSync(new URL('../'+vb+'assets/defense/',import.meta.url)).sort();
  assert.deepEqual(names,looks.map(c=>c.id+'.png').sort());
  assert.equal(new Set(report.data.map(o=>o.sha256)).size,looks.length);
  for(const outfit of report.data){
    assert.equal(outfit.path,'originals/veilbreak/assets/defense/'+outfit.id+'.png');
    assert.equal(sha('public/cqc/'+outfit.path),outfit.sha256);
    assert.equal(qa.hashes[outfit.id],outfit.sha256);
  }
  const checks=await verify(read(vb+'battle-defense.js').toString(),report,game.fighters);
  assert.deepEqual(checks,qa.checks);
});

test('Both game entries install the same art, and the offline gallery covers all four states',()=>{
  for(const name of ['battle','index']){
    const html=read(vb+name+'.html').toString();
    assert.match(html,/battle-walk\.js[\s\S]*battle-defense\.js[\s\S]*battle-ground\.js/);
  }
  const menu=proof('menu/proof'),portable=proof('menu/portable');
  assert.deepEqual(menu.errors,[]);
  assert.deepEqual(menu.actors.map(x=>x.id),looks.map(c=>c.id));
  assert.ok(menu.actors.every(x=>x.defense===4&&x.frames===x.unique&&x.min>500));
  assert.equal(menu.layouts.length,24);
  for(const mode of ['walk','light','defense']){
    const layouts=menu.layouts.filter(x=>x.mode===mode);
    assert.equal(new Set(layouts.map(x=>x.width)).size,8);
    assert.ok(layouts.every(x=>x.inside&&!x.horizontal&&!x.vertical&&!x.issues.length));
  }
  assert.deepEqual(portable.errors,[]);
  assert.equal(portable.agents,game.fighters.length);
  assert.equal(portable.stages,game.stages.length);
  assert.equal(portable.images,game.stages.length+looks.length);
  assert.equal(portable.defense,looks.length*4);
});

test('Both ricochet sounds on each panel have been measured on the current audio bus',()=>{
  const audit=proof('../cadence/audio/debris/audit');
  assert.equal(audit.sourceSHA256,sha(vb+'battle-audio.js'));
  assert.equal(audit.rows.length,pass.deflectionSounds);
  assert.equal(pass.deflectionSounds,pass.detachablePanels*2);
  assert.equal(audit.live.debrisCues,pass.deflectionSounds);
  assert.deepEqual(audit.errors,[]);
});

// A controlled test with two eligible actors sharing a team slot, plus an
// ally and a knocked out rival. Only the two live rivals may intercept.
for(const face of [-1,1])test('Plate sweep isolates teams, paused frames and reset, facing '+face,async()=>{
  const env={};
  for(const file of ['rig-joints','stilt-rig','battle-machines','rig-panels']){
    runInNewContext(read(vb+file+'.js').toString(),env);
  }
  const {VeilbreakPanels:api,VeilbreakMachinery:machinery}=env;
  const id='vb_boss_stilt_04',floor=1300;
  env.VeilbreakSpace={shape:()=>({w:1000,h:1000,pivot:.47,radius:295,lift:0})};
  const packs=await machinery.load([id],async path=>({image:path}));
  const boss={x:1700,y:floor,face,slot:1,f:{id},max:10000,life:10000,hit:0};
  const actor=(actorId,slot=0,life=100)=>({x:1700,actorId,slot,f:{id:'vb_latch'},life});
  const player=actor('lead'),reserve=actor('relief'),ally=actor('friend',1),ko=actor('down',0,0);
  reserve.blockstun=4;
  const actors=[boss,ally,ko,player,reserve];
  const state={a:player,b:boss,round:1,phase:'fight',frame:0,events:[]};
  const sounds=[];
  const advance=()=>api.advance(state,actors,packs,{debrisCue:(...args)=>sounds.push(args)},false,()=>0,floor,
    p=>{assert.ok(p===player||p===reserve);return {x:0,y:-800,w:3500,h:2200};});
  const tick=()=>{state.frame++;machinery.advance(state,[boss]);advance();};
  tick();boss.life=4900;tick();
  const frozen=api.snapshot(state,true)[0];
  assert.ok(frozen.resting);
  tick();advance();advance();
  assert.equal(sounds.length,1);
  tick();assert.equal(sounds.length,2);
  assert.deepEqual(sounds,[[id,0,false],[id,0,true]]);
  const sample=api.snapshot(state)[0];
  assert.equal(sample.touches[0].actorId,'lead');
  assert.equal(sample.touches[1].actorId,'relief');
  sample.touches[0].actorId='changed';
  assert.equal(api.snapshot(state)[0].touches[0].actorId,'lead');
  for(let i=0;i<100;i++){
    player.x+=face*8;tick();
    assert.ok(api.snapshot(state)[0].clearance>=-1e-8);
  }
  const rest=api.snapshot(state)[0];
  assert.ok(rest.resting&&rest.supports>=2);
  assert.equal(api.snapshot(state,true)[0].x,frozen.x);
  assert.equal(sounds.length,2);
  assert.equal(player.life,100);assert.equal(reserve.life,100);
  state.round++;boss.life=boss.max;tick();
  assert.equal(api.snapshot(state).length,0);
});
