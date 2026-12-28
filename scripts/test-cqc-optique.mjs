import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique.js',import.meta.url),'utf8');

function renderer(parallax=0,gl=null) {
  const calls=[], surfaces=[];
  function makeCanvas(){
    const canvas={dataset:{},addEventListener(){},getContext(type,options){
      if(options)canvas.read=options.willReadFrequently;
      calls.push([type]);
      return type==='2d'?ctx:type==='webgl2'?gl:null;
    }};
    const ctx={canvas,save(){},restore(){},clearRect(){},
      fillRect(){calls.push(['fill',this.globalCompositeOperation]);},
      drawImage(...args){calls.push(['image',...args]);},
      createLinearGradient(){return {addColorStop(){}};},
      createRadialGradient(x,y){calls.push(['source',x,y]);return {addColorStop(){}};},
      setTransform(...args){calls.push(['project',...args]);},
      getImageData(){return {data:new Uint8ClampedArray(32*14*4)};}
    };
    return canvas;
  }
  const screen=makeCanvas().getContext('2d');
  const stage={id:'test'};
  const root={document:{createElement(){const c=makeCanvas();surfaces.push(c);return c;}},
    CQC_STAGE_LAYER_DATA:{stages:[{id:stage.id,layers:[{parallax}]}]}};
  runInNewContext(source,root);
  return {screen,stage,calls,surfaces,api:root.CQC_OPTIQUE};
}

test('Classic and loading screens bypass offscreen canvases and WebGL',()=>{
  const {screen,stage,api,surfaces}=renderer();
  for(const state of ['ready','loading','failed']){
    screen.canvas.dataset.stageArtState=state;
    const o={shadows:state!=='ready',filmic:state!=='ready'};
    api.stage(screen,stage,o);
    const action=api.begin(screen,stage,o);
    assert.equal(action,screen);
    assert.equal(api.actor(action),screen);
    api.place(action,screen,true);
    assert.equal(api.finish(action,stage,o),screen);
  }
  assert.equal(surfaces.length,0);
  assert.equal(api.status().backend,'none');
});

test('Light follows the sky plane and is measured once, even without WebGL',()=>{
  for(const parallax of [0,.08,.18]){
    const {api,screen,stage,calls}=renderer(parallax);
    for(const camera of [-200,200])api.stage(screen,stage,{lighting:true},camera,1);
    const [left,right]=calls.filter(([op])=>op==='source');
    assert.ok(Math.abs((left[1]-right[1])-400*parallax)<1e-5);
    assert.equal(calls.filter(([op])=>op==='webgl2').length,1);
    assert.equal(calls.filter(([op,c])=>op==='image'&&c===screen.canvas).length,1);
    assert.equal(api.status().backend,'canvas2d');
    api.stage(screen,stage,{});
    assert.equal(api.status().backend,'none');
  }
});

test('Caster reuses actor buffers, preserves flash and projects only to the ground',()=>{
  const {api,screen,stage,calls,surfaces}=renderer();
  const options={shadows:true};
  const action=api.begin(screen,stage,options);
  const body=api.actor(action);
  assert.notEqual(body,action);
  assert.notEqual(action,screen);
  api.place(action,body,true);
  assert.equal(api.actor(action),body);
  api.place(action,body,false);
  assert.equal(api.finish(action,stage,options),screen);
  assert.equal(calls.filter(([op])=>op==='project').length,2);
  assert.equal(calls.filter(([op,mode])=>op==='fill'&&mode==='source-atop').length,1);
  const ground=calls.find(([op,,x,y])=>op==='image'&&x===0&&y===568);
  assert.deepEqual(ground.slice(2),[0,568,1280,146]);
  assert.equal(calls.at(-1)[1],action.canvas);
  const n=surfaces.length;
  assert.equal(api.begin(screen,stage,options),action);
  assert.equal(surfaces.length,n);
});

test('After GL fallback the adaptive scenery and caster are CPU-local and pooled independently of full detail',()=>{
  const {api,screen,stage,surfaces}=renderer();
  screen.canvas.width=1280;screen.canvas.height=720;
  const frame=q=>{
    const options={adaptive:true,quality:q,lighting:true,shadows:true};
    const backdrop=api.backdrop(screen,options);
    const c=api.begin(screen,stage,options,0,1,[],{backdrop});
    api.place(c,api.actor(c),false);api.finish(c,stage,options);
    return backdrop;
  };
  assert.equal(frame(0),screen);
  assert.equal(api.status().backend,'canvas2d');
  const half=frame(2),middle=frame(1),total=surfaces.length;
  assert.equal(half.canvas.read,true);
  assert.equal(middle.canvas.read,true);
  assert.equal(frame(0),screen);
  assert.equal(frame(1),middle);
  assert.equal(frame(2),half);
  assert.equal(surfaces.length,total);
  assert.deepEqual(surfaces.filter(c=>c.width===640&&c.height===284).map(c=>c.read),[false,true]);
});

