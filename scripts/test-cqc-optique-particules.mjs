import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique-particules.js',import.meta.url),'utf8');
const effect={x:620,y:430,kind:'hit',tag:'blade',t:35,max:40};
const impact=Object.freeze({frame:88,fx:Object.freeze([Object.freeze(effect)])});
const view={toX:x=>x,toY:y=>y,zoom:1};

function setup(document){
  const root=vm.createContext({document});
  vm.runInContext(source,root);
  const hits=[];
  const c={
    canvas:{width:1280,height:720},globalAlpha:1,save(){},restore(){this.globalAlpha=1;},
    beginPath(){},moveTo(x,y){hits.push({x,y,colour:this.fillStyle,alpha:this.globalAlpha});},
    lineTo(){},closePath(){},fill(){},drawImage(){}
  };
  return {...root.CQC_OPTIQUE_PARTICULES,hits,c};
}

test('Spray follows the simulation clock, survives replay seeks and never mutates the impact',()=>{
  const {draw,hits,c}=setup();
  assert.equal(draw(c,impact,view),14);
  const first=hits.splice(0);
  assert.equal(draw(c,{frame:89,fx:[{...effect,t:34}]},view),14);
  assert.notDeepEqual(hits.splice(0),first);
  draw(c,impact,view);
  assert.deepEqual(hits.splice(0),first);
  draw(c,impact,{...view,toX:x=>x+100});
  assert.ok(hits.every((p,i)=>Math.abs(p.x-first[i].x-100)<.001 && p.y===first[i].y));
});

test('Spray excludes UI events, expired impacts, non-defensive rings and offscreen sparks',()=>{
  const {draw,c}=setup();
  const count=overrides=>draw(c,{frame:88,fx:[{...effect,...overrides}]},view);
  assert.equal(count({kind:'ring',tag:'shield'}),10);
  assert.equal(count({kind:'guard'}),10);
  assert.equal(count({kind:'blast',max:26,t:25}),24);
  for(const other of [{kind:'ring',tag:'cloak'},{kind:'text'},{t:0},{t:22},{x:-400},{y:Infinity}])
    assert.equal(count(other),0);
  assert.equal(draw(c,{frame:88,fx:Array(100).fill(effect)},view),128);
});

test('No flash halves and dims the same sparks. Reduced motion suppresses the entire spray',()=>{
  const {draw,hits,c,status}=setup();
  draw(c,impact,view);
  const first=hits.splice(0);
  assert.equal(draw(c,impact,{...view,noFlash:true}),7);
  assert.ok(hits.every((p,i)=>p.x===first[2*i].x && p.alpha<first[2*i].alpha));
  assert.equal(draw(c,impact,{...view,reducedMotion:true,instancing:true}),0);
  assert.equal(status().backend,'none');
  assert.equal(status().available,null);
});

test('GPU fallback is lazy, does not repeatedly request an unavailable context, and preserves positions',()=>{
  let attempts=0;
  const {draw,c,hits,status}=setup({createElement:()=>({
    addEventListener(){},getContext(){attempts++;return null;}
  })});
  draw(c,impact,view);
  const first=hits.splice(0);
  assert.equal(attempts,0);
  for(let i=0;i<2;i++){
    draw(c,impact,{...view,instancing:true});
    assert.equal(status().backend,'canvas2d');
    assert.equal(status().available,false);
    assert.deepEqual(hits.splice(0),first);
  }
  assert.equal(attempts,1);
});

test('Pressure bursts and smoke release no fire sparks',()=>{
  const {draw,c}=setup();
  for(const tag of ['tranq','smoke']){
    assert.equal(draw(c,{frame:50,fx:[{...effect,kind:'blast',tag,max:26,t:25}]},view),0);
  }
});
