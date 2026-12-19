/* Recheck the recorded browser observations without opening a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const span=([lo,hi])=>hi-lo;
const validate=d=>[d.x,d.y,d.angle,d.clearance].every(Number.isFinite);

test('Touch pause, techniques, instructions and resume at six portal sizes',()=>{
  const mobile=JSON.parse(readFileSync(new URL('mobile.json',import.meta.url)));
  assert.deepEqual(mobile.errors,[]);
  assert.deepEqual(mobile.layouts.map(r=>r.frame),[[320,520],[390,844],[568,272],[667,375],[844,390],[1366,768]]);
  for(const layout of mobile.layouts){
    assert.ok(layout.inside&&layout.p1Hidden&&layout.size>=8&&layout.widthOverflow===0);
    assert.ok(layout.fields.every(f=>f.over===0&&f.percent==='100'&&f.labelFits&&f.valueFits));
    const guide=layout.guide;
    assert.ok(guide.inside&&guide.visible&&guide.over===0&&guide.overDialog===0);
    assert.ok(guide.text.includes('14 %')&&guide.text.includes('18 %'));
  }
});


const reports=['arena','collisions'].map(file=>JSON.parse(readFileSync(new URL(file+'.json',import.meta.url))));
assert.deepEqual(reports.map(r=>r.reduced),[false,true]);
for(const report of reports){
const prefix=report.reduced?'Reduced · ':'Normal · ';
test(prefix+'The three matched rigs use the measured code and stage selections',()=>{
  const base=new URL('../../../../../public/cqc/originals/veilbreak/',import.meta.url);
  for(const [name,sha] of Object.entries(report.digests)){
    assert.equal(createHash('sha256').update(readFileSync(new URL(name,base))).digest('hex'),sha,name);
  }
  // Pages run concurrently, so startup order is not a property of the fight.
  assert.deepEqual(report.sessions.map(r=>[r.id,r.stage]).sort(),[
    ['vb_boss_custodian_k8','vb_stage_marshalling_yard'],
    ['vb_boss_drydock_goliath','vb_stage_salvage_basin'],
    ['vb_boss_stilt_04','vb_stage_customs_causeway']
  ]);
});
for(const run of report.sessions)test(prefix+run.id+' sheds both panels twice, with a round reset and a local result',()=>{
  assert.equal(run.failure,undefined);
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.qa.issues,[]);
  assert.ok(run.qa.advances>0&&run.qa.drawCalls>0&&run.qa.controls>0);
  assert.deepEqual(run.qa.rounds.map(r=>r.round),[1,2]);
  assert.equal(run.final.boss,run.id);
  assert.deepEqual(run.qa.finished.scores,[2,0]);
  assert.equal(run.qa.finished.frame,run.final.frame);
  assert.equal(run.final.winner,0);assert.ok(run.final.finished);
  assert.equal(run.final.audio,8);
  assert.ok(run.final.damage>0);
  assert.match(run.result.title,/Victoire du joueur 1/i);
  assert.match(run.progress,/0\s*\/\s*40/);
  for(const r of run.qa.rounds){
    assert.equal(r.firstCount,0);assert.equal(r.panels.length,2);
    assert.deepEqual(r.panels.map(p=>p.index).sort(),[0,1]);
    assert.ok(r.drawnGround>0);
    if(report.reduced)assert.equal(r.drawnAir,0);
    else assert.ok(r.drawnAir>0);
    // Chromium rounds the current drawing transform to single precision.
    assert.ok(r.renderError<.001);
    assert.equal(span(r.zoom),0);
    assert.ok(span(r.j1AfterLanding)>50);
    for(const p of r.panels){
      assert.equal(p.id,run.id);
      assert.ok(p.lifeAtRelease>0&&p.maxHealth>p.lifeAtRelease);
      assert.ok(p.airFrames>0&&p.restFrames>20);
      assert.ok([p.release,p.contact,p.rest].every(validate));
      assert.ok(p.release.frame<p.contact.frame&&p.contact.frame<p.rest.frame);
      assert.ok(p.release.clearance>0);
      assert.ok(p.minClearance>=-1e-8&&Math.abs(p.rest.clearance)<1e-8);
      assert.equal(p.maxDrift,0);assert.equal(p.reducedDrift,0);
      assert.equal(p.reduced.frame,p.release.frame);
      assert.ok(p.rest.supports>=2&&p.reduced.supports===p.rest.supports);
      for(const field of ['y','angle'])assert.equal(p.reduced[field],p.rest[field]);
      if(!p.touches.length)assert.equal(p.reduced.x,p.rest.x);
      assert.ok(span(p.restScreenX)<1e-8&&span(p.restScreenY)<1e-8);
    }
  }
});

const profiles={
  vb_boss_stilt_04:{exposure:1.16,movement:.78,speed:3.608},
  vb_boss_drydock_goliath:{exposure:1.14,movement:.82,speed:3.52},
  vb_boss_custodian_k8:{exposure:1.18,movement:.80,speed:3.608}
};
for(const run of report.sessions)test(prefix+run.id+' changes high damage and ground pace independently; reversal on round two',()=>{
  const {exposure,movement,speed}=profiles[run.id];
  const bonus=Math.round((exposure-1)*100),penalty=Math.round((1-movement)*100);
  let impactCount=0;
  for(const lap of run.qa.rounds){
    const high=lap.round===1;
    const order=high?[0,1]:[1,0];
    assert.deepEqual(lap.panels.map(d=>d.index),order);
    const [normal,single,both]=lap.groups;
    assert.deepEqual(lap.groups.map(e=>e.count),[0,1,2]);
    assert.deepEqual(normal.first.wear,[0,0]);
    assert.deepEqual(normal.hud.map(h=>h.value),['100%','100%']);
    assert.ok(normal.impacts.every(h=>high?['high','mid'].includes(h.level):h.level==='low'));
    assert.equal(normal.impacts[0].level,high?'high':'low');
    assert.equal(normal.impacts[0].lost,high?520:390);
    const guide=run.guides.find(g=>g.round===lap.round);
    assert.ok(guide.text.includes(bonus+' %')&&guide.text.includes(penalty+' %'));
    assert.equal(/Coque ouverte/i.test(guide.text),high);
    assert.equal(/Appuis rompus/i.test(guide.text),!high);
    for(const g of lap.groups){
      const disabled=i=>order.indexOf(i)<g.count;
      const broken=[disabled(0),disabled(1)];
      const scalar=broken[0]?exposure:1;
      const pace=broken[1]?movement:1;
      assert.ok(g.publicSamples>0);
      assert.deepEqual(g.first.broken,broken);assert.deepEqual(g.latest.broken,broken);
      assert.equal(g.first.exposure,scalar);assert.equal(g.first.movement,pace);
      assert.equal(g.first.bonus,bonus);assert.equal(g.first.penalty,penalty);
      assert.deepEqual(g.hud.map(h=>h.lost),broken);
      assert.deepEqual(g.hud.map(h=>h.label),['Coque','Appuis']);
      assert.ok(g.walk.length>=8);
      for(const actual of g.walk)assert.ok(Math.abs(actual-speed*pace)<1e-7,'measured '+actual+' expected '+speed*pace);
      for(const h of g.impacts){
        impactCount++;
        assert.equal(h.amount,h.lost);assert.equal(h.exposure,scalar);
        assert.ok(h.lost>0&&h.hp>=0);
      }
    }
    for(const g of [single,both]){
      const [upper,lower]=g.impacts;
      assert.deepEqual([upper.level,upper.combo,lower.level,lower.combo],['high',1,'low',1]);
      assert.equal(upper.lost,Math.round(520*g.first.exposure));
      assert.equal(lower.lost,390);
    }
    assert.equal(normal.impacts.at(-1).hp,lap.panels[0].lifeAtRelease);
    assert.equal(single.impacts.at(-1).hp,lap.panels[1].lifeAtRelease);
    assert.equal(both.impacts.at(-1).hp,0);
  }
  assert.equal(impactCount,run.final.damage);
});

test(prefix+'Two tiny viewports keep percentages and effective bonus or penalty inside each cell',()=>{
  for(const run of report.sessions){
    const p=profiles[run.id];
    const bonus='+'+Math.round((p.exposure-1)*100)+'%';
    const penalty='−'+Math.round((1-p.movement)*100)+'%';
    for(const width of [320,568]){
      const list=run.layouts.filter(row=>row.width===width);
      assert.equal(list.length,5);
      assert.deepEqual(list.map(r=>[r.round,r.count]),[[1,1],[1,2],[2,0],[2,1],[2,2]]);
      for(const r of list){
        assert.equal(r.fields.length,2);
        for(const v of r.fields){
          assert.ok(v.font>=8&&v.over===0&&v.inside&&v.gap>=0,JSON.stringify(v));
        }
        if(!r.count)assert.deepEqual(r.fields.map(f=>f.value),['100%','100%']);
        if(r.count===2||r.count===1&&r.round===1)assert.equal(r.fields[0].value,bonus);
        if(r.count===2||r.count===1&&r.round===2)assert.equal(r.fields[1].value,penalty);
      }
    }
  }
});

// The three Blind Ledger actions used here do not apply status effects.
// Compare the recorded event and HP loss to the move value, combo scaling,
// pre-hit exposure and the last remaining HP, including the breaking hits.
test(prefix+'Every high, mid and low contact has the correct HP cost before KO',()=>{
  const roster=JSON.parse(readFileSync(new URL('../../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
  const lead=roster.fighters.find(f=>f.id==='vb_blind_ledger');
  const levels=new Set();
  for(const session of report.sessions)for(const lap of session.qa.rounds){
    let hp=lap.panels[0].maxHealth;
    for(const group of lap.groups){
      for(const h of group.impacts){
        const move=lead.combat.moves[h.slot];
        assert.equal(h.level,move.level);
        levels.add(move.level);
        const scale=Math.max(.35,1-.13*(h.combo-1));
        const base=Math.round(move.damage*lead.power*scale);
        const cost=Math.min(hp,Math.round(base*(move.level==='low'?1:group.first.exposure)));
        assert.equal(h.amount,cost,session.id+' at '+h.frame);
        hp-=cost;
        assert.equal(h.hp,hp);
      }
    }
    assert.equal(hp,0);
  }
  assert.deepEqual([...levels].sort(),['high','low','mid']);
});

// Only front plates enter the pilot's path. The other plate is a negative
// control, using the same round and the same actor movement.
for(const run of report.sessions)test(prefix+run.id+' one brush and one parry, paused in flight, no hit on J1',()=>{
  const front=run.id==='vb_boss_stilt_04'?0:1;
  const responses=[];
  for(const lap of run.qa.rounds){
    const p=lap.panels.find(p=>p.index===front),back=lap.panels.find(p=>p.index!==front);
    assert.deepEqual(back.touches,[]);
    assert.equal(p.touches.length,1);
    const t=p.touches[0],{body:b,box}=t;
    responses.push(t);
    assert.ok(t.frame>p.release.frame&&t.frame<p.contact.frame);
    assert.equal(t.frame,t.firstPoint.frame);
    assert.equal(t.frame,t.previousPoint.frame+1);
    assert.equal(p.after.frame,t.frame+1);
    assert.deepEqual([t.side,t.actorId,b.actorId,b.side],[0,'0','0',0]);
    assert.deepEqual([b.life,b.guard,b.blockstun,b.hit],[10000,100,0,0]);
    assert.equal(t.guarded,lap.round===1);assert.equal(t.guarded,b.block);
    assert.equal(t.sounds,1);
    if(t.guarded)assert.equal(t.pose,'guard');
    assert.notEqual(t.pose,'stagger');
    assert.ok(t.x>=box.x-1e-6&&t.x<=box.x+box.w+1e-6);
    assert.ok(t.y>=box.y-1e-6&&t.y<=box.y+box.h+1e-6);
    assert.ok(t.vx>0&&t.vy<0);
    // Compare the incident speed, outgoing speed and observed next position.
    const vx=(t.previousPoint.x-p.release.x)/(t.previousPoint.frame-p.release.frame);
    assert.ok(vx<0);
    assert.ok(Math.abs(t.vx/Math.abs(vx)-(t.guarded?.78:.32))<1e-7);
    assert.ok(Math.abs(p.after.x-t.firstPoint.x-t.vx)<1e-7);
    assert.ok(p.after.y<t.firstPoint.y);
    assert.ok(p.rest.x>p.reduced.x+1);
    // In reduced motion the screen stays at the original resting location.
    if(report.reduced)assert.ok(Math.abs(p.restScreenX[0]-p.reduced.x*lap.zoom[0])<.001);
    else assert.ok(Math.abs(p.restScreenX[0]-p.rest.x*lap.zoom[0])<.001);
  }
  assert.ok(responses[0].vx>responses[1].vx);
  assert.ok(responses[0].vy<responses[1].vy);
  assert.equal(run.final.debrisCues,responses.length);
  const pause=run.qa.pause;
  assert.ok(pause.resumed&&pause.checks===12);
  const plate=pause.plates.find(p=>p.index===front);
  assert.equal(plate.touches.length,1);
  assert.equal(plate.resting,report.reduced);
  assert.equal(plate.contact,report.reduced);
});

}
test('Both motion preferences use the same arena, damage, input routing and software',()=>{
  const [a,b]=reports;
  assert.deepEqual(a.digests,b.digests);
  assert.deepEqual(a.sessions.map(s=>s.id).sort(),b.sessions.map(s=>s.id).sort());
  for(const run of a.sessions){
    const twin=b.sessions.find(s=>s.id===run.id);
    assert.equal(twin.stage,run.stage);
    assert.equal(twin.final.winner,run.final.winner);
    assert.equal(twin.final.debrisCues,run.final.debrisCues);
    for(const [index,lap] of run.qa.rounds.entries()){
      const other=twin.qa.rounds[index];
      assert.deepEqual(lap.zoom,other.zoom);
      const outcome=r=>r.panels.map(p=>[p.index,p.touches.map(t=>[t.actorId,t.guarded])]);
      assert.deepEqual(outcome(lap),outcome(other));
      for(const [n,g] of lap.groups.entries()){
        const h=other.groups[n];
        assert.deepEqual(g.first.broken,h.first.broken);
        assert.equal(g.impacts[0].lost,h.impacts[0].lost);
      }
    }
  }
});
