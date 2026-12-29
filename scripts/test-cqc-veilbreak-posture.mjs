import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url),'utf8');
const local=file=>read('originals/veilbreak/'+file);
const roster=JSON.parse(read('data/veilbreak-content.json'));
const characters=[...roster.fighters,...roster.enemies,...roster.bosses];
const host=vm.createContext({});
for(const file of ['battle-poses','battle-defense','battle-low','battle-posture','battle-machines','rig-joints','stilt-rig','goliath-rig','custodian-rig']){
  vm.runInContext(local(file+'.js'),host,{filename:file+'.js'});
}
const posture=host.VeilbreakPosture,rig=host.VeilbreakMachinery;
const humans=characters.filter(f=>f.visual.kind==='human');
const moves=f=>Object.entries(f.combat.moves);
const actor=(f,name,def)=>({f,life:100,max:100,attack:{name,def,t:1},onGround:true});
const length=d=>d.startup+d.active+d.recovery;
function pack(f,path){
  const cells=phases=>phases.map(phase=>Object.freeze({image:path,phase,x:2,y:5,w:306,h:500,ratio:.94,sole:151,offset:0}));
  const map=names=>new Map([[path,{id:f.id,cells:cells(names)}]]);
  return {
    poses:map(['anticipation','active','recovery']),
    defense:map(['guard','crouch','low-guard','stagger']),
    low:new Map([[path,{id:f.id,low:{cells:cells(['low-anticipation','low-active','low-recovery'])},
      ...(f.id==='vb_switchback'?{specialDown:{cells:cells(['specialDown-anticipation','specialDown-active','specialDown-recovery'])}}:{})}]]),
    jump:map(['rise','apex','land']),
    walk:map(Array.from({length:8},(_,i)=>'walk-'+(i+1)))
  };
}
function pose(p,art,banks,reduced=false){
  return host.VeilbreakLow.frame(banks.low,p,art,reduced)||
    host.VeilbreakDefense.frame(banks.defense,p,art,reduced)||
    host.VeilbreakPoses.frame(banks.poses,p,art)||posture.frame(p,art,banks,reduced);
}
const draw=(ctx,p,art,cell,reduced=false)=>posture.draw(ctx,p,art,cell,160,240,.48,p.attack?.t||0,reduced);
function context(){
  let current=[0,0,0],stack=[],calls=[];
  return {
    calls,save(){stack.push(current.slice());},restore(){current=stack.pop();},
    beginPath(){},closePath(){},clip(){},moveTo(){},lineTo(){},rect(){},
    translate(dx,dy){current[0]+=dx;current[1]+=dy;},rotate(a){current[2]+=a;},
    drawImage(...args){calls.push([current.slice(),...args]);},
    check(){assert.equal(stack.length,0);assert.deepEqual(current,[0,0,0]);}
  };
}

test('each human command has three articulated intervals and keeps one outfit and its planted base',()=>{
  let checked=0;
  for(const f of humans)for(const {sprite:path} of f.costumes?.length?f.costumes:[f]){
    const banks=f.playable?pack(f,path):{poses:new Map(),low:new Map(),defense:new Map()},art={image:path,path,bounds:{x:1,y:2,w:320,h:480}};
    for(const [name,def] of moves(f)){
      const p=actor(f,name,def),before=JSON.stringify(p.attack.def),intervals=[new Set(),new Set(),new Set()];
      for(let t=1;t<length(def);t++){
        p.attack.t=t;
        const cell=pose(p,art,banks);
        assert.equal(cell?.image||path,path);
        const ctx=context(),rendered=draw(ctx,p,art,cell);
        ctx.check();
        const segment=t<def.startup?0:t<def.startup+def.active?1:2;
        if(rendered){
          if(f.id==='vb_boss_deadweight_oren')assert.equal(ctx.calls.length,4);
          else assert.ok(ctx.calls.length===2||ctx.calls.length===3);
          assert.deepEqual(ctx.calls[0][0],[0,0,0]);
          for(const [transform,img,...rect] of ctx.calls){
            assert.equal(img,path);
            assert.ok(transform.every(Number.isFinite));
            assert.ok(Math.abs(rect[6]*rect[3]-rect[7]*rect[2])<1e-7);
          }
        }
        const release=def.kind==='projectile'&&t>=def.startup&&(
          t===def.startup||def.interval&&(t-def.startup)%def.interval===0&&(t-def.startup)/def.interval<def.count);
        if(release){
          assert.equal(rendered,false);
          assert.ok(!cell);
        }
        if((name==='low'||name==='light')&&t===def.startup&&f.playable)assert.equal(rendered,false);
        const angles=ctx.calls.map(([r])=>Math.round(r[2]*1000));
        intervals[segment].add([cell?.phase,...angles].join(','));
      }
      assert.equal(JSON.stringify(p.attack.def),before);
      for(const [index,n] of [def.startup-1,def.active,def.recovery-1].entries()){
        assert.ok(intervals[index].size>=Math.min(index===1?2:4,n),[f.id,name,index,intervals[index].size].join('/'));
      }
      checked++;
    }
  }
  assert.equal(checked,1010);
});

