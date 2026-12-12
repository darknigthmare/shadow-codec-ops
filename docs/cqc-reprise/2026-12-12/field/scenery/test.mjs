import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const cqc = new URL('../../../../../public/cqc/',import.meta.url);
const {stages} = JSON.parse(readFileSync(new URL('data/veilbreak-content.json',cqc)));
function setup(motion=true) {
  const reduced={matches:false},compact={matches:false};
  const globals=vm.createContext({matchMedia:s=>s.includes('reduced-motion')?reduced:compact});
  for(const name of ['battle-fx',motion&&'scenery-motion','stage-layers'].filter(Boolean)){
    const source=readFileSync(new URL('originals/veilbreak/'+name+'.js',cqc),'utf8');
    vm.runInContext(source,globals,{filename:name+'.js'});
  }
  return {globals,reduced,compact,layers:globals.VeilbreakLayers,scenery:globals.VeilbreakScenery};
}
const loadImage=async asset=>({image:{asset,naturalWidth:1280,naturalHeight:720}});
function recorder(){
  const events=[];
  const gradient=()=>({addColorStop(){}});
  let depth=0;
  const methods={
    save(){depth++},restore(){depth--;assert.ok(depth>=0)},
    createLinearGradient:gradient,createRadialGradient:gradient,
    drawImage(image,x,y){assert.equal(depth,0);events.push(['image',image.asset,x,y])}
  };
  const ctx=new Proxy(methods,{get(target,key) {
    return target[key] || ((...args)=>{
      assert.ok(args.every(Number.isFinite));
      events.push([key,...args]);
    });
  }});
  return {ctx,end(){assert.equal(depth,0);return events.splice(0)}};
}
test('every native five-layer scene draws its moving details immediately after the parent PNG', async ()=>{
  const {layers,scenery}=setup();
  assert.equal(stages.length,20);
  assert.deepEqual([...scenery.stageIds],stages.map(s=>s.id));
  const {ctx,end}=recorder();
  for(const stage of stages){
    const planes=await layers.load(stage,loadImage);
    function draw(frame){
      layers.draw(ctx,planes,frame,false);
      return end();
    }
    const first=draw(173);
    assert.deepEqual(first,draw(173));
    const images=first.filter(e=>e[0]==='image');
    assert.deepEqual(images.map(e=>e[1]),Array.from(planes.slice(0,-1),p=>p.asset));
    let painted=0;
    for(const [i,image] of images.entries()){
      const detail=first.slice(first.indexOf(image)+1,i===3?undefined:first.indexOf(images[i+1]));
      if(!detail.length)continue;
      painted++;
      const plane=planes[i];
      assert.ok(['far','back','mid'].includes(plane.role));
      assert.equal(plane.stageId,stage.id);
      const dx=layers.offset(plane,173,false),dy=layers.offsetY(plane,173,false);
      assert.equal(image[2],plane.render.x+dx);
      assert.equal(image[3],plane.render.y+dy);
      assert.deepEqual(detail[0],['translate',dx,dy]);
      assert.deepEqual(detail[1],['scale',2,2]);
    }
    assert.ok(painted>0,stage.id);
    layers.draw(ctx,planes,173,true);
    const front=end();
    assert.equal(front.length,1);
    assert.equal(front[0][1],planes[4].asset);
  }
});
test('only the suspended counterweight moves vertically, without exposing its cable ends',async()=>{
  const {layers}=setup();
  for(const stage of stages){
    const planes=await layers.load(stage,loadImage);
    for(const plane of planes)for(let frame=0;frame<=1560;frame+=3){
      const dy=layers.offsetY(plane,frame,false);
      assert.equal(layers.offsetY(plane,frame,true),0);
      if(plane.role==='back'&&stage.id==='vb_stage_service_lift') {
        assert.ok(dy<=0&&dy>=-140);
        if(frame===390)assert.equal(dy,-140);
      } else assert.equal(dy,0);
      if(plane.role==='floor')assert.equal(layers.offset(plane,frame,false),0);
    }
  }
});
test('reduced motion is live and returns the five original planes with their initial placement',async()=>{
  const {layers,reduced,compact}=setup();
  const {ctx,end}=recorder();
  let total=0,touch=0;
  for(const stage of stages){
    const planes=await layers.load(stage,loadImage);
    function count(small) {
      compact.matches=small;
      layers.draw(ctx,planes,101,false);
      return end().filter(e=>['stroke','fill','fillRect'].includes(e[0])).length;
    }
    reduced.matches=false;
    const normal=count(false),light=count(true);
    assert.ok(normal>=light&&light>0&&normal<100,stage.id);
    total+=normal;touch+=light;
    reduced.matches=true;
    for(const frame of [1,390,719]){
      layers.draw(ctx,planes,frame,false);
      layers.draw(ctx,planes,frame,true);
      assert.deepEqual(end(),Array.from(planes,p=>['image',p.asset,p.render.x,p.render.y]));
    }
  }
  assert.ok(touch<total);
});
test('missing module or failed asset preserves the prior fallback behaviour',async()=>{
  const {layers}=setup(false);
  const {ctx,end}=recorder();
  for(const stage of stages){
    const planes=await layers.load(stage,loadImage);
    layers.draw(ctx,planes,121,false);
    assert.equal(end().length,4);
    assert.equal(await layers.load(stage,async ()=>{throw Error('offline')}),null);
  }
});
