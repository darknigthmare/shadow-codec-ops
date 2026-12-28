import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const load=id=>readFileSync(new URL('../public/cqc/src/cqc-optique-'+id+'.js',import.meta.url),'utf8');
const gpu=load('gpu'),materials=load('matieres');
function renderer(getContext){
  const root={document:{createElement:()=>({dataset:{},addEventListener(){},getContext})}};
  runInNewContext(gpu,root);
  runInNewContext(materials,root);
  return root;
}
const scene={sx:.1,sy:.2,tint:[.8,.85,.9],sunlight:[1,.8,.65]};
const actor={x:4,y:8,height:8,face:1};
const options={materials:true,reflections:true,subsurface:true,gpuMaterials:true};
function draw(root,settings=options,info=actor,lights=[]){
  const data=Uint8ClampedArray.from(Array(64).fill([162,120,87,105]).flat());
  const ctx={canvas:{width:8,height:8},getImageData:()=>({data}),putImageData(){}};
  root.CQC_OPTIQUE_MATIERES.shade(ctx,info,scene,settings,lights);
  return data;
}

test('Classic presentation, GPU alone and disabled acceleration never request WebGL',()=>{
  let requests=0;
  const root=renderer(()=>{requests++;return null;});
  draw(root,{});
  draw(root,{gpuMaterials:true});
  draw(root,{...options,gpuMaterials:false});
  assert.equal(requests,0);
  assert.equal(root.CQC_OPTIQUE_MATIERES.status().misses,1);
});

test('WebGL unavailable leaves CPU lighting and diffusion intact, without retrying per frame',()=>{
  let requests=0;
  const root=renderer(()=>{requests++;return null;});
  const reference=draw(root,{...options,gpuMaterials:false});
  for(let i=0;i<4;i++)assert.deepEqual(draw(root),reference);
  assert.equal(requests,1);
  assert.equal(root.CQC_OPTIQUE_GPU.status().backend,'canvas2d');
  assert.equal(root.CQC_OPTIQUE_GPU.status().draws,0);
  assert.equal(root.CQC_OPTIQUE_MATIERES.status().hits,4);
});

test('A shader initialization failure does not consume the actor or poison the CPU pose cache',()=>{
  const root=renderer(()=>({
    isContextLost:()=>false,disable(){},createProgram(){throw Error('GPU unavailable');}
  }));
  const fallback=draw(root);
  assert.equal(root.CQC_OPTIQUE_GPU.status().error,'GPU unavailable');
  assert.deepEqual(fallback,draw(root,{...options,gpuMaterials:false}));
  assert.equal(root.CQC_OPTIQUE_MATIERES.status().hits,1);
  assert.equal(fallback[3],105);
});

test('The GPU receives the same unlit pose on relight, and evicted maps release their texture handles',()=>{
  const root=renderer(),poses=[],evicted=[];
  root.CQC_OPTIQUE_GPU={
    shade(ctx,p,w,h,x,y,height,direction,s,settings,lights,skin){
      assert.deepEqual([w,h,x,y,height],[8,8,0,0,8]);
      assert.ok(Math.abs(Math.hypot(...direction)-1)<1e-6);
      assert.ok(skin>0);
      poses.push(p);return false;
    },
    release:p=>evicted.push(p)
  };
  const unlit=draw(root),lit=draw(root,options,actor,[{x:2,y:4,color:[1,0,0],radius:3,intensity:1}]);
  assert.notDeepEqual(unlit,lit);
  assert.equal(poses[0],poses[1]);
  assert.equal(new Uint8Array(poses[0].raw.buffer)[0],162);
  for(let i=0;i<root.CQC_OPTIQUE_MATIERES.status().maxEntries;i++)draw(root,options,{...actor,pose:'pose'+i});
  assert.deepEqual(evicted,[poses[0]]);
});
