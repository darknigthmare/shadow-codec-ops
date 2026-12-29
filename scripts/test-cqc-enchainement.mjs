import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../public/cqc/src/cqc-'+name+'.js',import.meta.url),'utf8');
const env=vm.createContext({});
const run=(name,ctx=env)=>vm.runInContext(read(name),ctx,{filename:'cqc-'+name+'.js'});
run('enchainement');
const E=env.CQC_ENCHAINEMENT;
let registry;
env.CQC_ENCHAINEMENT={register(...args){registry=args;E.register(...args);}};
run('enchainement-poses');
env.CQC_ENCHAINEMENT=E;
const [slots,clocks,plans,actors]=registry;
const enabled=()=>true,disabled=()=>false;
const move=([kind,tag,startup,active,recovery,count,interval,telegraph])=>
  ({kind,tag,startup,active,recovery,count,interval,telegraph:!!telegraph});
function frame(a,name,i,x){
  return {sha256:a,rect:[x,i,24,64],name,index:i};
}
function model(uid,ref){
  const [sha,x,y,w,h,ix,iy,iw,ih]=ref,actions={};
  for(const [j,label] of ['idle','walk','guard','crouch','attack'].entries()){
    const frames=Array.from({length:4},(_,i)=>frame(sha,label,i,10*j));
    actions[label]={frames,fps:0};
  }
  actions.walk.frames[0].rect=[x,y,w,h];
  actions.idle.frames[0].rect=[ix,iy,iw,ih];
  return {uid,actions};
}
const tick=(m,slot,phase,t)=>({versusMove:m,animationActive:true,moveSlot:slot,
  moveKind:m.kind,moveTag:m.tag,attackPhase:phase,phaseProgress:t/m[phase]});
const pose={frame:{name:'source'},index:0,requested:'attack',transition:true};
const table=(engine,sha='a'.repeat(64),plan='wg-ci')=>{
  const head=[sha,7,5,24,64,16,2,24,64];
  const clock=['melee','strike',14,5,24,1,0,0,[[3],[3,3],[3,3,3]],[[4],[4,4],[4,4,4]],[[3],[3,4],[3,4,4],[3,4,4,4]]];
  engine.register(['heavy'],[clock],[plan],[['demo',[0],[[...head,0]]]]);
  return [model('demo',head),move(clock)];
};

test('The combat menu loads the selector and its sheet index exactly once',()=>{
  const html=readFileSync(new URL('../public/cqc/modules/unified-versus-v055.html',import.meta.url),'utf8');
  const index=['cqc-sprite-renderer.js','cqc-enchainement.js','cqc-enchainement-poses.js'].map(file=>{
    const ref='<script src="../src/'+file+'"></script>';
    assert.equal(html.split(ref).length,2);
    return html.indexOf(ref);
  });
  assert.ok(index[0]<index[1]&&index[1]<index[2]);
});

