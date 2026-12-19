/* Recheck the recorded browser observations without opening a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const report=JSON.parse(readFileSync(new URL('arena.json',import.meta.url)));
const span=([lo,hi])=>hi-lo;
const validate=d=>[d.x,d.y,d.angle,d.clearance].every(Number.isFinite);

test('The three matched rigs use the measured code and stage selections',()=>{
  const base=new URL('../../../../../public/cqc/originals/veilbreak/',import.meta.url);
  for(const [name,sha] of Object.entries(report.digests)){
    assert.equal(createHash('sha256').update(readFileSync(new URL(name,base))).digest('hex'),sha,name);
  }
  assert.deepEqual(report.sessions.map(r=>r.id),['vb_boss_stilt_04','vb_boss_drydock_goliath','vb_boss_custodian_k8']);
  assert.equal(new Set(report.sessions.map(r=>r.stage)).size,3);
});
for(const run of report.sessions)test(run.id+' sheds both panels twice, with a round reset and a local result',()=>{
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
    assert.ok(r.drawnAir>0&&r.drawnGround>0);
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
      for(const field of ['x','y','angle'])assert.equal(p.reduced[field],p.rest[field]);
      assert.ok(span(p.restScreenX)<1e-8&&span(p.restScreenY)<1e-8);
    }
  }
});
