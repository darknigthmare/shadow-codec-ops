import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/cqc/src/cqc-optique-matieres.js',import.meta.url),'utf8');

function renderer(document,surfaces,decor){
  const root={document,CQC_OPTIQUE_SURFACES:surfaces,CQC_DEGATS_DECOR:decor};
  runInNewContext(source,root);
  return root.CQC_OPTIQUE_MATIERES;
}
const scene={sx:.1,sy:.2,tint:[.8,.85,.9],sunlight:[1,.8,.65]};
const actor={x:4,y:8,height:8,face:1};
function sample(color=[86,91,95,255],info={},options={},lights=[],env=scene,api=renderer()){
  const data=Uint8ClampedArray.from(Array(64).fill(color).flat());
  const ctx={
    canvas:{width:8,height:8},
    getImageData:(...rect)=>{assert.deepEqual(rect,[0,0,8,8]);return {data};},
    putImageData:(img,x,y)=>{assert.equal(img.data,data);assert.equal(x+y,0);}
  };
  api.shade(ctx,{...actor,...info},env,options,lights);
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

test('Moving scenery emitters affect only reflective surfaces and never consume direct light slots',()=>{
  const light={x:3,y:3,radius:5,color:[1,0,0],intensity:.8};
  const api=renderer(null,null,{reflectors:()=>[light]});
  const info={state:{},view:{},machine:true},opt={sceneryDamage:true,reflections:true};
  const base=[73,75,78,129],fire=[{x:3,y:3,radius:4,color:[0,.4,.7],intensity:.5}];
  const render=(options=opt,actor=info,color=base)=>sample(color,actor,options,fire,scene,api);
  const original=render({reflections:true}),lit=render();
  assert.ok(lit(3,3)[0]>original(3,3)[0]);
  assert.deepEqual(lit(3,3).slice(1),original(3,3).slice(1));
  assert.deepEqual(render({sceneryDamage:true})(3,3),render({})(3,3));
  const human={...info,machine:false};
  for(const color of [base,[170,125,94,129]])
    assert.deepEqual(render(opt,human,color)(3,3),render({reflections:true},human,color)(3,3));
  const armed={...human,weapon:'rifle'};
  light.x=6;
  assert.ok(render(opt,armed)(6,3)[0]>render({reflections:true},armed)(6,3)[0]);
  light.x=300;
  assert.deepEqual(render()(3,3),original(3,3));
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
  r.shade(ctx,{...actor,machine:true},scene,{subsurface:true},[]);
  assert.equal(reads,0);
  r.shade(ctx,actor,scene,{materials:true},[]);
  assert.equal(reads,1);
});

test('Pose cache compares all RGBA channels, identity and pose but relights every frame',()=>{
  const api=renderer(),base=[86,91,95,255],options={materials:true};
  const render=(info={},color=base,lights=[],env=scene)=>sample(color,info,options,lights,env,api);
  const dim=render(),rev={...scene,sx:.9};
  const flare=[{x:0,y:4,color:[1,0,0],radius:3,intensity:.8}];
  assert.notDeepEqual(render({},base,[],rev)(0,4),dim(0,4));
  assert.deepEqual(render({},base,flare,rev)(0,4),sample(base,{},options,flare,rev)(0,4));
  assert.equal(api.status().hits,2);
  for(const field of [{face:-1},{uid:'b'},{costume:'b'},{pose:'crouch'},{weapon:'rifle'},{machine:true}])render(field);
  for(const i of [0,1,2,3]){
    const changed=[...base];changed[i]--;
    render({},changed);
  }
  assert.equal(api.status().misses,11);
  assert.deepEqual(render()(0,4),dim(0,4));
  for(let i=0;i<20;i++)render({pose:'move'+i});
  const stats=api.status();
  assert.ok(stats.evictions>0&&stats.bytes>0&&stats.bytes<=stats.maxBytes&&stats.entries<=stats.maxEntries);
});

test('Tight pose crops survive integer translation while changed pixels force recalibration',()=>{
  let calibrations=0,version=0;
  const api=renderer(undefined,{
    profile:()=>({key:'suit'+version}),
    calibrate:(base,rgba,...geometry)=>{
      calibrations++;
      assert.deepEqual(geometry,[3,4,1,6,8]);
      assert.equal(rgba.length,48);
      return {...base,calibrated:true};
    },
    sample:p=>{assert.equal(p.calibrated,true);return 128<<24|128<<16|120;}
  });
  function draw(x,alpha=255){
    const data=new Uint8ClampedArray(8*8*4);
    for(let i=x-1;i<=x+1;i++)for(let y=2;y<6;y++)data.set([96,86,80,255],(y*8+i)*4);
    data[(3*8+x)*4+3]=alpha;
    const ctx={canvas:{width:8,height:8},getImageData:()=>({data}),putImageData(image,l,t,...dirty){
      assert.deepEqual(dirty,[x-1,2,3,4]);
    }};
    api.shade(ctx,{...actor,x},scene,{materials:true},[]);
  }
  draw(2);draw(5);
  assert.equal(calibrations,1);
  draw(5,254);
  version++;
  draw(5,254);
  assert.equal(calibrations,3);
  assert.equal(api.status().hits,1);
});

test('Skin diffusion works alone, responds to thickness, respects coverage and never crosses a mask gap',()=>{
  const skin=[168,120,87,82],options={subsurface:true};
  const api=renderer(undefined,{
    profile:()=>({key:'sleeve'}),
    sample:(p,x)=>128<<24|128<<16|(x===0?0:255)<<8
  });
  const cast=(lights=[],env=scene)=>sample(skin,{},options,lights,env,api);
  const sun=cast();
  assert.equal(api.status().skinPixels,56);
  assert.ok(sun(0,4)[0]-skin[0]>sun(2,4)[0]-skin[0]);
  assert.equal(sun(0,4)[3],skin[3]);
  assert.deepEqual(sun(4,4),skin);
  const red=[{x:3,y:4,radius:.8,color:[1,0,0],intensity:1}];
  const dark={...scene,sunlight:[0,0,0]};
  const lit=cast(red,dark);
  assert.ok(lit(2,4)[0]>skin[0]);
  assert.deepEqual(lit(2,4).slice(1),skin.slice(1));
  assert.deepEqual(lit(5,4),skin);
  assert.deepEqual(cast([],dark)(2,4),skin);
  assert.deepEqual(sample(skin,{machine:true},options)(0,4),skin);
  assert.deepEqual(sample(undefined,{},options)(0,4),[86,91,95,255]);
});

test('Progressive diffusion narrows its neighborhood on the same cached pose',()=>{
  const api=renderer(),skin=[168,120,87,255];
  const red=[{x:2,y:2,radius:.8,color:[1,0,0],intensity:1}];
  const dark={...scene,sunlight:[0,0,0]};
  for(const quality of [0,1,2]){
    const lit=sample(skin,{},{quality,subsurface:true},red,dark,api);
    assert.equal(api.status().quality,quality);
    assert.equal(lit(4,2)[0]>skin[0],quality===0);
    assert.equal(lit(2,3)[0]>skin[0],quality<2);
    assert.ok(lit(3,2)[0]>skin[0]);
  }
  assert.equal(api.status().hits,2);
});

test('Profile relief and roughness control normals and highlights at constant metal weight',()=>{
  const render=(relief,roughness,opts)=>{
    const api=renderer(undefined,{
      profile:()=>({key:'steel'}),
      sample:()=>relief<<24|roughness<<16|255
    });
    return sample(undefined,{},opts,[],scene,api);
  };
  const flat=render(0,128,{materials:true}),raised=render(192,128,{materials:true});
  assert.deepEqual(flat(0,4),flat(7,4));
  assert.notDeepEqual(raised(0,4),raised(7,4));
  assert.ok(render(128,0,{reflections:true})(3,3)[0]>render(128,255,{reflections:true})(3,3)[0]);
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

test('Reuse only the exact shaded CPU crop, invalidating changed probes, sun, options and flashes',()=>{
  const api=renderer(),env={...scene,environment:new Uint8ClampedArray(32*14*4).fill(68)};
  const options={materials:true,reflections:true,subsurface:true};
  const paint=(model=api,sun=env,opts=options,lights=[])=>sample(undefined,{armored:true},opts,lights,sun,model)(2,5);
  const a=paint();
  assert.deepEqual(paint(),a);assert.equal(api.status().relit,1);
  env.environment.fill(150);
  const b=paint();
  assert.deepEqual(b,paint(renderer()));
  assert.notDeepEqual(b,a);
  const sun={...env,sx:.9};
  assert.deepEqual(paint(api,sun),paint(renderer(),sun));
  const low={...options,quality:2,reflections:false};
  assert.deepEqual(paint(api,sun,low),paint(renderer(),sun,low));
  const lamps=[{x:3,y:6,radius:14,intensity:1,color:[1,0,0]}];
  assert.deepEqual(paint(api,sun,low,lamps),paint(renderer(),sun,low,lamps));
  assert.equal(api.status().relit,1);
  assert.deepEqual(paint(api,sun,low),paint(renderer(),sun,low));
  assert.equal(api.status().relit,2);
});

test('Direct and reflected lights reach WebGL in original order only where the silhouette responds',()=>{
  let lights,cut;
  const light=(x,y,radius=.75)=>({x,y,radius,intensity:.97,color:[.4,1,.7]});
  const direct=[light(40,8),light(3,1),light(1,7),light(4,5)];
  const reflected=[light(3,1),light(4,5),light(0,7)];
  const root={
    CQC_OPTIQUE_GPU:{shade(...args){lights=args[10];cut=args[12];return true;}},
    CQC_DEGATS_DECOR:{reflectors:()=>reflected},
    CQC_OPTIQUE_SURFACES:{profile:()=>({key:'metal'}),sample:(_,x,y)=>128<<24|128<<16|(y<.5?26:25)}
  };
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE_MATIERES,data=new Uint8ClampedArray(8*8*4);
  // One fabric pixel and one metal pixel at the exact 25/26 threshold.
  data.set([86,91,95,255],(1*8+3)*4);data.set([86,91,95,255],(5*8+4)*4);
  const ctx={canvas:{width:8,height:8},getImageData:()=>({data})};
  const paint=list=>api.shade(ctx,{...actor,state:{},view:{}},scene,
    {gpuMaterials:true,materials:true,sceneryDamage:true,reflections:true},list);
  paint(direct);
  assert.deepEqual([...lights],[direct[1],direct[3],reflected[1]]);
  assert.equal(cut,2);
  assert.equal(api.status().submitted,3);
  assert.equal(api.status().rejected,3);
  assert.equal(direct.length,4);
  // A larger request keeps the existing software fallback, even when some
  // lights do not reach the current actor.
  paint(Array(11).fill(direct[0]));
  assert.equal(cut,11);
});

test('Moving lights reuse only untouched ambient rows and never bleed into later illumination',()=>{
  const actor={machine:true};
  const probe=new Uint8ClampedArray(32*14*4).fill(107);
  const env={...scene,environment:probe};
  const api=renderer();
  function draw(model,lights=[],quality=0){
    const read=sample([85,83,81,192],actor,{materials:true,reflections:true,quality},lights,env,model);
    return Array.from({length:64},(_,i)=>read(i%8,Math.floor(i/8)));
  }
  const lamp={x:2.55,y:3.25,radius:1.75,color:[1,.34,.18],intensity:.95};
  for(const quality of [0,1,2]){
    const plain=draw(api,[],quality);
    for(const y of [2.4,5.3,1.05,3,7.99]){
      const lights=[{...lamp,y}];
      const old=api.status();
      const shaded=draw(api,lights,quality);
      assert.deepEqual(shaded,draw(renderer(),lights,quality));
      assert.ok(api.status().reusedRows>old.reusedRows);
      assert.deepEqual(draw(api,[],quality),plain);
    }
    probe.fill(probe[0]+38);
    const old=api.status();
    assert.deepEqual(draw(api,[lamp],quality),draw(renderer(),[lamp],quality));
    assert.equal(api.status().reusedRows,old.reusedRows);
  }
  const skin=renderer(),opts={materials:true,subsurface:true};
  sample([190,130,78,251],{},opts,[],env,skin);
  sample([190,130,78,251],{},opts,[lamp],env,skin);
  assert.ok(skin.status().skinPixels>0);
  assert.equal(skin.status().reusedRows,0);
});

test('Remote shots reuse ambient light without brightening gaps, clipped edges or cloaked silhouettes',()=>{
  const api=renderer(),options={materials:true,reflections:true},actor={machine:true};
  const base=[143,98,65,123],ambient=sample(base,actor,options,[],scene,api);
  const shots=Array.from({length:6},(_,i)=>({x:25+i*6,y:5,radius:7,color:[1,.5,.75],intensity:1}));
  const distant=sample(base,actor,options,shots,scene,api);
  assert.deepEqual(distant(7,5),ambient(7,5));
  assert.equal(api.status().rejected,6);
  assert.equal(api.status().submitted,0);
  assert.equal(api.status().relit,1);
  shots.at(-1).x=9.95;
  const edge=sample(base,actor,options,shots,scene,api);
  assert.notDeepEqual(edge(7,5),ambient(7,5));
  assert.equal(edge(7,5)[3],base[3]);
  assert.equal(api.status().submitted,1);
});

test('Adaptive software light preserves subpixel outlines and original texture, including an odd crop',()=>{
  const sizes=[];
  const surfaces={
    profile:()=>({key:'coat'}),
    calibrate:(profile,_,w,h)=>{sizes.push([w,h]);return profile;},
    sample:()=>128<<24|128<<16|120
  };
  const gpu={status:()=>({unavailable:true}),shade(){return false;}};
  const root={CQC_OPTIQUE_SURFACES:surfaces,CQC_OPTIQUE_GPU:gpu};
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE_MATIERES;
  const w=163,h=141,input=new Uint8ClampedArray(4*w*h);
  const pixel=(x,y)=>(y*w+x)*4;
  for(let y=5;y<136;y++)for(let x=3;x<160;x++){
    const r=(x%2?70:131),alpha=x===3?1:(x+y)%11===0?0:x===159?55:234;
    input.set([r,99,102,alpha],pixel(x,y));
  }
  const lamp={x:83.5,y:80.5,color:[1,0,0],radius:48,intensity:.24};
  function render(options,lights=[lamp]){
    const data=input.slice(),ctx={
      canvas:{width:w,height:h},
      getImageData:(...rect)=>{assert.deepEqual(rect,[0,0,w,h]);return {data};},
      putImageData:(img,...rect)=>{
        assert.equal(img.data,data);assert.deepEqual(rect,[0,0,3,5,157,131]);
      }
    };
    api.shade(ctx,{x:82,y:141,height:141},scene,{adaptive:true,quality:2,...options},lights);
    return data;
  }
  const a=render({}),b=render({gpuMaterials:true});
  assert.deepEqual(sizes,[[79,66]]);
  assert.deepEqual(a,b);
  for(let k=0;k<a.length;k+=4){
    assert.equal(a[k+3],input[k+3]);
    assert.equal(a[k+1],input[k+1]);
    assert.equal(a[k+2],input[k+2]);
    if(!a[k+3])assert.equal(a[k],input[k]);
  }
  assert.ok(a[pixel(83,79)]>input[pixel(83,79)]);
  assert.equal(a[pixel(84,79)]-a[pixel(83,79)],61);
  assert.equal(a[pixel(159,135)],input[pixel(159,135)]);
  const full=render({adaptive:false});
  assert.deepEqual(sizes,[[79,66],[157,131]]);
  const error=a.reduce((n,x,k)=>n+Math.abs(full[k]-x),0)/(w*h*3);
  assert.ok(error<.08,error);
  gpu.status=()=>({unavailable:false});
  assert.deepEqual(render({gpuMaterials:true}),full);
  assert.deepEqual(render({quality:1}),full);
  const still=render({materials:true},[]);
  assert.deepEqual(still,render({materials:true},[]));
  assert.ok(api.status().relit>0);
});

test('Reduced light clears holes between poses and rounds coverage before reusing a crop',()=>{
  const crops=[];
  const api=renderer(null,{
    profile:()=>({key:'light'}),
    calibrate:(p,data,w,h)=>{assert.deepEqual([w,h],[65,65]);crops.push(data.slice());return p;},
    sample:()=>0
  });
  const w=129,h=129,input=new Uint8ClampedArray(w*h*4);
  const mark=(x,y,r,a)=>input.set([r,137,19,a],(y*w+x)*4);
  function paint(){
    const ctx={canvas:{width:w,height:h},getImageData:()=>({data:input.slice()}),putImageData(){}};
    api.shade(ctx,{x:65,y:h,height:h},scene,{adaptive:true,quality:2,materials:true});
  }
  // With equal coverage, 10.5 and 11.5 round to the nearest even byte.
  for(const y of [0,1])for(const x of [0,1,2,3])mark(x,y,10+(x>>1)+(x&1),77);
  mark(4,0,17,1);
  mark(6,0,9,64);mark(7,0,33,192);
  mark(128,128,29,53);
  paint();
  assert.deepEqual(Array.from(crops[0].slice(0,16)),[
    10,137,19,77,12,137,19,77,17,137,19,1,27,137,19,64
  ]);
  assert.deepEqual(Array.from(crops[0].slice(-4)),[29,137,19,53]);
  mark(4,0,112,0);
  paint();paint();
  assert.equal(crops.length,2);
  assert.deepEqual(Array.from(crops[1].slice(8,12)),[0,0,0,0]);
  assert.equal(api.status().relit,1);
});
