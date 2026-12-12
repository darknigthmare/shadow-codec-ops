import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const root=new URL('../public/cqc/',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const game=JSON.parse(read('data/veilbreak-content.json'));
const vb='originals/veilbreak/';
const rigIds=['vb_boss_stilt_04','vb_boss_drydock_goliath','vb_boss_custodian_k8'];
const rigs=rigIds.map(id=>game.bosses.find(b=>b.id===id));
const agent=game.fighters[0];

function setup(boss,options={},withArena=true){
  const window=vm.createContext({});
  const libs=['src/cqc-pass8-combat-engine.js'];
  if(withArena)libs.unshift(vb+'battle-space.js',vb+'rig-panels.js');
  for(const path of libs)vm.runInContext(read(path),window,{filename:path});
  const engine=window.CQCCombat048Pass8,plates=window.VeilbreakPanels;
  const s=engine.create(agent,boss,{skipIntro:true,...options});
  const update=()=>plates?.advance(s,[s.a,s.b],new Map(),null,false,()=>0,engine.FLOOR);
  const strike=(level,n=400,slot=level)=>{
    s.b.hit=0;s.b.blockstun=0;s.b.comboHits=0;
    return engine.damage(s,s.a,s.b,{kind:'melee',level,slot,damage:n,tag:'strike'}).amount;
  };
  const walk=(extra={})=>{
    const x=s.b.x;
    engine.step(s,[engine.empty(),{...engine.empty(),left:true,...extra}]);
    update();
    return x-s.b.x;
  };
  update();
  return {s,engine,plates,update,strike,walk,health:()=>plates.condition(s.b)};
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);

for(const [i,boss] of rigs.entries()){
  const bonus=[1.16,1.14,1.18][i],movement=[.78,.82,.80][i];
  test(boss.name+' exposes only subsequent unguarded non-low contacts, even if art failed',()=>{
    const {s,health,strike,update}=setup(boss);
    const fresh=setup(boss);
    const actual=strike('mid',5200);update();
    assert.equal(actual,fresh.strike('mid',5200));
    assert.deepEqual([...health().broken],[true,false]);
    assert.equal(health().movement,1);
    assert.equal(health().exposure,bonus);
    assert.equal(strike('high'),Math.round(fresh.strike('high')*bonus));
    assert.equal(strike('low'),fresh.strike('low'));
    assert.equal(strike('mid',400,'low'),fresh.strike('mid',400,'low'));
    s.b.block=fresh.s.b.block=true;
    assert.equal(strike('high'),fresh.strike('high'));
    s.b.block=fresh.s.b.block=false;
    assert.equal(strike('throw'),fresh.strike('throw'));
    const prev=s.a.stats.damage,life=s.b.life;
    assert.equal(strike('mid',9999),life);
    assert.equal(s.b.life,0);assert.equal(s.a.stats.damage-prev,life);
    assert.equal(s.events.at(-1).amount,life);
  });
  test(boss.name+' reduces intentional ground travel after lower failure and releases it on reset',()=>{
    for(const input of [{},{dash:true},{guard:true}]){
      const {s,strike,update,health,walk,engine}=setup(boss);
      strike('low',4500);update();
      assert.deepEqual([...health().broken],[false,true]);
      assert.equal(health().movement,movement);
      assert.equal(health().exposure,1);
      const old=s.b;
      old.hit=0;old.vx=0;
      const base=setup(boss).walk(input);
      assert.ok(base>0);near(walk(input),base*movement);
      engine.reset(s);update();
      assert.notEqual(s.b,old);
      assert.deepEqual([...health().wear],[0,0]);
      assert.equal(health().movement,1);
    }
  });
  test(boss.name+' preserves low and high damage within one frame and resets after training recovery',()=>{
    const trial=order=>{
      const {s,health,update,strike,engine}=setup(boss,{training:true,autoheal:true});
      for(const level of order)strike(level,1000);
      update();
      const p=health();
      const wear=[...p.wear];
      p.wear[0]=1;assert.notEqual(health().wear[0],1);
      update();assert.deepEqual([...health().wear],wear);
      for(let f=0;f<151;f++){engine.step(s);update();}
      assert.equal(s.b.life,s.b.max);
      assert.deepEqual([...health().wear],[0,0]);
      return wear;
    };
    const combined=trial(['low','high']);
    const reversed=trial(['high','low']);
    assert.ok(combined.every(n=>n>0));
    assert.deepEqual(combined,reversed);
    const high=trial(['high','high']),low=trial(['low','low']);
    for(let j=0;j<2;j++)near(combined[j],(low[j]+high[j])/2);
  });
}

test('Normal actors and duel instances without the VEILBREAK adapter preserve movement and contact values',()=>{
  const party=game.fighters.concat(game.enemies,game.bosses.filter(b=>!rigIds.includes(b.id)));
  for(const fighter of party){
    const isolated=setup(fighter,{},false);
    const arena=setup(fighter);
    assert.equal(arena.health(),null);
    const direction={left:true};
    isolated.walk(direction);arena.walk(direction);
    near(isolated.s.b.vx,arena.s.b.vx);
    assert.equal(isolated.strike('high'),arena.strike('high'));
    assert.equal(isolated.strike('low'),arena.strike('low'));
  }
});

import {createHash} from 'node:crypto';
import {verify} from '../docs/cqc-reprise/2026-12-12/breakwater/walk/verify.mjs';
const proofs=new URL('../docs/cqc-reprise/2026-12-12/breakwater/',import.meta.url);
const proof=file=>JSON.parse(readFileSync(new URL(file,proofs),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
test('Every walk sheet belongs to the exact selected sprite and uses a separate native image',async()=>{
  const report=proof('walk/report.json'),qa=proof('walk/qa.json');
  const batch=game.production.reconciliationBreakwater,art=game.production.generatedArtCounts;
  assert.equal(art.total,art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets+art.defenseSheets+art.walkSheets+game.production.reconciliationTide.currentNativeImages);
  assert.equal(batch.currentNativeImages+art.defenseSheets+art.lowSheets+art.attitudeSheets+art.jumpSheets+art.impulseSheets,art.total);
  assert.equal(batch.walkSheets,90);
  assert.equal(batch.walkOutfits,80);
  assert.equal(batch.walkPoses,360);
  assert.equal(batch.walkSheets,report.files);
  assert.equal(batch.walkOutfits,report.outfits);
  assert.equal(batch.walkPoses,report.poses);
  assert.deepEqual(report.pending,[]);
  const seen=new Set(),looks=[];
  for(const f of game.fighters){
    for(const [k,c] of f.costumes.entries()){
      looks.push(c.id);
      const sheets=report.data.filter(s=>s.id===c.id);
      assert.equal(sheets.length,k===0?2:1);
      const original=sha(readFileSync(new URL(c.sprite,root)));
      for(const row of sheets){
        assert.equal(row.fighter,f.id);
        assert.equal(row.sprite,c.sprite);
        assert.equal(row.originalSha,original);
        assert.equal(row.path,vb+'assets/walk/'+(k?c.id:f.id)+(row.between?'_between':'')+'.png');
        const bytes=readFileSync(new URL(row.path,root));
        assert.equal(sha(bytes),row.sha256);
        assert.equal(bytes.readUInt32BE(16),row.sheet.W);
        assert.equal(bytes.readUInt32BE(20),row.sheet.H);
        assert.equal(bytes[25],6);
        assert.equal(row.cells.length,4);
        seen.add(row.sha256);
      }
    }
  }
  assert.equal(seen.size,90);
  assert.deepEqual(qa.arena.slice().sort(),looks.sort());
  assert.deepEqual(qa.errors,[]);
  const result=await verify(read(vb+'battle-walk.js'),report,game.fighters);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),qa.checks);
});
test('Movement room uses the arena pose and sole geometry on touch and desktop',()=>{
  for(const page of ['index.html','battle.html']){
    const html=read(vb+page);
    const order=['battle-outfit-poses','battle-poses','battle-walk','battle-ground',page==='index.html'?'veilbreak':'battle'];
    let prev=-1;
    for(const part of order){
      const offset=html.indexOf('src="'+part+'.js"');
      assert.ok(offset>prev,part);
      prev=offset;
    }
  }
  const screen=proof('menu/proof.json');
  assert.equal(screen.actors.length,80);
  assert.equal(screen.actors.reduce((n,r)=>n+r.frames,0),360);
  assert.ok(screen.actors.every(r=>r.frames===r.unique&&r.min>500));
  assert.equal(screen.layouts.length,16);
  assert.ok(screen.layouts.every(v=>v.inside&&!v.issues.length&&!v.vertical&&!v.horizontal));
  assert.deepEqual(screen.errors,[]);
  assert.equal(screen.checks.length,3);
  assert.equal(proof('../cadence/audio/steps/audit.json').sourceSHA256,sha(read(vb+'battle-audio.js')));
  assert.equal(proof('../riptide/effects/probe.json').moduleSHA256,sha(read(vb+'battle-fx.js')));
});
