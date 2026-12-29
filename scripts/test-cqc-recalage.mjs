import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createContext,runInContext} from 'node:vm';

const read=name=>readFileSync(new URL('../public/cqc/'+name,import.meta.url),'utf8');
const lib=name=>read('src/cqc-'+name+'.js');
const host=createContext({});
for(const file of ['gestes','choc','envol','retombees','recalage','pass8-combat-engine'])runInContext(lib(file),host);
const {CQC_CHOC:C,CQC_RECALAGE:R,CQCCombat048Pass8:E}=host;
const roster=JSON.parse(read('modules/unified-versus-v055.html').split('const FIGHTERS=')[1].split('];')[0]+']');
const actor={source:'engine-versus-owner'};
const camera={source:'codex'};
const text=lib('recalage');
const sheets=JSON.parse(text.slice(text.lastIndexOf('  install([')+10,text.lastIndexOf(']);')+1));

test('An exact costume cell may borrow a horizontal datum only in its measured pose',()=>{
  const seen=new Set(),looks=new Set(),roles={},uids=new Set(Object.keys(host.CQC_GESTES));
  for(const [sha256,...rows]of sheets)for(const row of rows){
    const rect=Object.freeze(row.slice(0,4)),pin=sha256+':'+rect;
    const [, , w,h,owners,costume,action,face0,from,general,planted]=row;
    const to=planted??general;
    assert.ok(!seen.has(pin));
    seen.add(pin);
    assert.ok(/^[a-f0-9]{64}$/.test(sha256)&&w>0&&h>0);
    assert.ok(from!==to&&from>=0&&from<=1&&to>0&&to<1);
    assert.ok(Math.abs(Math.round(to*w)-to*w)<1e-4);
    assert.ok([-1,0,1].includes(face0));
    const hit=action==='hit',step=action==='walk';
    assert.ok(hit||step||action==='jump');
    roles[action]=(roles[action]||0)+1;
    const frame=Object.freeze({sha256,rect,pivot:Object.freeze([from,.977]),
      file:'registered.png',clipPolygon:Object.freeze([[0,0],[1,0],[1,1],[0,1]])});
    const selected=Object.freeze({action,index:1,frame,exposure:2});
    const face=face0||1,air=!hit;
    for(const uid of owners){
      assert.ok(uids.has(uid));
      looks.add(uid+':'+costume);
      const fighter=Object.freeze({uid,costume});
      const pose=Object.freeze({nativeSpriteMotion:actor,...(hit?{hit,impact:{},hitFromRest:true}:{jump:true,fromRest:true})});
      const change=(p=pose,side=face,f=fighter,s=selected)=>R.align(s,f,side,p,air,step);
      const next=change();
      assert.notEqual(next,selected,pin);
      if(planted){
        assert.ok(hit);
        const moving=change({...pose,hitFromRest:false});
        assert.equal(moving.frame.pivot[0],general??from);
        if(general===null)assert.equal(moving,selected);
        assert.equal(change({...pose,hitFromRest:false,nativeSpriteMotion:camera}).frame,next.frame);
      }
      assert.equal(change().frame,next.frame);
      assert.equal(next.frame.pivot[0],to);
      assert.equal(next.frame.pivot[1],frame.pivot[1]);
      assert.deepEqual({...next.frame,pivot:frame.pivot},frame);
      assert.deepEqual({...next,frame},selected);
      assert.equal(frame.pivot[0],from);
      assert.equal(change({...pose,nativeSpriteMotion:camera,codexJump:air,fromRest:false}).frame,next.frame);
      assert.equal(change(pose,-face).frame,face0?frame:next.frame);
      for(const field of [{sha256:'other'},{rect:[rect[0]+1,...rect.slice(1)]},{pivot:[from+.0001,.977]}]){
        const bad={...selected,frame:{...frame,...field}};
        assert.equal(change(pose,face,fighter,bad),bad);
      }
      for(const field of [{uid:'unrelated'},{costume:'unrelated'}]){
        assert.equal(change(pose,face,{...fighter,...field}),selected);
      }
      for(const muted of [{motion:false},{reducedMotion:true},{nativeSpriteMotion:{}},{ko:true},
          {guard:true},{getup:true},{attack:true},{moveSlot:'low'},{crouch:true},{ritual:{}},{defense:{}},
          {animationActive:true},{nativeSpriteMotion:{source:'core'}},hit?{impact:null}:{jump:false}]){
        assert.equal(change({...pose,...muted}),selected);
      }
      if(step){
        assert.equal(change({...pose,fromRest:false}),selected);
        assert.equal(change({...pose,fromRest:false,nativeSpriteMotion:camera}),selected);
      }
      if(air)assert.equal(R.align(selected,fighter,face,pose,false,step),selected);
    }
  }
  assert.equal(seen.size,193);
  assert.equal(looks.size,160);
  assert.deepEqual(roles,{hit:156,jump:20,walk:17});
});

