import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const cqc='public/cqc/',vb=cqc+'originals/veilbreak/';
const host=vm.createContext({});
for(const file of ['battle-space','battle-machines','small-machines']){
  vm.runInContext(read(vb+file+'.js').toString(),host,{filename:file+'.js'});
}
const {VeilbreakSpace:space,VeilbreakSmall:small,VeilbreakMachinery:machinery}=host;
const {enemies}=JSON.parse(read(cqc+'data/veilbreak-content.json'));
const group=enemies.filter(f=>f.visual.kind==='machine'&&f.loreHeightMeters===.7);
const cuts=JSON.parse(read('docs/cqc-reprise/2026-12-12/kinetics/small/contact.json'));
const source=JSON.parse(read('docs/cqc-reprise/2026-12-12/scale/qa/alpha-bounds.json'));
const packs=await machinery.load(group.map(f=>f.id),()=>assert.fail('no extra artwork required'));
const refs=f=>{
  const bounds=cuts[f.id].bounds;
  const {w:width,h:height}=space.measure(f,bounds);
  return {bounds,width,height,image:f.id};
};
function recorder(){
  let depth=0;
  const calls=[];
  const ctx=new Proxy({},{
    get(_,name){
      return (...args)=>{
        if(name==='save')depth++;
        if(name==='restore')assert.ok(--depth>=0);
        for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),name);
        calls.push([name,...args]);
      };
    },
    set(_,name,value){calls.push([name,value]);return true;}
  });
  return {ctx,calls,done:()=>assert.equal(depth,0)};
}
function capture(f,extra={}){
  const {width,height,bounds:b,image}=refs(f),{ctx,calls,done}=recorder();
  const pose=Object.freeze({width,height,id:f.id,frame:22,walk:null,direction:1,
    windup:0,strike:0,recover:0,guard:false,hit:false,dead:false,still:false,phase:0,...extra});
  small.draw(ctx,image,b,pose);
  done();
  const native=['drawImage',image,b.x,b.y,b.w,b.h,0,0,width,height];
  assert.deepEqual(calls.find(c=>c[0]==='drawImage'),native);
  assert.equal(calls.filter(c=>c[0]==='drawImage'&&c[8]===width).length,1);
  assert.ok(calls.every(c=>c[0]!=='clearRect'&&c[0]!=='getImageData'));
  return calls;
}
test('eight original machine PNGs match the measured files and load via the combat registry',()=>{
  assert.equal(group.length,8);
  assert.equal(packs.size,group.length);
  assert.match(read(vb+'battle.html').toString(),/src="small-machines\.js"/);
  for(const f of group){
    assert.equal(packs.get(f.id).module,small);
    assert.equal(createHash('sha256').update(read(cqc+f.sprite)).digest('hex'),source[f.id].sha256);
    const proof=cuts[f.id];
    assert.equal(proof.bounds.w,source[f.id].w);
    assert.equal(proof.bounds.h,source[f.id].h);
    assert.equal(proof.outsideCanvasOrBelowFloor+proof.reducedMotionDrift+proof.defeatedDrift,0);
    if(f.controllerRequirements?.stationary)assert.equal(proof.baseMovement,0);
  }
});
test('both facings preserve actor data, alpha crop and canvas stack through the live adapter',()=>{
  for(const f of group)for(const face of [-1,1]){
    const {image,bounds,width,height}=refs(f);
    const p={f,x:350,slot:0,life:100,face};
    const q={f,x:800,slot:1,life:100,face:-face};
    const state={a:p,b:q,frame:1,round:1,phase:'fight',options:{veilbreakBounds:{['0:'+f.id]:bounds,['1:'+f.id]:bounds}}};
    host.CQC_PASS19_VERSUS_SPATIAL.placeRound(state);
    machinery.advance(state,[p]);
    const displacement=f.controllerRequirements?.stationary?0:4;
    p.x+=displacement*face;
    state.frame++;
    machinery.advance(state,[p]);
    assert.equal(machinery.pose(p,width,height,2,0,false).distance,displacement);
    const actor=JSON.stringify(p),r=recorder();
    assert.ok(machinery.draw(r.ctx,packs,p,{image,bounds},width,height,state.frame,0,false));
    r.done();
    assert.equal(JSON.stringify(p),actor);
    assert.deepEqual(r.calls,capture(f,machinery.pose(p,width,height,2,0,false)));
  }
});
test('travel reverses, the fixed platform ignores travel and each signal reacts without wall time',()=>{
  for(const f of group){
    const idle=capture(f),forward=capture(f,{walk:1}),backward=capture(f,{walk:1,direction:-1});
    if(f.controllerRequirements?.stationary){
      assert.deepEqual(forward,idle);
      assert.deepEqual(backward,idle);
    }else assert.notDeepEqual(forward,backward,f.id);
    for(const action of [{guard:true},{hit:true},{windup:.5},{strike:.3},{recover:.45}]){
      assert.notDeepEqual(capture(f,action),idle,f.id);
    }
    for(const status of [{still:true},{dead:true}]){
      assert.deepEqual(capture(f,status),capture(f,{...status,frame:8071,walk:0,distance:-33,brace:1,kick:.1}));
    }
  }
});
test('the supporting soles compensate world movement and the pads keep their original orientation',()=>{
  for(const id of ['tripod_tug','countermine_beetle','ceiling_crawler']){
    const f=group.find(f=>f.id==='vb_enemy_'+id);
    const {height,bounds}=refs(f);
    function feet(distance){
      const path=capture(f,{walk:0,distance});
      const feet=[];
      // A plate is a rigid source rectangle with only a preceding translation.
      path.forEach(([name],i)=>{
        if(name==='drawImage'&&path[i-1]?.[0]==='translate'&&path[i-2]?.[0]==='save'){
          const [,dx,dy]=path[i-1];
          feet.push({x:distance+dx*height/bounds.h,y:dy});
        }
      });
      return feet;
    }
    for(const direction of [1,-1]){
      const a=feet(2*direction),b=feet(2.1*direction);
      assert.equal(a.length,id==='ceiling_crawler'?4:3);
      assert.equal(a.filter(v=>v.y===0).length,2);
      for(const [i,p] of a.entries())if(p.y===0)assert.ok(Math.abs(p.x-b[i].x)<1e-6,f.id);
    }
  }
});