test('All recorded sources match their own clock, cell and direction',()=>{
  assert.equal(actors.length,382);
  assert.equal(new Set(actors.map(a=>a[0])).size,actors.length);
  assert.equal(slots.length,10);
  assert.equal(new Set(slots).size,10);
  const alphabet={i:'idle',j:'idle',k:'idle',l:'idle',w:'walk',x:'walk',y:'walk',z:'walk',
    g:'guard',h:'guard',a:'guard',b:'guard',c:'crouch',d:'crouch',e:'crouch',f:'crouch'};
  const letters={idle:'ijkl',walk:'wxyz',guard:'ghab',crouch:'cdef'};
  let sources=0,transitions=0;
  for(const [uid,ids,looks]of actors){
    assert.equal(ids.length,slots.length);
    assert.ok(looks.length>0);
    const keys=new Set();
    for(const ref of looks){
      const key=ref.slice(0,9).join(',');
      assert.ok(!keys.has(key));keys.add(key);
      assert.match(ref[0],/^[a-f0-9]{64}$/);
      assert.equal(ref.length,19);
      sources++;
      const actor=model(uid,ref);
      for(const [j,slot]of slots.entries()){
        const clock=clocks[ids[j]],m=move(clock);
        const plan=plans[ref[j+9]];
        assert.match(plan,/^[ijklwxyzghabcdef]{0,3}-[ijklwxyzghabcdef]{0,4}$/);
        const [start,end]=plan.split('-');
        if(!start&&!end)continue;
        transitions++;
        for(const [phase,code]of [['startup',start],['recovery',end]]){
          if(!code)continue;
          const prep=phase==='startup';
          const steps=clock[prep?8:end.endsWith('i')?10:9][code.length-1];
          assert.equal(steps.length,code.length);
          let t=prep?0:m.recovery-steps.reduce((a,b)=>a+b,0);
          for(const [i,s]of Array.from(code).entries()){
            const length=steps[prep?i:steps.length-1-i];
            assert.ok(t>=0&&length>=2&&t+length<=m[phase]);
            const label=alphabet[s],pin=letters[label].indexOf(s);
            const expected=actor.actions[label].frames[pin];
            for(const step of [t,t+length-1]){
              const p=tick(m,slot,phase,step);
              const out=E.select(actor,p,pose,enabled);
              assert.equal(out.frame,expected,uid+'/'+slot+'/'+step);
              assert.equal(out.interval,true);
              assert.equal(out.requested,pose.requested);
              assert.equal(out.transition,pose.transition);
            }
            t+=length;
          }
        }
        for(const [phase,i]of [['startup',m.startup-1],['active',0],['recovery',2]]){
          assert.equal(E.select(actor,tick(m,slot,phase,i),pose,enabled),pose);
        }
      }
    }
  }
  assert.equal(sources,4169);
  assert.ok(transitions>32000);
});

test('A launch, impact or muzzle cannot be displaced even if a schedule overlaps it',()=>{
  const ctx=vm.createContext({});run('enchainement',ctx);
  const engine=ctx.CQC_ENCHAINEMENT;
  const [actor]=table(engine);
  const head=[actor.actions.walk.frames[0].sha256,7,5,24,64,16,2,24,64];
  const clock=['projectile','ballistic',8,2,21,3,5,1,[[3],[3,3],[3,3,3]],[[5],[5,5],[5,5,5]],[[3],[3,5],[3,5,5],[3,5,5,5]]];
  engine.register(['heavy'],[clock],['wgc-cwgi'],[['demo',[0],[[...head,0]]]]);
  const m=move(clock),s=(phase,t)=>engine.select(actor,tick(m,'heavy',phase,t),pose,enabled);
  assert.equal(s('startup',0).action,'walk');
  for(let i=3;i<8;i++)assert.equal(s('startup',i),pose);
  for(let i=0;i<2;i++)assert.equal(s('active',i),pose);
  for(let i=0;i<=17;i++)assert.equal(s('recovery',i),pose);
  for(let i=18;i<=20;i++)assert.equal(s('recovery',i).action,'idle');
});

test('Selection preserves reversibility, each original hold, and access settings',()=>{
  const ctx=vm.createContext({});
  run('enchainement',ctx);const engine=ctx.CQC_ENCHAINEMENT;
  const [actor,m]=table(engine);
  const p=tick(m,'heavy','startup',1);
  const at=t=>engine.select(actor,tick(m,'heavy','recovery',t),pose,enabled);
  for(const t of [23,21,22,23])assert.equal(at(t).frame,actor.actions.idle.frames[0]);
  for(const t of [17,20,19,18])assert.equal(at(t).frame,actor.actions.crouch.frames[0]);
  assert.equal(at(16),pose);
  const a=engine.select(actor,p,pose,enabled);
  assert.equal(a.frame,actor.actions.walk.frames[0]);
  assert.equal(engine.select(actor,p,pose,disabled),pose);
  for(const key of ['hit','ko','getup','defeated','ritual','jump','cadenceCore','reducedMotion'])
    assert.equal(engine.select(actor,{...p,[key]:true},pose,enabled),pose,key);
  for(const override of [{motion:false},{animationActive:false},{moveTag:'throw'},{moveSlot:'special'},{phaseProgress:1},{phaseProgress:NaN}])
    assert.equal(engine.select(actor,{...p,...override},pose,enabled),pose);
  for(const [key,value]of Object.entries({startup:12,active:2,recovery:17,count:2,interval:5,telegraph:true,tag:'blade',kind:'parry'}))
    assert.equal(engine.select(actor,{...p,versusMove:{...m,[key]:value}},pose,enabled),pose);
  assert.equal(engine.select(actor,p,pose,enabled).frame,a.frame);
  assert.equal(pose.frame.name,'source');
});

