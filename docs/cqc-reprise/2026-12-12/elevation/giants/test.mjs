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
    assert.deepEqual(layout.fields.map(f=>[f.marked,f.open]),[[false,false],[true,false]]);
    const {weak}=target('vb_boss_drydock_goliath',0);
    assert.ok(guide.text.includes(weak.label.toUpperCase()+' · +10 %'));
    assert.ok(guide.text.includes(weak.action));
    assert.ok(guide.text.includes('14 %')&&guide.text.includes('18 %'));
  }
});


const roster=JSON.parse(readFileSync(new URL('../../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
const lead=roster.fighters.find(f=>f.id==='vb_blind_ledger');
const target=(id,phase)=>{
  const boss=roster.bosses.find(b=>b.id===id);
  const slot=(id==='vb_boss_stilt_04'?['specialForward','special','utility']:['special','specialForward','utility'])[phase];
  const move={...boss.combat.moves[slot]};
  for(const p of boss.phases.slice(0,phase+1))Object.assign(move,p.combatOverrides[slot]);
  const weak={phase,index:id==='vb_boss_custodian_k8'?0:1,slot,bonus:[10,15,20][phase],
    action:move.name.split(' — ')[0],label:boss.phases[phase].weakPoint};
  return {boss,slot,move,weak};
};
function checkHUD(fields,weak,open){
  assert.equal(fields.length,2);
  for(const [i,cell] of fields.entries()){
    const expected=weak.index===i;
    assert.equal(cell.marked,expected);
    assert.equal(cell.open,expected&&open);
    if(expected){
      assert.ok(cell.aria.includes(weak.label));
      assert.ok(cell.aria.includes('+'+weak.bonus+' %'));
      assert.ok(cell.aria.includes(open?'Ouverture':'Après '+weak.action));
    }else assert.ok(!cell.aria.includes(weak.label));
  }
}
function checkPhases(run,lap,attacking){
  const {boss}=target(run.id,0);
  const phaseOf=(hp,max)=>boss.phases.findLastIndex(p=>hp/max<=p.trigger.healthRatioAtMost);
  assert.deepEqual(lap.phases.map(p=>p.phase),[0,1,2]);
  const impacts=lap.groups.flatMap(g=>g.impacts);
  let hp=lap.phases[0].max;
  assert.equal(lap.phases[0].hp,hp);
  const crossed=[];
  for(const hit of impacts){
    assert.equal(hit.phaseBefore,phaseOf(hp,lap.phases[0].max));
    assert.equal(hit.phase,phaseOf(hit.hp,lap.phases[0].max));
    assert.equal(hit.hp,hp-hit.lost);
    if(hit.phaseBefore!==hit.phase)crossed.push([hit.phase,hit.hp,hit.frame]);
    hp=hit.hp;
  }
  assert.deepEqual(crossed,lap.phases.slice(1).map(p=>[p.phase,p.hp,p.frame]));
  assert.ok(run.qa.markersChecked>0);
  for(const p of lap.phases){
    if(!attacking)assert.equal(p.marker,undefined);
    const {weak}=target(run.id,p.phase);
    assert.deepEqual(p.weak,{...weak,open:false,hits:attacking?p.phase:0});
    assert.ok(p.hud.frame>=p.frame&&p.hud.frame-p.frame<=7);
    assert.ok(p.hud.visible&&p.hud.name.includes(boss.phases[p.phase].name));
    assert.ok(p.hud.tell.includes(weak.label)&&p.hud.tell.includes(weak.action));
    assert.ok(p.hud.counter.includes(weak.index?'frappez bas':'frappez la coque'));
    checkHUD(p.hud.fields,weak,false);
  }
}
const probes=['openings','openings-reduced'].map(file=>JSON.parse(readFileSync(new URL(file+'.json',import.meta.url))));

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
        const cost=Math.min(hp,Math.round(base*(move.level==='low'?100:Math.round(group.first.exposure*100))/100));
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
for(const run of report.sessions){
  test(prefix+run.id+' notifies 67 and 34 percent on the precise impact, then resets phase and exposes no passive bonus',()=>{
    for(const lap of run.qa.rounds){
      checkPhases(run,lap,false);
      for(const group of lap.groups){
        for(const v of [group.first.weak,group.latest.weak]){
          assert.deepEqual(v,{...target(run.id,v.phase).weak,hits:0,open:false});
        }
      }
      const guide=run.guides.find(g=>g.round===lap.round);
      const {weak}=target(run.id,guide.weak.phase);
      assert.ok(guide.text.includes(weak.label.toUpperCase()+' · +'+weak.bonus+' %'));
      assert.ok(guide.text.includes(weak.action));
      assert.ok(guide.text.includes(weak.index?'frappez bas':'visez la coque'));
    }
  });
  test(prefix+run.id+' paints the three measured crouch frames and plays the low gesture cue',()=>{
    const names=['low-active','low-anticipation','low-recovery'];
    const frames=run.qa.low;
    assert.deepEqual(Object.keys(frames).sort(),names);
    const lows=run.qa.rounds.flatMap(l=>l.groups.flatMap(g=>g.impacts.filter(i=>i.level==='low')));
    assert.ok(lows.length>0);
    assert.equal(run.final.lowCues,lows.length);
    for(const phase of names){
      assert.ok(frames[phase].draws>0);
      assert.ok(run.qa.rounds.some(lap=>lap.low[phase]>0));
    }
    const cells=Object.values(frames);
    assert.equal(new Set(cells.map(c=>c.source)).size,1);
    assert.equal(cells[0].source,'/cqc/originals/veilbreak/assets/low/vb_blind_ledger_service_low.png');
    assert.equal(new Set(cells.map(c=>JSON.stringify(c.rect))).size,3);
  });
}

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

// The sparring sessions stop after the third counter. These are separate
// from the full bouts, so a fight with an inactive J2 stays a negative control.
for(const [i,windows] of probes.entries()){
const mode=i?'Reduced · ':'Normal · ';
test(mode+'Sparring uses the same three opponents, stages and simulation as the completed duels',()=>{
  assert.equal(windows.openings,true);
  assert.equal(windows.reduced,Boolean(i));
  for(const report of reports){
    assert.equal(report.openings,false);
    assert.deepEqual(report.digests,windows.digests);
    const actors=r=>r.sessions.map(s=>[s.id,s.stage]).sort();
    assert.deepEqual(actors(report),actors(windows));
  }
});
for(const run of windows.sessions)test(mode+run.id+' only opens in recovery, allows one correctly timed counter per phase and shows the window on mobile',()=>{
  assert.equal(run.failure,undefined);
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.qa.issues,[]);
  assert.ok(!run.qa.complete.timeout);
  assert.equal(run.final.weakContacts,3);
  assert.equal(run.qa.complete.hits,3);
  assert.equal(run.qa.rounds.length,1);
  const lap=run.qa.rounds[0];
  checkPhases(run,lap,true);
  const attacks=lap.phases.flatMap(p=>p.received||[]);
  assert.ok(attacks.length>0&&attacks.every(h=>h.blocked));
  assert.deepEqual(run.layouts.map(r=>[r.width,r.height]),[[320,520],[568,272]]);
  for(const layout of run.layouts){
    assert.equal(layout.fields.length,2);
    for(const [i,f] of layout.fields.entries()){
      assert.equal(f.open,i===target(run.id,0).weak.index);
      assert.equal(f.open,f.marked);
      assert.ok(f.inside&&f.over===0&&f.gap>=0&&f.font>=8);
    }
  }
  if(windows.reduced){
    const standard=probes[0].sessions.find(s=>s.id===run.id).qa.rounds[0];
    const checks=round=>round.phases.map(p=>[p.phase,p.probe.name,p.probe.from,p.strike.cost,p.strike.level,p.strike.after.hits]);
    assert.deepEqual(checks(lap),checks(standard));
  }
  const costs=[];
  for(const p of lap.phases){
    const {weak,move}=target(run.id,p.phase);
    const {probe,visible,strike}=p;
    const {startup,active,recovery}=move;
    assert.equal(probe.name,weak.slot);
    assert.deepEqual([probe.startup,probe.active,probe.recovery],[startup,active,recovery]);
    assert.equal(probe.pre,startup+active-1);
    assert.equal(probe.from,startup+active);
    assert.equal(probe.inWindow,probe.to-probe.from+1);
    assert.ok(probe.to<probe.from+recovery);
    checkHUD(visible.fields,weak,true);
    const marker=p.marker;
    assert.ok(marker.count>0&&marker.maxError<.001);
    assert.ok(marker.x>0&&marker.x<1280&&marker.y>0&&marker.y<720);
    assert.equal(marker.frame,visible.frame);
    assert.equal(visible.underline,'underline');
    assert.ok(visible.visible&&visible.frame<strike.frame);
    assert.deepEqual(strike.before,{...weak,open:true,hits:p.phase});
    assert.deepEqual(strike.after,{...weak,open:false,hits:p.phase+1});
    assert.equal(strike.slot,weak.index?'low':'light');
    assert.equal(strike.level,weak.index?'low':'mid');
    assert.equal(strike.combo,1);
    const base=lead.combat.moves[strike.slot].damage;
    const percent=(weak.index?100:Math.round(strike.exposure*100))+weak.bonus;
    assert.equal(strike.cost,Math.round(base*percent/100));
    costs.push(strike.cost);
  }
  if(run.id==='vb_boss_custodian_k8'){
    assert.deepEqual(costs,[352,368,442]);
    assert.equal(lap.phases[2].strike.exposure,1.18);
  }else{
    assert.deepEqual(costs,[429,449,468]);
    assert.ok(run.final.lowCues>0);
  }
});
}
for(const [i,full] of reports.entries()){
  const mode=i?'Reduced':'Normal';
  test(mode+' · both entrances are painted and audible, and the winning side is correct',()=>{
    for(const run of full.sessions){
      const cards=run.qa.cards;
      assert.deepEqual(Object.keys(cards),['1/intro','1/win','2/intro','2/win','2/outro']);
      for(const round of [1,2]){
        const intro=cards[round+'/intro'],win=cards[round+'/win'];
        assert.equal(intro.winner,-1);
        assert.equal(intro.final,false);
        assert.ok(intro.calls>1&&intro.text.includes('MANCHE')&&intro.text.includes('ENGAGEZ'));
        assert.ok(intro.text.includes(String(round).padStart(2,'0')));
        assert.equal(win.winner,0);
        assert.equal(win.final,round===2);
        assert.ok(win.calls>1&&win.text.includes('J1')&&win.text.includes('BLIND LEDGER'));
        assert.ok(win.text.includes(round===1?'MANCHE GAGNÉE':'VICTOIRE'));
      }
      const outro=cards['2/outro'];
      assert.equal(outro.winner,0);
      assert.ok(outro.final&&outro.text.includes('VICTOIRE'));
      assert.deepEqual(run.final.cadence,{intro:2,win:2,draw:0,taunt:0,outro:1});
    }
  });
  test(mode+' · a sparring sample stopped early never displays a win or runs its outro',()=>{
    for(const run of probes[i].sessions){
      assert.equal(run.qa.intros[0].context,'running');
      assert.deepEqual(Object.keys(run.qa.cards),['1/intro']);
      assert.deepEqual(run.final.cadence,{intro:1,win:0,draw:0,taunt:0,outro:0});
    }
  });
}

for(const report of [...reports,...probes]){
  const mode=(report.reduced?'Reduced':'Normal')+(report.openings?' sparring':' duel');
  test(mode+' · launch gesture reaches exactly one audible intro within each real round window',()=>{
    for(const run of report.sessions){
      assert.deepEqual(run.qa.launch,[{sound:true,activated:true}]);
      assert.deepEqual(run.qa.intros.map(i=>i.round),report.openings?[1]:[1,2]);
      for(const i of run.qa.intros){
        const lap=run.qa.rounds[i.round-1];
        assert.equal(i.phase,'intro');
        assert.equal(i.context,'running');
        assert.ok(i.remaining>40&&i.remaining<=(i.round===1?100:90));
        assert.ok(i.frame>=lap.first&&i.frame<=lap.last);
      }
    }
  });
  test(mode+' · service jump drawing loaded for Blind Ledger and no substituted giant outfit',()=>{
    assert.ok(report.digests['battle-elevation.js']);
    assert.ok(report.digests['assets/elevation/vb_blind_ledger_1.png']);
    assert.ok(report.digests['assets/impulse/vb_blind_ledger_1.png']);
    for(const run of report.sessions){
      const [art]=run.qa.elevation;
      assert.equal(run.qa.elevation.length,1);
      assert.equal(art.id,lead.id);
      assert.equal(art.sprite,lead.sprite);
      assert.equal(art.path,'originals/veilbreak/assets/elevation/vb_blind_ledger_1.png');
      assert.deepEqual(art.phases,['rise','apex','land']);
      assert.ok(art.complete);
      assert.equal(art.impulsePath,'originals/veilbreak/assets/impulse/vb_blind_ledger_1.png');
      assert.deepEqual(art.impulse,['fall','spring','sprint']);
    }
  });
}