test('reduced mode keeps only timing cues and never borrows a different outfit or an absent sheet',()=>{
  const f=roster.fighters[0],path=f.sprite,banks=pack(f,path),art={path};
  const p=actor(f,'heavy',f.combat.moves.heavy);
  assert.equal(posture.frame(p,{path:'missing'},banks,false),undefined);
  assert.equal(posture.frame({...p,f:roster.fighters[1]},art,banks,false),undefined);
  for(const [name,def] of moves(f)){
    const q=actor(f,name,def),keys=new Set();
    for(let i=1;i<length(def);i++){
      q.attack.t=i;
      const cell=pose(q,art,banks,true);
      keys.add(cell?.phase);
      assert.equal(draw(null,q,art,cell,true),false);
    }
    assert.ok(keys.size<=3);
  }
  p.hit=10;
  assert.equal(posture.frame(p,art,banks,false),null);
  assert.equal(pose(p,art,banks).phase,'stagger');
  assert.equal(draw(null,p,art,{action:'intro'}),false);
  assert.equal(draw(null,p,art,{mobility:'jump'}),false);
  assert.equal(draw(null,{...p,life:0},art,null),false);
});

test('machine drives are bounded, stationary in reduced motion, and neutral at every discharge',()=>{
  let checked=0,shots=0;
  for(const f of characters.filter(f=>f.visual.kind==='machine')){
    const variants=f.phases||[{}];
    for(const [index] of variants.entries())for(const [name,base] of moves(f)){
      const def=Object.assign({},base,...variants.slice(0,index+1).map(stage=>stage.combatOverrides?.[name]));
      const p=actor(f,name,def);
      const positions=new Set();
      for(let t=1;t<length(def);t++){
        p.attack.t=t;
        const data=rig.pose(p,180,120,t,index,false);
        assert.equal(rig.pose(p,180,120,t,index,true).stroke,null);
        const age=t-def.startup,fire=def.kind==='projectile'&&(
          age===0||age>0&&def.interval&&age%def.interval===0&&age/def.interval<def.count);
        if(fire){assert.equal(data.stroke,null);shots++;continue;}
        const motion=data.stroke;
        assert.ok(Object.values(motion).every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
        assert.ok(motion.guide>=0&&motion.effort>=0&&motion.load>=0);
        positions.add(Math.round(1000*motion.impulse));
        const layout=f.id==='vb_boss_custodian_k8'?host.VeilbreakCustodian:f.id==='vb_boss_drydock_goliath'?host.VeilbreakGoliath:null;
        if(layout)for(const leg of layout.layout(data).legs){
          assert.equal(leg.planted,true);
          if(leg.bend){
            for(const [at,len] of [[leg.root,leg.u],[leg.end,leg.l]]){
              assert.ok(Math.abs(Math.hypot(at.x-leg.bend.x,at.y-leg.bend.y)-len)<1e-6);
            }
          }
        }
      }
      assert.ok(positions.size>8,f.id+'/'+name);
      checked++;
    }
  }
  assert.equal(checked,410);
  assert.ok(shots>50);
});

test('delayed fire, grounded kicks, carried blades and reactions keep their intended bearings',()=>{
  const player=id=>roster.fighters.find(f=>f.id===id);
  const blade=player('vb_morrow_6');
  const art={image:blade.sprite,path:blade.sprite,bounds:{x:1,y:2,w:320,h:480}};
  const p=actor(blade,'heavy',blade.combat.moves.heavy);
  const tools=pack(blade,art.path);
  p.attack.t=p.attack.def.startup;
  assert.equal(pose(p,art,tools),null);
  const first=context();
  assert.ok(draw(first,p,art,null));
  assert.equal(first.calls.length,3);
  assert.ok(first.calls[2][0][2]<-Math.PI/3);
  const alt=blade.costumes[1].sprite,empty=pack(blade,alt);
  assert.equal(pose(p,{path:alt},empty).image,alt);

  const runner=player('vb_switchback'),banks=pack(runner,runner.sprite);
  const q=actor(runner,'heavy',runner.combat.moves.heavy);
  q.attack.t=q.attack.def.startup;
  const knee=pose(q,{path:runner.sprite},banks);
  assert.equal(knee.phase,'rise');
  assert.equal(knee.tuck,0);
  const ctx=context();
  assert.ok(draw(ctx,q,{path:runner.sprite},knee));
  assert.ok(ctx.calls[1][0][2]<-Math.PI/2);
  assert.deepEqual(ctx.calls[0][0],[0,0,0]);
  ctx.check();

  p.projectiles=[{age:1,reflections:0}];
  assert.equal(draw(null,p,art,null),false);
  p.projectiles[0].reflections=1;
  const repeat=context();
  assert.ok(draw(repeat,p,art,null));
  assert.deepEqual(repeat.calls,first.calls);
  p.attack=null;p.lastHit=78;
  for(const key of ['hit','blockstun']){
    p[key]=12;
    const before=JSON.stringify(p),reaction=context();
    assert.equal(posture.draw(null,p,art,null,160,240,.48,78,false),false);
    assert.ok(posture.draw(reaction,p,art,null,160,240,.48,81,false));
    assert.deepEqual(reaction.calls[0][0],[0,0,0]);
    assert.ok(reaction.calls[1][0][2]<0);
    assert.equal(JSON.stringify(p),before);reaction.check();
    p[key]=0;
  }
});
