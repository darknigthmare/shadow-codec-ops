import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext,Script} from 'node:vm';
import {PNG} from 'pngjs';

const read=file=>readFileSync(new URL('../public/cqc/'+file,import.meta.url));
const run=(ctx,file)=>new Script(read('src/'+file).toString(),{filename:file}).runInContext(ctx);
const file='cqc-rising-stage-completion-20261214.js';
const modules=['arsenal-files-v044.html','chronicles-v056.html','core-v032.html',
  'support-network-v053.html','unified-versus-v055.html'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

function environment(){
  const requests=[];
  class Image {
    set src(url){
      if(!url)return;
      this.file=new URL(url).pathname.slice(1);
      requests.push(this.file);
      const png=read(this.file);
      this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);
      queueMicrotask(()=>this.onload());
    }
  }
  const ctx=createContext({Image,URL,document:{currentScript:{src:'https://stage.test/src/cqc-stage-layers.js'}}});
  ctx.window=ctx;
  // Versus creates a renderer before all extension catalogues are loaded.
  // Loading this extension must refresh that renderer before creating aliases.
  run(ctx,'cqc-stage-layers.js');
  run(ctx,file);
  run(ctx,'cqc-pass12-stage-bridge.js');
  run(ctx,'cqc-pass26-stage-registry.js');
  return {ctx,requests,stages:ctx.CQC_RISING_STAGE_COMPLETION.stages};
}

test('Three reviewed Rising scenes retain the exact atlas and original capture bytes',()=>{
  const {ctx,stages}=environment();
  assert.equal(stages.length,3);
  assert.deepEqual([...stages].map(s=>s.id).sort(),
    ['mgr_pakistan_airfield_apron','mgr_wm_japanese_garden','mgr_wm_reception']);
  const hashes=new Set();
  for(const stage of stages){
    assert.deepEqual([...ctx.CQC_STAGE_LAYER_ENGINE.validateStage(stage)],[]);
    assert.equal(stage.review.absolute1to1Certified,false);
    assert.equal(stage.layers.length,4);
    assert.equal(new Set(stage.layers.map(l=>l.file)).size,1);
    const png=read(stage.layers[0].file),native=PNG.sync.read(png),sha=hash(png);
    hashes.add(sha);
    for(const layer of stage.layers){
      assert.equal(layer.sha256,sha);
      assert.equal(layer.bytes,png.length);
      assert.deepEqual([layer.width,layer.height],[native.width,native.height]);
      assert.equal(layer.pixelsEdited,false);
    }
    for(const source of stage.references){
      assert.equal(hash(read(source.file)),source.sha256);
      assert.equal(source.sourceType,'original_game_capture');
      assert.equal(source.viewed,true);
    }
    const floor=stage.layers.find(l=>l.role==='ground'),r=floor.sourceRect;
    const contact=floor.nativeContactSourceY;
    assert.ok(Number.isInteger(contact)&&contact>=0&&contact<r.height);
    assert.ok(Math.abs(floor.rect.y+contact*floor.rect.height/r.height-568)<1e-8);
    assert.ok(floor.rect.x<=-220&&floor.rect.x+floor.rect.width>=1500);
    for(let y=r.y+contact;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++){
      assert.ok(native.data[(y*native.width+x)*4+3]>=128,stage.id+' floor must support the complete combat lane');
    }
  }
  assert.equal(hashes.size,3);
});

test('Both game selectors and the scene gallery resolve each new scene to four real native layers',async()=>{
  const {ctx,requests,stages}=environment();
  const bridge=ctx.CQC_PASS12_STAGE_BRIDGE,renderer=ctx.CQC_STAGE_LAYERS,registry=ctx.CQC_STAGE_REGISTRY;
  const core=[],versus=[],gallery=[];
  assert.equal(bridge.appendCoreStages(core),3);
  assert.equal(bridge.appendVersusStages(versus),3);
  assert.equal(registry.appendStages(gallery),3);
  assert.equal(bridge.appendCoreStages(core),0);
  assert.equal(bridge.appendVersusStages(versus),0);
  assert.equal(registry.appendStages(gallery),0);
  assert.equal(registry.listForTitle('mgr').length,3);
  assert.equal(registry.listForTitle('mgs2').length,0);
  for(const stage of stages){
    assert.equal(bridge.resolve(stage.id,'core'),stage.id);
    assert.equal(bridge.resolve(stage.id,'episode'),stage.id);
    assert.equal(registry.resolve(stage.id,{titleID:'mgr'}).id,stage.id);
    assert.equal(registry.resolve(stage.id,{titleID:'mgs2'}),null);
    assert.equal(await bridge.preload(stage.id,'core'),true);
    assert.equal(renderer.status(stage.id).state,'ready');
    const draws=[];
    const canvas={save(){},restore(){},translate(){},scale(){},fillRect(){},
      beginPath(){},rect(){},clip(){},drawImage(image,...args){draws.push([image.file,...args.slice(0,4)]);}};
    const options={camera:220,time:0,zoom:1,preview:true};
    assert.equal(renderer.drawBackground(canvas,stage.id,options),true);
    assert.equal(renderer.drawForeground(canvas,stage.id,options),true);
    for(const layer of stage.layers){
      const r=layer.sourceRect;
      assert.ok(draws.some(draw=>JSON.stringify(draw)===JSON.stringify([layer.file,r.x,r.y,r.width,r.height])));
    }
    assert.equal(renderer.drawForeground(canvas,stage.id,options),false);
  }
  assert.equal(requests.length,3,'each four-plane atlas is decoded once');
});

test('Every existing stage catalogue consumer loads the new definitions before access and registry initialization',()=>{
  for(const name of modules){
    const html=read('modules/'+name).toString();
    const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)].map(m=>m[1]);
    const additions=scripts.filter(src=>src==='../src/'+file);
    assert.equal(additions.length,1,name);
    const position=scripts.indexOf('../src/'+file);
    assert.ok(position>scripts.indexOf('../src/cqc-pass27-stage-completion.js'),name);
    for(const consumer of ['cqc-pass18-stage-access.js','cqc-pass12-stage-bridge.js','cqc-pass26-stage-registry.js']){
      const index=scripts.indexOf('../src/'+consumer);
      if(index!==-1)assert.ok(position<index,name+' '+consumer);
    }
  }
});
