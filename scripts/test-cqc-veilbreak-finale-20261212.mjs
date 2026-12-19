import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const file = path => readFileSync(new URL(path, root));
const evidence = path => JSON.parse(file('docs/cqc-reprise/2026-12-12/encore/' + path));
const binary = path => file('public/cqc/' + path);
const source = name => binary('originals/veilbreak/battle-' + name + '.js').toString();
const hash = data => createHash('sha256').update(data).digest('hex');
const game = JSON.parse(binary('data/veilbreak-content.json'));
const [first, second] = game.fighters;
const machine = game.bosses.find(a => a.visual.kind === 'machine');
const state = (winner=0, a=first, b=second) => ({winner, finished:true, a:{f:a}, b:{f:b}});

function runtime(localStorage) {
  const box = {localStorage};
  runInNewContext(source('finale'), box);
  return box.VeilbreakFinale;
}

test('the 30 victory plates are distinct, linked and retain the generated image dimensions', () => {
  const {assets} = evidence('finale/admission.json');
  const {generatedArtCounts:counts, reconciliationEncore:pass} = game.production;
  assert.equal(assets.length, 30);
  assert.equal(counts.victoryScenes, assets.length);
  assert.equal(pass.currentNativeImages, pass.previousNativeImages + assets.length + counts.servicePoseSheets);
  assert.equal(counts.total, pass.currentNativeImages + counts.outfitPoseSheets + counts.walkSheets + counts.defenseSheets + counts.lowSheets + counts.attitudeSheets+counts.jumpSheets+counts.impulseSheets);
  for (const field of ['sha256','id','path','nativeSHA256']) {
    assert.equal(new Set(assets.map(r => r[field])).size, 30, field);
  }
  for (const agent of game.fighters) {
    assert.equal(agent.neutralisations.length, 3);
    for (const [i, scene] of agent.neutralisations.entries()) {
      const row = assets.find(r => r.id === scene.id);
      assert.equal(scene.status, 'illustrated_victory_sequence');
      assert.equal(row.actorId, agent.id);
      assert.equal(row.reference, agent.sprite);
      assert.equal(row.referenceSha256, hash(binary(agent.sprite)));
      assert.equal(row.index, i);
      assert.equal(row.path, scene.imageAsset);
      const data = binary(row.path);
      assert.equal(row.sha256, hash(data));
      assert.equal(row.bytes, data.length);
      assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8 ');
      assert.equal(data.readUInt16LE(26) & 16383, row.width);
      assert.equal(data.readUInt16LE(28) & 16383, row.height);
      assert.ok(row.width >= 1500 && Math.abs(row.width / row.height - 16/9) < .02);
    }
  }
});

test('each agent has three contact points and six distinct human and machine outcomes', () => {
  const api = runtime();
  assert.equal(api.duration, 3200);
  assert.equal(JSON.stringify(api.cues), JSON.stringify([['start',0],['contact',960],['release',2150]]));
  const outcomes = new Set();
  for (const agent of game.fighters) {
    for (const [i, scene] of agent.neutralisations.entries()) {
      const [effect,x,y] = api.plates[agent.id][i];
      assert.ok(effect && x>0 && x<1 && y>0 && y<1);
      const human = agent === first ? second : first;
      for (const rival of [machine,human]) {
        const clip = api.plan(agent,rival,i);
        assert.equal(clip.action,scene);
        assert.equal(clip.opponent,rival);
        assert.equal(clip.machine,rival===machine);
        const summary = api.reports[agent.id][i][Number(clip.machine)];
        assert.ok(summary.length > 6 && summary.length < 36);
        outcomes.add(clip.action.id+'-'+clip.machine);
      }
    }
  }
  assert.equal(outcomes.size,60);
  assert.equal(api.plan(first,second,3),null);
  assert.equal(api.plan(first,null,0),null);
});

test('only confirmed wins play and each player rotates their own active agent', () => {
  const api = runtime();
  for (const s of [null, state(-1), state(2), {...state(),finished:false}, state(0,machine)]) {
    assert.equal(api.choose(s,'cpu'),null);
  }
  assert.equal(api.choose(state(),'training'),null);
  for (const i of [0,1,2,0]) assert.equal(api.choose(state(),'local').index,i);
  const reverse = api.choose(state(1,second,first),'local');
  assert.equal(reverse.index,0);
  assert.equal(reverse.side,1);
  assert.equal(reverse.winner,first);
  assert.equal(api.choose(state(0,second,first),'local').index,0);
});

test('explicit selection, disable, stale preferences and blocked storage preserve independent rotation', () => {
  const key = 'cqc.veilbreak.final.v1.0.'+first.id;
  const store = new Map([[key,'off']]);
  const api = runtime({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)});
  assert.equal(api.choose(state(),'campaign'),null);
  store.set(key,first.neutralisations[2].id);
  assert.equal(api.choose(state(),'campaign').index,2);
  assert.equal(api.choose(state(),'campaign').index,2);
  store.set(key,'invalid');
  assert.equal(api.choose(state(),'campaign').index,0);
  const quota = runtime({getItem:k=>store.get(k),setItem(){throw Error('quota');}});
  assert.equal(quota.choose(state(),'campaign').index,1);
  assert.equal(quota.choose(state(),'campaign').index,2);
});

test('ten verified original service sheets stay exclusive to their own costume and light action', async () => {
  const proof=evidence('poses/report.json');
  const box={};
  runInNewContext(source('poses'),box);
  const api=box.VeilbreakPoses;
  assert.equal(proof.admitted,10);
  assert.equal(proof.admitted,game.production.generatedArtCounts.servicePoseSheets);
  assert.equal(proof.poses,30);
  assert.deepEqual([...proof.arena].sort(),game.fighters.map(f=>f.id).sort());
  const paths=game.fighters.flatMap(f=>f.costumes.map(c=>c.sprite));
  const packs=await api.load(paths,async path=>{
    const row=proof.data.find(r=>r.path===path);
    const data=binary(path);
    assert.equal(row.sha256,hash(data));
    return {image:{naturalWidth:data.readUInt32BE(16),naturalHeight:data.readUInt32BE(20)}};
  });
  assert.equal(packs.size,10);
  for (const f of game.fighters) {
    const def={startup:5,active:3,recovery:9};
    const p={life:10,f,attack:{name:'light',def,t:1}};
    const cell=()=>api.frame(packs,p,{path:f.sprite});
    for (const [t,phase] of [[1,'anticipation'],[5,'active'],[8,'recovery'],[17,undefined]]) {
      p.attack.t=t;
      assert.equal(cell()?.phase,phase);
    }
    p.attack.t=5;
    for(const c of f.costumes.slice(1))assert.equal(api.frame(packs,p,{path:c.sprite}),null);
    p.hit=1;
    assert.equal(cell(),null);
    p.hit=0;
    p.attack.name='heavy';
    assert.equal(cell(),null);
  }
});