test('Filmic still has a midtone fallback when neither WebGL nor SVG filters exist',()=>{
  const {api,screen,stage,calls}=renderer();
  api.stage(screen,stage,{filmic:true});
  assert.equal(api.status().backend,'canvas2d');
  assert.equal(calls.at(-1)[1],screen.canvas);
  assert.equal(screen.globalCompositeOperation,'screen');
});

test('Adaptive stage resolution waits for sustained delays and recovers gradually',()=>{
  let t=1000;
  const root={performance:{now:()=>t},document:{hidden:false}};
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE;
  const state={frame:0},o=Object.freeze({adaptive:true,materials:true});
  const sample=(n,dt)=>{
    let choice;
    for(let i=0;i<n;i++){
      t+=dt;state.frame++;
      choice=api.adapt(o,state,false);
    }
    return choice;
  };
  assert.equal(sample(1,16),o);
  assert.equal(sample(1,91),o);
  assert.equal(sample(1,16),o);
  assert.equal(sample(9,27),o);
  assert.equal(sample(1,27).quality,1);
  assert.equal(sample(20,32).quality,2);
  assert.equal(sample(179,16.7).quality,2);
  assert.equal(sample(1,16.7).quality,1);
  assert.equal(sample(180,16.7),o);
  assert.deepEqual(o,{adaptive:true,materials:true});
});

test('A higher detail probe that fails holds the stable tier for ten seconds at 60 Hz',()=>{
  let t=1000;
  const root={performance:{now:()=>t},document:{hidden:false}};
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE,state={phase:'fight',frame:0},options=Object.freeze({adaptive:true});
  function draw(n,dt){
    let output;
    for(let i=0;i<n;i++){
      t+=dt;state.frame++;
      output=api.adapt(options,state,false);
    }
    return output;
  }
  assert.equal(draw(1,17),options);
  assert.equal(draw(10,25).quality,1);
  assert.equal(draw(180,16.7),options);
  assert.equal(draw(10,25).quality,1);
  assert.equal(draw(599,16.7).quality,1);
  assert.equal(draw(1,16.7),options);
  assert.equal(draw(30,16.7),options);
  assert.equal(draw(10,25).quality,1);
  assert.equal(draw(180,16.7),options);
});

test('Pause reports actual distinct fight frames, with a bounded history scoped to match and settings',()=>{
  let t=1000,state={frame:0,phase:'intro'},options=Object.freeze({adaptive:false});
  const root={performance:{now:()=>t},document:{hidden:false}};
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE;
  function draw(n,dt=1000/60,paused=false){
    for(let i=0;i<n;i++){
      t+=dt;
      state.frame+=2;
      api.adapt(options,state,paused);
      t+=3;api.adapt(options,state,paused);t-=3;
    }
  }
  draw(36);
  assert.equal(api.cadence(),null);
  state.phase='fight';
  draw(24);
  assert.equal(api.cadence(),null);
  draw(150);
  const readout=api.cadence();
  assert.equal(readout.frames,120);
  assert.ok(Math.abs(readout.ms-2000)<.01&&Math.abs(readout.rate-60)<.01);
  assert.equal(readout.history.length,20);
  assert.ok(readout.history.every(rate=>Math.abs(rate-60)<.01));
  assert.equal(api.cadence({...options}),null);
  draw(5,500,true);
  root.document.hidden=true;draw(5,500);root.document.hidden=false;
  draw(1,1500);
  assert.deepEqual(api.cadence(),readout);
  draw(6,1000/30);
  const mixed=api.cadence();
  assert.ok(Math.abs(mixed.history[19]-30)<.01&&Math.abs(mixed.rate-120/2.1)<.01);
  for(const reset of ['rewind','change','restart','gap']){
    if(reset==='rewind')state.frame=0;
    if(reset==='change')options=Object.freeze({adaptive:true});
    if(reset==='restart')state={...state};
    draw(1,reset==='gap'?999:17);
    assert.equal(api.cadence(),null);
    draw(11,60);
    assert.equal(api.cadence(),null);
    draw(2,60);
    assert.equal(api.cadence().frames,13);
    assert.ok(Math.abs(api.cadence().history[2]-1000/60)<.01);
  }
});

