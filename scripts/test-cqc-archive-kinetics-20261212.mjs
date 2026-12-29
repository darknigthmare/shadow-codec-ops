import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const json=file=>JSON.parse(read(file).toString().replace(/^\uFEFF/,''));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const docs='docs/cqc-reprise/2026-12-12/';
const here=docs+'kinetics/archive/';
const undeadBridge='docs/cqc-reprise/2026-12-28/parc/fenrir-undead-bridge.txt';
const controllerArchive='docs/cqc-reprise/2026-12-29/cadence/fenrir-p50-controller.txt';
const currentBridge='public/cqc/src/cqc-pass40-fenrir-native-v1.js';
const summary=json(here+'summary.json');
const proof=json(here+'covered.json');
const live=json(here+'fenrir-runtime.json');
const key=(uid,family)=>uid+':'+family;
const subject=key(proof.uid,proof.family);

// Only the two leading identifier columns are used. Free text and quoted
// cells are handled by the CSV reader in verify.py.
function inventory(path) {
  const [, ...records]=read(path).toString('utf8').trimEnd().split(/\r?\n/);
  const keys=records.map(line=>{
    const ids=line.match(/^([a-z0-9_]+),([a-z0-9-]+),/);
    assert.ok(ids);
    return key(ids[1],ids[2]);
  });
  assert.equal(new Set(keys).size,keys.length);
  return new Set(keys);
}

test('Historical coverage resolves exactly one existing-style claim, preserving all other UID/family keys',()=>{
  const before=inventory(docs+'scale/archive/queue.csv');
  const current=inventory(here+'queue.csv');
  assert.equal(before.size,2155);
  assert.equal(summary.before,before.size);
  assert.equal(subject,'pass19__fenrir_mgr:cyborg');
  assert.equal(proof.coveredBy,'original');
  assert.equal(proof.newOption,false);
  assert.equal(summary.newPlayableOptions,0);
  assert.ok(before.delete(subject));
  assert.deepEqual(current,before);
  assert.equal(current.size,summary.remaining);
  assert.equal(summary.rightRecordedAfter,2150);
  assert.equal(summary.remainingByFamily.cyborg,279);
  assert.equal(Object.values(summary.actions).reduce((a,b)=>a+b,0),current.size);
  for(const [file,pin] of Object.entries(summary.inputSHA256)) assert.equal(sha(read(file)),pin,file);
});

test('Fenrir has two independently defined native views on the same historical source graph',()=>{
  const scope={};
  for(const [file,pin] of Object.entries(proof.nativeFiles)) {
    const adapter=file.endsWith('/cqc-pass40-fenrir-native-v1.js');
    const controller=file.endsWith('/cqc-pass40-fenrir-controller-v1.js');
    const bytes=read(adapter?here+'fenrir-p50-bridge.txt':controller?controllerArchive:file);
    if(controller){
      const runtime=json('public/cqc/runtime-manifest.json').files.find(e=>'public/cqc/'+e.path===file);
      assert.equal(runtime.sha256,sha(read(file)),file);
      assert.equal(runtime.bytes,read(file).length);
    }
    if(adapter){
      // P50 and the later zombie admission retain their byte-exact adapters.
      // Grounded walking has its own live pin and motion checks below.
      const current=json(docs+'undead/browser/fenrir-original.json');
      const combat=json(docs+'undead/browser/combat.json');
      assert.equal(file,currentBridge);
      assert.equal(sha(read(undeadBridge)),'02ec2b8f0b71ade1f828ccfbea67b051ee122cabb6c67ad56d59441e7dd2c76e');
      assert.equal(sha(read(file)),combat.hashes[file.slice('public/cqc/'.length)]);
      assert.deepEqual(current,{...live,options:[...live.options,'zombie-archive']});
      assert.deepEqual(combat.missing,[]);
    }
    assert.equal(sha(bytes),pin.sha256,file);
    assert.equal(gitBlob(bytes),pin.gitBlob,file);
    if(/fenrir-(data|admission)-v1\.js$/.test(file))runInNewContext(bytes.toString(),scope,{filename:file});
  }
  const approval=scope.CQC_PASS40_FENRIR_ADMISSION;
  assert.ok(approval.approved&&approval.uid===proof.uid);
  const machines=scope.CQC_PASS40_FENRIR_DATA.catalog.machines;
  const left=machines.find(m=>m.id===proof.uid+':left');
  const right=machines.find(m=>m.id===proof.uid+':right');
  assert.equal(machines.length,2);
  assert.equal(left.parts.length,18);
  assert.equal(right.parts.length,18);
  for(const piece of right.parts) {
    const opposite=left.parts.find(p=>p.id===piece.id);
    assert.ok(opposite);
    // Compare both the physical PNG and the source rectangle. The twelve
    // limb sections have distinct cuts in a shared file for both directions.
    assert.notDeepEqual([piece.source,...piece.rect],[opposite.source,...opposite.rect]);
  }
  for(const camera of live.views){
    assert.equal(camera.rootReview,approval.rootReviewSHA256);
    for(const src of camera.sources)assert.equal(sha(read('public/cqc/'+src.file)),src.sha256);
  }
});

