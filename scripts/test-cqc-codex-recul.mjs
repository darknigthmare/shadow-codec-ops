import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const runtime=vm.createContext({});
vm.runInContext(readFileSync(new URL('../public/cqc/src/cqc-cadence.js',import.meta.url),'utf8'),runtime);

function paint(motion,entityKey,native,sign=1){
  const frame={rect:[10,20,200,200],pivot:[.5,1],muzzle:native};
  const model={kind:'roll',sign,width:200,body:[97,120,31,0],arm:[110,48,20,82]};
  const velocity={tilt:-2,drop:1.75,arm:-5,nod:0};
  const stack=[],ink=[];
  let state=[1,0,0,1,0,0];
  const c={
    save(){stack.push(state);},restore(){state=stack.pop();},
    getTransform(){const [a,b,c,d,e,f]=state;return {a,b,c,d,e,f};},
    scale(x,y){const [a,b,c,d,e,f]=state;state=[a*x,b*x,c*y,d*y,e,f];},
    translate(x,y){const [a,b,c,d,e,f]=state;state=[a,b,c,d,e+a*x+c*y,f+b*x+d*y];},
    rotate(v){
      const [a,b,c,d,e,f]=state,x=Math.cos(v),y=Math.sin(v);
      state=[a*x+c*y,b*x+d*y,c*x-a*y,d*x-b*y,e,f];
    },
    beginPath(){},rect(){},clip(){},moveTo(){},lineTo(){},closePath(){},
    drawImage(_image,...bounds){ink.push({matrix:state,bounds});}
  };
  Object.freeze(frame);
  assert.equal(runtime.CQC_CADENCE.paint(c,frame,{},1,model,velocity,motion,{entityKey}),true);
  assert.equal(stack.length,0);
  assert.equal(ink.length,3);
  return ink;
}

test('A Codex observer follows the actual clipped forearm or torso without changing any drawing',()=>{
  for(const sign of [-1,1]){
    const plain=paint(undefined,'duel',undefined,sign);
    for(const [x,y,layer] of [[169,49,2],[169,86,1],[72,49,1]]){
      const u=sign===1?x:200-x;
      const observer={source:'codex',codexMuzzle:()=>[10+u,20+y,0]};
      const ink=paint(observer,'codex-test-'+sign,undefined,sign);
      assert.deepEqual(ink,plain);
      const [a,b,c,d,e,f]=ink[layer].matrix;
      assert.ok(Math.abs(observer.barrel.x-(a*u+c*y+e))<1e-8);
      assert.ok(Math.abs(observer.barrel.y-(b*u+d*y+f))<1e-8);
    }
  }
});

test('A match, an unmarked pose and a native muzzle cannot invoke the optional observer',()=>{
  const fail=()=>assert.fail('Observer escaped the Codex or replaced the native marker');
  const baseline=paint(undefined,'duel');
  for(const [key,source] of [['duel','codex'],['codex-test','versus'],['duel',undefined],[undefined,'codex']]){
    const motion={source,codexMuzzle:fail};
    assert.deepEqual(paint(motion,key),baseline);
    assert.equal(motion.barrel,undefined);
  }
  const motion={source:'codex',codexMuzzle:fail},native=[177,63,0];
  assert.deepEqual(paint(motion,'codex-test',native),baseline);
  assert.ok(Number.isFinite(motion.barrel.x+motion.barrel.y+motion.barrel.angle));
});