test('Pausing, replay seek, tab suspension and custom quality reset adaptation',()=>{
  let t=1;
  const root={performance:{now:()=>t},document:{hidden:false}};
  runInNewContext(source,root);
  let o={adaptive:true},state={frame:1};
  const frame=(paused=false)=>{t+=33;state.frame++;return root.CQC_OPTIQUE.adapt(o,state,paused);};
  for(const reset of ['pause','seek','hidden','delay','match','disable']){
    for(let i=0;i<14;i++)frame();
    assert.equal(root.CQC_OPTIQUE.status().quality,1);
    if(reset==='seek')state.frame=0;
    if(reset==='hidden')root.document.hidden=true;
    if(reset==='delay')t+=900;
    if(reset==='match')state={...state};
    if(reset==='disable')o={adaptive:false};
    assert.equal(frame(reset==='pause'),o);
    assert.equal(root.CQC_OPTIQUE.status().quality,0);
    root.document.hidden=false;
  }
  for(let i=0;i<30;i++)assert.equal(frame(),o);
});

test('Intermittent misses lower detail without mistaking extra draws or one upload for sustained pressure',()=>{
  let t=100;
  const root={performance:{now:()=>t},document:{hidden:false}};
  runInNewContext(source,root);
  const api=root.CQC_OPTIQUE,state={frame:0},options=Object.freeze({adaptive:true});
  api.adapt(options,state,false);
  function period(count,dt){
    let out;
    for(let i=0;i<count;i++){
      const delta=dt(i);
      if(delta>20){t+=12;api.adapt(options,state,false);t-=12;}
      t+=delta;state.frame++;
      out=api.adapt(options,state,false);
    }
    return out;
  }
  assert.equal(period(30,i=>i===2?230:16.7),options);
  assert.equal(period(30,i=>i%2?25:8.33),options);
  assert.equal(period(30,i=>i%5?16.67:33.33).quality,1);
  assert.equal(period(30,()=>19).quality,2);
  assert.equal(period(180,()=>16.7).quality,1);
  assert.equal(period(180,()=>16.7),options);
});

test('Both reduced lighting targets reuse their storage and leave the display and actor buffers full size',()=>{
  const {screen,stage,api,surfaces,calls}=renderer();
  Object.assign(screen.canvas,{width:1280,height:720});
  const o={adaptive:true,quality:2,lighting:true,shadows:true};
  assert.equal(api.backdrop(screen,{...o,adaptive:false}),screen);
  assert.equal(api.backdrop(screen,{...o,lighting:false}),screen);
  assert.equal(api.backdrop(screen,{...o,quality:0}),screen);
  assert.equal(surfaces.length,0);
  const small=api.backdrop(screen,o),middle=api.backdrop(screen,{...o,quality:1});
  assert.deepEqual([small.canvas.width,small.canvas.height,middle.canvas.width,middle.canvas.height],[640,360,960,540]);
  small.canvas.dataset.stageArtState='loading';
  assert.equal(api.begin(screen,stage,o,0,1,[],{backdrop:small}),screen);
  assert.equal(screen.canvas.dataset.stageArtState,'loading');
  assert.equal(api.backdrop(screen,o),small);
  assert.equal(small.canvas.dataset.stageArtState,undefined);
  small.canvas.dataset.stageArtState='ready';
  const action=api.begin(screen,stage,o,0,1,[],{backdrop:small});
  const body=api.actor(action);
  assert.notEqual(body,action);
  for(const c of [body,action,screen])assert.deepEqual([c.canvas.width,c.canvas.height],[1280,720]);
  assert.equal(screen.canvas.dataset.stageArtState,'ready');
  assert.equal(api.finish(action,stage,o),screen);
  assert.ok(calls.some(([type,img,x,y,w,h])=>type==='image'&&img===small.canvas&&w===1280&&h===720));
  assert.equal(calls.at(-1)[1],action.canvas);
});