test('Turning or releasing the stick in flight does not change the takeoff support',()=>{
  for(const slot of [0,1])for(const running of [true,false]){
    const f=roster[0],s=E.create(f,f,{training:true}),p=slot?s.b:s.a;
    for(let i=0;i<36;i++){
      const inputs=[E.empty(),E.empty()];
      const input=inputs[slot];
      input.jump=i===1;
      input.right=i===0?running:i===1?!running:i>=10&&i<17;
      input.left=i>=19&&i<29;
      E.step(s,inputs);
      const frozen=JSON.stringify(s);
      C.versusStep(s,E);C.versusStep(s,E);
      const jump=!p.onGround;
      const draw=(options={},quiet=false)=>{
        const pose={nativeSpriteMotion:actor,airVelocity:jump?p.vy:undefined,restFrame:jump?undefined:s.frame,
          jump,walk:Math.abs(p.vx)>.5,...options};
        C.versus(s,p,pose,quiet);
        return pose;
      };
      assert.equal(jump,i>0&&i<34);
      assert.equal(draw().fromRest,!running&&jump?true:undefined);
      assert.equal(draw().landing,i>=34?i-34:undefined);
      assert.deepEqual(draw(),draw());
      for(const quiet of [{attack:true},{guard:true},{hit:true},{crouch:true},{defense:{}},{motion:false},
          {reducedMotion:true},{ko:true},{moveSlot:'special'},{airVelocity:undefined},{nativeSpriteMotion:camera}]){
        assert.equal(draw(quiet).fromRest,undefined);
      }
      assert.equal(draw({},true).fromRest,undefined);
      assert.equal(JSON.stringify(s),frozen);
    }
  }
});

test('A mixed takeoff transfers the planted datum only on a new flight exposure',()=>{
  let actors=0;
  for(const [sha256,...rows]of sheets)for(const row of rows){
    if(row[6]!=='walk')continue;
    const rect=Object.freeze(row.slice(0,4)),from=row[8],to=row[9];
    const frame=Object.freeze({sha256,rect,pivot:Object.freeze([from,.99])});
    const selected=Object.freeze({frame,action:'walk',index:0});
    for(const uid of row[4]){
      actors++;
      const fighter={...roster[0],uid,costume:row[5]};
      for(const slot of [0,1])for(const running of [true,false])for(const switchSupport of [true,false]){
        const s=E.create(fighter,fighter,{training:true}),p=slot?s.b:s.a;
        const walk=switchSupport?!running:running;
        let last,previous;const observed=new Set();
        for(let i=0;i<35;i++){
          const inputs=[E.empty(),E.empty()];
          const run=i===0?running:walk;
          inputs[slot].jump=i===1;
          inputs[slot].right=run&&i<17;
          inputs[slot].left=run&&i>=17;
          E.step(s,inputs);
          C.versusStep(s,E);C.versusStep(s,E);
          const pose={nativeSpriteMotion:actor,jump:!p.onGround,airSpeed:12.6,airVelocity:p.vy};
          C.versus(s,p,pose);
          if(p.onGround){
            assert.equal(pose.stepWeight,undefined);
            continue;
          }
          const jump=host.CQC_ENVOL.sample(uid,pose,p.face);
          const next=R.align(selected,fighter,p.face,pose,jump,true);
          assert.equal(next.frame,R.align(selected,fighter,p.face,pose,jump,true).frame);
          const load=(next.frame.pivot[0]-from)/(to-from)+0;
          assert.ok(load>=0&&load<=1);
          assert.equal(next.frame.pivot[1],frame.pivot[1]);
          if(i===1)assert.equal(load,+!running);
          if(i===33)assert.equal(load,+!walk);
          if(previous===jump.at)assert.equal(load,last);
          if(last!==undefined){
            assert.ok(walk?load<=last:load>=last);
            assert.ok(Math.abs(load-last)<.084);
          }
          observed.add(load);last=load;previous=jump.at;
        }
        assert.equal(observed.size,switchSupport?19:1);
      }
    }
  }
  assert.equal(actors,17);
});

