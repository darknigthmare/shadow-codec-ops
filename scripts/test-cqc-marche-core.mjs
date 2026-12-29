import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const read = name => readFileSync(new URL('../public/cqc/' + name,import.meta.url),'utf8');
const env = createContext({});
env.window = env;
const source = read('modules/core-v032.html');
runInContext(source.slice(source.indexOf('const CATALOG='),source.indexOf('const CHRONICLES=')),env);
for (const name of ['pass16-core-sprites','pass17-core-costumes','pass28-core-presentation']) {
  runInContext(read('src/cqc-' + name + '.js'),env);
}
const {strideMotion,drawActor} = env.CQC_PASS16_CORE_SPRITES;
const state = {phase:'fight'};
const pose = {walk:true};
const actor = {id:'solid',x:231.76,y:0,vx:0,input:{left:true},animKey:'walkBackward',
  facing:1,health:10000,vigilance:10000,speed:5,slot:0};
const measure = (a,v=pose,s=state) => strideMotion(a,v,s,.84,'test');
const records = [];
const entry = {displayHeight:300,coreDisplayHeight:240,actions:{walk:{frames:[{}]}}};
env.CQC_COMBAT_SPRITE_CATALOG = {entries:{core__solid:entry}};
env.CQC_COMBAT_COSTUME_CATALOG = env.CQC_COMBAT_SPRITE_CATALOG;
env.CQC_COSTUMES_PASS17 = {normalize:(_,name)=>name};
env.CQC_COMBAT_SPRITES = {
  has:()=>true, hasStride:()=>true,getEntry:()=>entry,
  previewGeometry:()=>({scale:1,standingHeight:300,x:0,y:0,bodyX:0,floor:0}),
  draw(c,f,x,y,face,scale,pose) { records.push({f,face,scale,pose}); return true; }
};
const canvas = {save(){},restore(){}};
const hooks = {renderOptions:{},getMove:env.getMove};

test('Core walks from held movement despite zero vx and changes direction independently on each side',()=>{
  const s=env.createMatch({mode:'training',externalDummy:true,player:'solid',opponent:'raiden'});
  const contacts = [new Set(),new Set()];
  for(let i=0;i<32;i++){
    env.stepMatch(s,[{right:true},{left:true}]);
    for(const f of s.fighters){
      assert.equal(f.animKey,'walkForward');
      assert.equal(f.vx,0);
      const old=JSON.stringify(f);
      assert.equal(drawActor(canvas,f,i/60,s,hooks),true);
      const motion=records.pop().pose.nativeSpriteMotion;
      assert.equal(motion.worldX,Math.round(f.x));
      assert.equal(motion.velocityX,f.facing*f.speed);
      contacts[f.slot].add(motion.worldX);
      assert.equal(JSON.stringify(f),old);
    }
  }
  assert.deepEqual(contacts.map(s=>s.size),[32,32]);
  assert.equal(measure(actor).velocityX,-5);
  assert.equal(measure({...actor,input:{right:true},vx:-5.2}).velocityX,5);
  assert.equal(measure({...actor,input:{right:true},vx:-5.2}).worldX,232);
});

test('Inertia, hit reaction, forced movement and fake walking keys do not drive a step',()=>{
  const inert={...actor,vx:16};
  for(const extra of [{input:{}},{input:{left:true,right:true}},{input:{right:true,guard:true}},
    {input:{right:true,down:true}},{dash:8},{attack:{}},{hitstun:12},{knockdown:4},{blocking:true},
    {blockstun:2},{animKey:'idle'},{animKey:'dash'},{animKey:'jumpFall'},{speed:0},{x:NaN}]){
    assert.equal(measure({...inert,...extra}),undefined);
  }
  for(const extra of [{reducedMotion:true},{jump:true},{ko:true},{getup:true},{guard:true},{hit:true}])
    assert.equal(measure(actor,{...pose,...extra}),undefined);
  assert.equal(measure(actor,pose,{phase:'intro'}),undefined);
  assert.equal(measure(actor,pose,{...state,grapple:{}}),undefined);
  // A paused repaint keeps the exact same contact and scale.
  assert.deepEqual(measure(actor,pose,{...state,paused:true}),measure(actor));
});

test('Original, costume and oversized boss cameras use their actual painting scales and coordinates',()=>{
  const f=Object.freeze({...actor,input:Object.freeze({...actor.input})});
  const base=(fn,q,s=state,o=hooks)=>{
    assert.ok(fn(canvas,q,0,s,o));
    return records.pop();
  };
  const native=base(drawActor,f);
  const suit=base(env.CQC_PASS17_CORE_COSTUMES.drawActor,{...f,costume:'nextgen'});
  const hero=base(env.CQC_PASS28_CORE_PRESENTATION.drawHuman,{...f,id:'snake_mg2'},{...state,boss:{id:'mgd'}});
  for(const [sample,source] of [[native,'owner'],[suit,'costume'],[hero,'boss']]){
    const motion=sample.pose.nativeSpriteMotion;
    assert.equal(motion.source,'engine-core-'+source);
    assert.equal(motion.worldX,source==='boss'?f.x:Math.round(f.x));
    assert.equal(motion.nativeWorldScale,sample.scale);
    assert.equal(motion.velocityX,-f.speed);
  }
  assert.equal(base(drawActor,f,state,{renderOptions:{reducedMotion:true}}).pose.nativeSpriteMotion,undefined);
  const impact=base(drawActor,{...f,input:{},hitstun:5,vx:5.7});
  assert.equal(impact.pose.nativeSpriteMotion,undefined);
  const dash=base(drawActor,{...f,animKey:'dash',dash:5,vx:-13});
  assert.equal(dash.pose.nativeSpriteMotion.velocityX,-13);
});