test('Adaptive Canvas measures a single atlas projection on either side, with a transparent border',()=>{
  const {screen,api,stage,calls}=renderer();
  api.stage(screen,stage,{lighting:true});
  assert.equal(api.status().backend,'canvas2d');
  for(const [a,d,e,f,expected] of [
    [1,1,84.5,460.25,[51,307,107,157]],
    [-1,1,84.5,460.25,[11,307,107,157]],
    [2,2,1220,740,[1157,437,123,283]],
    [-.5,.5,20,60,[0,0,38,63]]
  ]){
    const c=api.begin(screen,stage,{adaptive:true,quality:2,lighting:true,shadows:true});
    const body=api.actor(c),key={};
    body.getTransform=()=>({a,b:0,c:0,d,e,f});
    api.measure(body,key,-30,-150,100,150);
    calls.length=0;
    api.place(c,body,false,{nativePose:{nativeSpriteMotion:key}});
    const copies=calls.filter(op=>op[0]==='image'&&op[1]===body.canvas);
    assert.equal(copies.length,2);
    for(const copy of copies)assert.deepEqual(copy.slice(2),[...expected,...expected]);
  }
});

test('Rotated, overlapping, transformed and misidentified sprites preserve the full layer',()=>{
  const {screen,api,stage,calls}=renderer();
  api.stage(screen,stage,{lighting:true});
  for(const mode of ['machine','stale','rotation','multiple','shadow','filter','native','absent','bad','offscreen']){
    const c=api.begin(screen,stage,{adaptive:true,quality:mode==='native'?0:1,lighting:true,shadows:true});
    const body=api.actor(c),key={};
    body.getTransform=()=>({a:1,b:mode==='rotation'?.2:0,c:0,d:1,e:mode==='offscreen'?-170:20,f:mode==='bad'?NaN:45});
    body.filter=mode==='filter'?'blur(9px)':'none';
    body.shadowOffsetX=mode==='shadow'?22:0;
    if(mode!=='absent')api.measure(body,key,0,0,24,90);
    if(mode==='multiple')api.measure(body,key,100,0,13,35);
    calls.length=0;
    api.place(c,body,true,{machine:mode==='machine',nativePose:{nativeSpriteMotion:mode==='stale'?{}:key}});
    const copies=calls.filter(op=>op[0]==='image'&&op[1]===body.canvas);
    assert.equal(copies.length,2);
    for(const copy of copies)assert.deepEqual(copy.slice(2),[0,0],mode);
  }
});

function stillCamera(gl){
  const rig=renderer(0,gl),{screen,api}=rig;
  const transform={a:1,b:0,c:0,d:1,e:0,f:0};
  Object.assign(screen,{getTransform:()=>transform,imageSmoothingEnabled:true,
    imageSmoothingQuality:'low',globalAlpha:1,globalCompositeOperation:'source-over'});
  const resize=ratio=>{
    screen.canvas.width=1280*ratio;screen.canvas.height=720*ratio;
    transform.a=transform.d=ratio;
  };
  resize(1);
  const planes=[{}],paints=[];
  const pass=(source=planes,x=0,z=1)=>api.stillBackground(screen,source,x,z,ctx=>paints.push(ctx));
  return {...rig,transform,resize,planes,pass,paints};
}

test('A still camera amortizes only the background, and keeps one plate for all three tiers',()=>{
  const {pass,paints,api,resize,surfaces,screen,planes}=stillCamera();
  const doors=[{}];
  for(const ratio of [1,.75,.5,1]){
    resize(ratio);
    for(const [source,x,z] of [[planes,0,1],[planes,56,1],[planes,56,.96],[doors,56,.96]]){
      const builds=paints.length,prev=api.status().background;
      assert.equal(pass(source,x,z),false);assert.equal(pass(source,x,z),false);
      assert.equal(paints.length,builds);
      assert.equal(pass(source,x,z),true);assert.equal(pass(source,x,z),true);
      assert.equal(paints.length,builds+1);
      const stats=api.status().background;
      assert.equal(stats.builds,prev.builds+1);assert.equal(stats.copies,prev.copies+2);
      assert.equal(stats.bytes,1280*720*4*ratio*ratio);assert.equal(surfaces.length,1);
    }
  }
  for(const change of [{imageSmoothingEnabled:false},{imageSmoothingQuality:'high'}]){
    Object.assign(screen,change);
    assert.equal(pass(doors,56,.96),false);assert.equal(pass(doors,56,.96),false);
    assert.equal(pass(doors,56,.96),true);
  }
  assert.equal(new Set(paints).size,1);
});