test('Steering at the crest completes the handover, a last-tick reversal stays bounded',()=>{
  const uid='roster50__courtney_mgr',costume='oc-metalgear-archive';
  const fighter={...roster[0],uid,costume};
  const page=sheets.find(([, ...rows])=>rows.some(r=>r[4].includes(uid)&&r[5]===costume&&r[6]==='walk'));
  const [sha256,...rows]=page;
  const row=rows.find(r=>r[4].includes(uid)&&r[5]===costume&&r[6]==='walk');
  const from=row[8],to=row[9];
  const frame={sha256,rect:row.slice(0,4),pivot:[from,.95]};
  const selected={action:'walk',frame};
  for(const running of [true,false])for(let at=1;at<=33;at++){
    const s=E.create(fighter,fighter,{training:true}),p=s.a;
    let last;
    for(let i=0;i<=33;i++){
      const inputs=[E.empty(),E.empty()];
      inputs[0].jump=i===1;
      inputs[0].left=i<at?running:!running;
      E.step(s,inputs);
      C.versusStep(s,E);
      if(!i)continue;
      const pose={nativeSpriteMotion:actor,jump:true,airSpeed:12.6,airVelocity:p.vy};
      C.versus(s,p,pose);
      const next=R.align(selected,fighter,p.face,pose,true,true);
      const load=(next.frame.pivot[0]-from)/(to-from)+0;
      if(last!==undefined){
        assert.ok(Math.abs(load-last)<=1/6+1e-10);
        assert.ok(running?load>=last:load<=last);
      }
      if(i<at||i===1)assert.equal(load,+!running);
      if(at<=25&&i===33)assert.equal(load,+running);
      last=load;
    }
  }
});

test('A grounded reaction only uses its planted contact if the previous step was standing',()=>{
  const uid='roster50__courtney_mgr',costume='oc-metalgear-archive';
  const page=sheets.find(([, ...rows])=>rows.some(r=>r[4].includes(uid)&&r[5]===costume&&r[6]==='hit'));
  const [sha256,...rows]=page;
  const row=rows.find(r=>r[4].includes(uid)&&r[5]===costume&&r[6]==='hit');
  const frame={sha256,rect:row.slice(0,4),pivot:[row[8],.95]};
  const selected={action:'hit',frame};
  const striker=roster.find(f=>f.uid==='core__solid');
  const fighter={...striker,uid,costume};
  for(const slot of [0,1])for(const still of [true,false])for(const interrupt of ['none','gap','round']){
    const s=E.create(slot?striker:fighter,slot?fighter:striker,{training:true});
    const p=slot?s.b:s.a,opponent=slot?s.a:s.b;
    const inputs=[E.empty(),E.empty()];
    inputs[slot].left=!still;
    E.step(s,inputs);
    C.versusStep(s,E);
    const event=E.damage(s,opponent,p,opponent.f.combat.moves.heavy);
    assert.ok(event.hit&&p.hit>0);
    for(let i=0;i<30;i++){
      if(i)E.step(s,[E.empty(),E.empty()]);
      if(interrupt==='gap'&&i===5)continue;
      if(interrupt==='round'&&i===5)s.round++;
      const frozen=JSON.stringify(s);
      C.versusStep(s,E);C.versusStep(s,E);
      const sample=(reduced=false)=>{
        const pose={nativeSpriteMotion:actor,hit:p.hit>0,walk:Math.abs(p.vx)>.5};
        C.versus(s,p,pose,reduced);
        return pose;
      };
      const pose=sample();
      const engaged=i<5||interrupt==='none';
      const planted=still&&engaged&&pose.hit;
      assert.deepEqual(sample(),pose);
      assert.equal(!!pose.hitFromRest,planted);
      const quiet=sample(true);
      assert.equal(quiet.hitFromRest,undefined);
      assert.equal(R.align(selected,fighter,p.face,quiet,false,false),selected);
      const next=R.align(selected,fighter,p.face,pose,false,false);
      assert.equal(next.frame.pivot[0],planted?row[10]:row[8]);
      assert.equal(JSON.stringify(s),frozen);
    }
  }
});