test('A different costume, an unknown sheet or an absent exposure leaves the original intact',()=>{
  const ctx=vm.createContext({});run('enchainement',ctx);
  const engine=ctx.CQC_ENCHAINEMENT;
  const [actor,m]=table(engine);
  const p=tick(m,'heavy','startup',3);
  assert.equal(engine.select(actor,p,pose,enabled).action,'guard');
  for(const alter of [
    q=>q.uid='other',
    q=>q.actions.walk.frames[0].sha256='b'.repeat(64),
    q=>q.actions.walk.frames[0].rect[0]++,
    q=>q.actions.idle.frames[0].rect[3]++,
    q=>delete q.actions.idle,
    q=>delete q.actions.guard
  ]){
    const different=structuredClone(actor);alter(different);
    assert.equal(engine.select(different,p,pose,enabled),pose);
  }
  table(engine,'a'.repeat(64),'c-i');
  assert.equal(engine.select(actor,{...p,phaseProgress:0},pose,enabled).action,'crouch');
});

test('The actual sprite renderer changes accessibility modes without a reload',()=>{
  let limited=false,saved='{}';
  const ctx=vm.createContext({localStorage:{getItem:key=>key==='cqc-v044-profile'?saved:null},
    matchMedia:()=>({matches:limited})});
  run('sprite-renderer',ctx);run('enchainement',ctx);
  const [actor,m]=table(ctx.CQC_ENCHAINEMENT);
  actor.actionMap={heavy:'attack'};actor.versusBeats={heavy:{startup:'crouch',recovery:'guard'}};
  const pick=()=>ctx.CQC_COMBAT_SPRITES.selectFrame(actor,tick(m,'heavy','startup',1));
  assert.equal(pick().frame,actor.actions.walk.frames[0]);
  limited=true;assert.equal(pick().frame,actor.actions.crouch.frames[0]);
  limited=false;assert.equal(pick().interval,true);
  for(const settings of [{motion:false},{reducedMotion:true}]){
    saved=JSON.stringify({settings});
    assert.equal(pick().frame,actor.actions.crouch.frames[0]);
    saved=JSON.stringify({settings:{motion:true}});
    assert.equal(pick().frame,actor.actions.walk.frames[0]);
  }
});

test('The bridge contour stays private to an interval, even after warming the cache',()=>{
  const ctx=vm.createContext({});
  run('cadence',ctx);
  const api=ctx.CQC_CADENCE;
  let profiles=0;
  ctx.CQC_ENCHAINEMENT={register(){}};
  ctx.CQC_CADENCE={register(data,rest,interval){
    assert.equal(rest,true);assert.equal(interval,true);
    api.register(data,rest,interval);
    for(const [sha256,sign,kind,...cells]of data){
      assert.equal(Math.abs(sign),1);
      assert.equal(kind,'roll');
      for(const row of cells){
        const f={sha256,rect:row.slice(0,4)};
        assert.equal(api.lookup(f),null);
        const model=api.lookup(f,true);
        assert.equal(model.sign,sign);
        assert.equal(model.intervalOnly,true);
        assert.equal(model.restOnly,true);
        assert.ok(model.body[1]>0&&model.body[1]<200);
        assert.equal(api.lookup(f),null);
        assert.equal(api.lookup(f,true),model);
        profiles++;
      }
    }
  }};
  run('enchainement-poses',ctx);
  assert.equal(profiles,264);
});