test('The live Fenrir controller preserves the P50 joints, feet and weapon outside reduced motion',()=>{
  const rig=path=>{
    const env={};
    for(const file of ['public/cqc/src/cqc-pass40-fenrir-data-v1.js',path]){
      runInNewContext(read(file).toString(),env,{filename:file});
    }
    return env.FENRIR_V3_CONTROLLER.create(env.CQC_PASS40_FENRIR_DATA.map);
  };
  const old=rig(controllerArchive),current=rig('public/cqc/src/cqc-pass40-fenrir-controller-v1.js');
  const snapshot=p=>JSON.stringify({...p,parts:[...p.parts].map(([key,{spec,...part}])=>[key,part])});
  for(const facing of ['left','right']){
    const legacy=old.createSession(),live=current.createSession();
    for(let i=0;i<120;i++){
      const sign=facing==='right'?1:-1;
      const direction=i<30||i>=90?0:i<60?1:-1;
      const x=600+sign*Math.min(30,Math.max(0,i-30),Math.max(0,90-i))*3;
      const state={time:i/60,position:[x,568],facing,velocityX:direction*sign*180,
        action:i<90?'idle':'melee',actionAge:Math.max(0,(i-90)/60),target:[x+400*sign,455]};
      assert.equal(snapshot(live.sample(state)),snapshot(legacy.sample(state)),facing+' '+i);
    }
  }
});

test('P50 reference and Chromium comparison use the same unaltered MGR incarnation and exact RGBA output',()=>{
  const data=json('public/cqc/data/costume-archives-p50-20261210.json');
  const original=data.entries.find(r=>r.uid===proof.uid&&r.costumeId==='original');
  assert.ok(original.coversFamilies.includes('cyborg'));
  assert.equal(original.incarnation,live.era);
  assert.equal(original.source.kind,'native-composite');
  const png=read(here+'fenrir-p50-original.png');
  assert.equal(sha(png),original.source.sha256);
  assert.equal(gitBlob(png),proof.originalBlob);
  assert.equal(png.readUInt32BE(16)*png.readUInt32BE(20),live.comparedPixels);
  assert.equal(live.comparedPixels,1024*1024);
  const [right,left]=live.views;
  assert.equal(right.face,1);
  assert.equal(right.rgbaSHA256,live.p50RightRGBA);
  assert.equal(right.changedAgainstP50Right,0);
  assert.equal(left.face,-1);
  assert.notEqual(left.rgbaSHA256,right.rgbaSHA256);
  assert.ok(live.approved&&live.ready);
  assert.deepEqual(live.errors,[]);
  assert.equal(live.match.phase,'fight');
  assert.ok(live.match.draws>=24);
  assert.equal(live.match.loadingDraws,0);
  assert.deepEqual(live.match.players,[1,-1].map(face=>({uid:proof.uid,costume:'original',face})));
  assert.ok(![...live.options,...live.available].includes('cyborg'));
});

test('The 24 priorities, historical refusals and six unadmitted revisions remain separate from selectable costumes',()=>{
  const priority=json(here+'priority.json');
  const held=json(here+'held-sources.json');
  const current=inventory(here+'queue.csv');
  assert.equal(priority.length,24);
  assert.equal(new Set(priority.map(r=>r.rightSHA256)).size,10);
  assert.ok(priority.every(r=>!r.reviewedPairFound));
  assert.deepEqual(priority.filter(r=>r.historicalHold).map(r=>key(r.uid,r.family)).sort(),
    ['roster50__campbell_mgs1:retro','roster50__rose_mgs2:retro','roster50__stillman_mgs2:tuxedo']);
  assert.equal(held.length,6);
  assert.equal(held.flatMap(r=>r.sources).length,16);
  for(const row of held)for(const mode of ['core','vs','support'])assert.match(row[mode],/^Non admis/);
  for(const r of [...priority,...held])assert.ok(current.has(key(r.uid,r.family)));
});

// Both bridges execute the same pinned model. Compare the complete body,
// aim and weapons across the transition into and out of grounded motion.
function fenrir(bridge) {
  const box={document:{baseURI:'http://localhost/modules/unified-versus-v055.html'},URL,
    fetch(){throw Error('Pose evaluation requested a texture');},CQC_PASS19_COMBAT_ADDITIONS:{prepare:rows=>rows}};
  const prefix='public/cqc/src/cqc-pass40-fenrir-';
  for(const file of ['public/cqc/src/cqc-machine-parts-renderer-v1.js',
    ...['admission','controller','data'].map(key=>prefix+key+'-v1.js'),bridge]){
    runInNewContext(read(file).toString(),box,{filename:file});
  }
  return box.CQC_PASS40_FENRIR_CANDIDATE;
}

