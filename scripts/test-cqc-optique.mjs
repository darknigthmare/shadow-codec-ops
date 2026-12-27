import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/cqc/src/cqc-optique.js',import.meta.url),'utf8');

function renderer(parallax=0) {
  const calls=[], surfaces=[];
  function makeCanvas(){
    const canvas={dataset:{},addEventListener(){},getContext(type){
      calls.push([type]);
      return type==='2d'?ctx:null;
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

test('Filmic still has a midtone fallback when neither WebGL nor SVG filters exist',()=>{
  const {api,screen,stage,calls}=renderer();
  api.stage(screen,stage,{filmic:true});
  assert.equal(api.status().backend,'canvas2d');
  assert.equal(calls.at(-1)[1],screen.canvas);
  assert.equal(screen.globalCompositeOperation,'screen');
});