function litCamera(available=true){
  let bound,targets=0;
  const calls=[];
  const gl=new Proxy({
    FRAMEBUFFER_COMPLETE:1,getProgramParameter:()=>true,isContextLost:()=>false,
    createFramebuffer:()=>++targets,createTexture:()=>({}),
    bindFramebuffer:(_,next)=>{bound=next;},
    checkFramebufferStatus:()=>bound===1||available?1:0
  },{get:(state,key)=>state[key]??((...args)=>{calls.push([key,...args]);})});
  const {screen,api,resize,planes,stage}=stillCamera(gl);
  screen.canvas.dataset.stageArtState='ready';
  const count=fn=>calls.filter(([k])=>fn===k).length;
  function draw(q,options={},camera=0,place=stage){
    resize(1-q*.25);
    api.stillBackground(screen,planes,camera,1,()=>{},planes.length,place);
    api.stage(screen,place,{quality:q,lighting:true,...options},camera);
    assert.equal(api.status().backend,'webgl2');
    return api.status().background;
  }
  return {draw,count};
}

test('A complete fixed sky is reused only at the two higher resolutions and with the same lighting',()=>{
  const {draw,count}=litCamera();
  for(let i=0;i<6;i++)assert.equal(draw(2).skyBytes,0);
  assert.equal(count('blitFramebuffer'),0);
  for(let i=0;i<3;i++)assert.equal(draw(1).skyReuses,0);
  const renders=count('drawArrays');
  assert.equal(draw(1).skyReuses,1);
  assert.equal(count('drawArrays'),renders);
  assert.equal(draw(1,{filmic:true}).skyReuses,1);
  assert.equal(draw(1,{filmic:true}).skyReuses,2);
  assert.equal(draw(1,{filmic:true},0,{id:'arctic'}).skyReuses,2);
  assert.equal(draw(1,{},15).skyReuses,2);
  for(let i=0;i<3;i++)assert.equal(draw(0).skyReuses,2);
  const full=draw(0);
  assert.equal(full.skyReuses,3);
  assert.equal(full.skyBytes,1280*720*4);
  assert.equal(count('blitFramebuffer'),7);
});

test('A rejected spare surface leaves the main GPU pass usable and releases its two handles',()=>{
  const {draw,count}=litCamera(false);
  for(let i=0;i<7;i++){
    const stats=draw(0);
    assert.equal(stats.skyReuses,0);
    assert.equal(stats.skyBytes,0);
  }
  assert.equal(count('deleteTexture'),1);
  assert.equal(count('deleteFramebuffer'),1);
  assert.equal(count('drawArrays'),7);
  assert.equal(count('blitFramebuffer'),0);
});

test('Moving cameras, compositing effects, foreign transforms and unavailable targets never copy old pixels',()=>{
  const {pass,planes,api,screen,transform,surfaces,resize}=stillCamera();
  for(let i=0;i<80;i++)assert.equal(pass(planes,i*.1),false);
  assert.equal(pass(planes,NaN),false);
  assert.equal(pass(planes,0,Infinity),false);
  assert.equal(pass('invalid'),false);
  for(const ratio of [.2,1.5]){
    resize(ratio);
    for(let i=0;i<4;i++)assert.equal(pass(),false);
  }
  resize(1);
  for(const [obj,change] of [[transform,{e:.05}],[transform,{b:1}],[transform,{d:.75}],
    [screen,{globalAlpha:.8}],[screen,{globalCompositeOperation:'lighter'}],[screen,{shadowBlur:1}],
    [screen,{filter:'blur(1px)'}],[screen,{isContextLost:()=>true}]]){
    const original={...obj};Object.assign(obj,change);
    for(let i=0;i<4;i++)assert.equal(pass(),false);
    for(const k in change)obj[k]=original[k];
  }
  assert.equal(surfaces.length,0);
  assert.equal(pass(),false);assert.equal(pass(),false);assert.equal(pass(),true);
  const plate=surfaces[0].getContext('2d');
  plate.isContextLost=()=>true;
  assert.equal(pass(),false);
  plate.isContextLost=()=>false;
  assert.equal(pass(),true);
  const draw=screen.drawImage;
  screen.drawImage=()=>{throw new Error('Surface unavailable');};
  assert.equal(pass(),false);
  screen.drawImage=draw;
  assert.equal(pass(),true);
  assert.equal(api.status().background.builds,3);
  assert.equal(api.status().background.copies,3);
});

test('Switching stage motion cannot reuse a longer stack of planes behind a moving panel',()=>{
  const {api,screen}=stillCamera(),stages=[{},{},{},{}],calls=[];
  function draw(count){
    return api.stillBackground(screen,stages,0,1,()=>calls.push(count),count);
  }
  for(const length of [4,1,2,4]){
    assert.equal(draw(length),false);assert.equal(draw(length),false);
    assert.equal(draw(length),true);assert.equal(draw(length),true);
  }
  assert.deepEqual(calls,[4,1,2,4]);
});
