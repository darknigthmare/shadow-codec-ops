import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/cqc/src/cqc-optique-matieres.js',import.meta.url),'utf8');

function renderer(document){
  const root={document};
  runInNewContext(source,root);
  return root.CQC_OPTIQUE_MATIERES;
}
const scene={sx:.1,sy:.2,tint:[.8,.85,.9],sunlight:[1,.8,.65]};
const actor={x:4,y:8,height:8,face:1};
function sample(color=[86,91,95,255],info={},options={},lights=[],env=scene){
  const data=Uint8ClampedArray.from(Array(64).fill(color).flat());
  const ctx={
    canvas:{width:8,height:8},
    getImageData:(...rect)=>{assert.deepEqual(rect,[0,0,8,8]);return {data};},
    putImageData:(img,x,y)=>{assert.equal(img.data,data);assert.equal(x+y,0);}
  };
  renderer().shade(ctx,{...actor,...info},env,options,lights);
  return (x,y)=>Array.from(data.subarray((y*8+x)*4,(y*8+x+1)*4));
}

test('Opposite lighting directions reverse the response of the two edge normals',()=>{
  const a=sample(undefined,{machine:true},{materials:true});
  const b=sample(undefined,{machine:true},{materials:true},[],{...scene,sx:.9});
  assert.ok(a(0,4)[0]>a(7,4)[0]);
  assert.ok(b(0,4)[0]<b(7,4)[0]);
  assert.deepEqual(a(0,4),b(7,4));
});

test('Stage reflections affect the facing weapon and armor but spare skin and cloth',()=>{
  const color=[86,91,89,255],skin=[170,125,94,255],options={reflections:true};
  const right=sample(color,{weapon:'rifle'},options);
  const left=sample(color,{weapon:'rifle',face:-1},options);
  assert.deepEqual(right(1,4),color);
  assert.notDeepEqual(right(6,4),color);
  assert.deepEqual(right(6,4),left(1,4));
  assert.deepEqual(sample(skin,{armored:true},options)(6,4),skin);
  assert.notDeepEqual(sample(skin,{machine:true},options)(6,4),skin);
  assert.notDeepEqual(sample(color,{armored:true},options)(2,4),color);
});

test('A local light decays to zero and never changes transparent or cloaked alpha',()=>{
  const c=[86,91,95,82],fire=[{x:3,y:4,color:[1,0,0],radius:3,intensity:.7}];
  const lit=sample(c,{},{},fire);
  assert.ok(lit(3,4)[0]>lit(5,4)[0]);
  assert.equal(lit(3,4)[3],82);
  assert.deepEqual(lit(7,4),c);
  assert.deepEqual(sample([0,0,0,0],{machine:true},{materials:true,reflections:true},fire)(3,4),[0,0,0,0]);
});

test('Readback is optional and bypassed for the untouched profile',()=>{
  let reads=0;
  const ctx={canvas:{width:8,height:8},getImageData(){reads++;throw Error('SecurityError');}};
  const r=renderer();
  r.shade(ctx,actor,scene,{},[]);
  assert.equal(reads,0);
  r.shade(ctx,actor,scene,{materials:true},[]);
  assert.equal(reads,1);
});

test('Explicit deck conditions take precedence over distant rain and sea',()=>{
  const api=renderer();
  assert.equal(api.wet({id:'dry_dock',weather:'rain',wet:false}),false);
  assert.equal(api.wet({id:'ferry',wet:true}),true);
  assert.equal(api.wet({id:'field',weather:'petals'}),false);
  assert.equal(api.wet({id:'dock'},{weather:{type:'rain'}}),true);
  assert.equal(api.wet({id:'ocean_base',weather:'none'}),false);
});

test('Water projection mirrors only actor canvases at the shared baseline and clears between frames',()=>{
  const ops=[];
  const mirror={save(){},restore(){},drawImage(src){ops.push(src);},setTransform(...a){ops.push(a);},
    createLinearGradient(){return {addColorStop(){}};},fillRect(){},clearRect(){ops.push('clear');}};
  const api=renderer({createElement(){return {getContext(){return mirror;}};}});
  const layer={canvas:{}},screen={drawImage(src,x,y,w,h,dx,dy){assert.ok(dy>=568&&dy+h<=720);ops.push(dy);}};
  api.reflect(layer);
  api.water(screen,[]);
  const m=ops[0],project=y=>m[3]*y+m[5];
  assert.ok(Math.abs(project(568))<1e-6);
  assert.ok(project(448)>60);
  assert.equal(ops[1],layer.canvas);
  assert.equal(ops[2],568);
  assert.equal(ops.at(-1),'clear');
});