test('Fenrir exchanges diagonal support without changing the historical jump, dash, recoil or muzzle',()=>{
  const prior=fenrir(undeadBridge),live=fenrir(currentBridge);
  const position=p=>JSON.stringify([p.root,p.muzzle,p.gunAim,p.canFire,p.action,
    ...['hull','neck','head','support_base','support_link','railgun'].map(id=>p.parts.get(id))]);
  let airborneBefore=0,holds=0,bounds=0;
  for(const face of [-1,1]){
    const actor={x:640,y:568,onGround:true,face},owner='side-'+face;
    let previous,frame=310;
    function tick(vx,flags={},checking=false,cool=0) {
      actor.vx=face*vx;actor.x+=actor.vx;actor.cool=cool;actor.onGround=!flags.jump;
      const pose={frame:++frame,walk:vx!==0,...flags};
      const a=prior.sample(owner,face,pose,actor),b=live.sample(owner,face,pose,actor);
      assert.equal(position(a),position(b));
      const count=b.feet.filter(f=>f.contact).length;
      if(checking){
        if(!a.feet.some(f=>f.contact))airborneBefore++;
        assert.ok(count>=2&&b.reachable);
        const [u,v,w,z]=b.feet;
        assert.equal(u.contact,z.contact);assert.equal(v.contact,w.contact);
        for(const [j,paw]of b.feet.entries()){
          const lower=b.parts.get(paw.name+'_lower');
          const end=live.controller.transformPoint(lower,lower.spec.nativeEnd);
          assert.ok(Math.hypot(end[0]-paw.ankle[0],end[1]-paw.ankle[1])<1e-8);
          if(paw.contact&&previous?.feet[j].contact){
            holds++;
            assert.deepEqual(paw.foot,previous.feet[j].foot);
          }
        }
        // Repainting a paused frame cannot advance a foot.
        if(frame%17===0)assert.deepEqual(live.sample(owner,face,pose,actor).feet,b.feet);
      }else{
        assert.equal(JSON.stringify(a.feet),JSON.stringify(b.feet));
        if(cool&&!count)bounds++;
        if(flags.jump)assert.equal(count,0);
      }
      previous=b;
      return count;
    }
    tick(0);
    for(const [n,v,flags]of [[40,4.136,{}],[38,-4.136,{}],[46,1.2,{guard:true}],[52,1.6544,{crouch:true}]]){
      for(let j=0;j<n;j++)tick(v,flags,true);
    }
    for(let k=0;k<8;k++)for(const v of [0,0,-1.2,-4.136,4.136,1.2,0,4.136])tick(v,{},true);
    for(let i=1;i<=10;i++)assert.ok(tick(0,{},true)>=(i===10?4:2));
    for(let i=1;i<=13;i++)tick(9.4*.82**i,{},false,14-i);
    for(let i=0;i<20;i++)tick(0);
    for(let i=0;i<33;i++)tick(0,{jump:true});
    tick(0);
    for(let i=0;i<32;i++)tick(0,{attack:true,animationActive:true,moveKind:'melee',attackTime:i/60});
    tick(0,{hit:true});
    tick(0,{animationActive:true,moveKind:'projectile',moveTag:'rail'});
  }
  assert.ok(airborneBefore>0&&holds>800&&bounds>0);
});

test('Fenrir follows the ground after skipped frames and limits lift for reduced motion',()=>{
  const rig=fenrir(currentBridge);
  let max=0,small=0;
  for(const face of [-1,1]){
    const x0=face===1?145:845;
    for(let i=0;i<=96;i++){
      const actor={x:x0+face*i*4.136,y:568,vx:i?face*4.136:0};
      const pose={frame:i,walk:!!i};
      const full=rig.sample('full'+face,face,pose,actor);
      const reduced=rig.sample('low'+face,face,{...pose,reducedMotion:true},actor);
      for(const [j,paw]of full.feet.entries()){
        const other=reduced.feet[j];
        assert.equal(other.contact,paw.contact);
        assert.equal(other.foot[0],paw.foot[0]);
        max=Math.max(max,full.root[1]-paw.foot[1]);
        small=Math.max(small,reduced.root[1]-other.foot[1]);
      }
      if(i%3===0){
        const skipped=rig.sample('skip'+face,face,pose,actor);
        assert.deepEqual(skipped.feet,full.feet);
      }
    }
  }
  assert.ok(max>25&&small<max*.25);
});
