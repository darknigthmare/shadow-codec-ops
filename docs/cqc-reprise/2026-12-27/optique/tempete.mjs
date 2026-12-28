import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

// --all [--gpu] records a browser sweep in CQC_CAPTURE. Append --matrix
// to check all 256 masks per scene, or pass --matrix path/to/report.json
// to repeat the numerical checks separately without launching Chromium.
async function matrix(rows){
  const flags=['weather','volumes','sceneryDamage','reflections','atmosphere','spray','reducedMotion','noFlash'];
  const scripts=await Promise.all(['cqc-optique-meteo','cqc-degats-decor'].map(
    name=>readFile(new URL('../../../../public/cqc/src/'+name+'.js',import.meta.url),'utf8')));
  const summary=[];
  assert.ok(rows.length>0&&new Set(rows.map(r=>r.id)).size===rows.length);
  for(const artwork of [false,true]){
    let checks=0,numbers=0,depth=0,crops=0;
    function finite(...args){
      for(const value of args)if(typeof value==='number'){
        if(!Number.isFinite(value))throw Error('Non-finite argument');
        numbers++;
      }
    }
    const c={
      save(){depth++;},restore(){if(!depth--)throw Error('Unbalanced restore');},
      set globalAlpha(n){if(!(n>=0&&n<=1))throw Error('Invalid alpha '+n);}
    };
    for(const key of ['createLinearGradient','createRadialGradient'])c[key]=(...args)=>{
      finite(...args);return {addColorStop:finite};
    };
    for(const key of ['fill','stroke','clip','beginPath','closePath','fillRect','rect','arc','ellipse','moveTo',
      'lineTo','fillText','drawImage','translate','rotate','scale','bezierCurveTo'])c[key]=finite;
    // Both families use the real drawing code. Only the image and canvas
    // sinks are mocks here. The browser sweep verifies decoded pixels.
    const host={
      URL,setTimeout,clearTimeout,CQC_OPTIQUE_OPTIONS:{get:()=>({sceneryDamage:artwork})},
      Image:class{naturalWidth=1254;naturalHeight=1254;set src(value){this.onload();}},
      document:{
        currentScript:{src:'https://example.test/cqc/src/cqc-degats-decor.js'},
        createElement:()=>({getContext:()=>({drawImage(){crops++;},putImageData(){},
          createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})})
      }
    };
    for(const source of scripts)runInNewContext(source,host);
    const {CQC_OPTIQUE_METEO:weather,CQC_DEGATS_DECOR:decor}=host;
    await decor.preload();assert.equal(crops,artwork?8:0);
    for(const row of rows)for(const mode of ['intact','contact','wreckage']){
      const {id,family,zoom,bounds}=row;
      const stage={id,family,weather:{type:row.weather}};
      const scene={weather:row.weather,wet:row.wet,tint:[.5,.4,.7]},s={frame:1,stage,fx:[]};
      if(bounds)s.spatialArena={left:bounds[0],right:bounds[1]};
      decor.record(s);
      const props=decor.status(s).props;
      assert.equal(props.length,row.props,id);assert.equal(props.at(-1).type,row.object,id);
      if(mode==='contact')s.fx=props.map(p=>({x:p.x,y:p.y-p.h*.62,kind:'hit',t:26,tag:'ballistic'}));
      if(mode==='wreckage')s.fx=[...props,{x:630,y:250,h:0}].map(p=>({x:p.x,y:p.y-p.h*.62,kind:'blast',t:26,tag:'rocket'}));
      decor.record(s);s.fx=[];
      for(let mask=0;mask<2**flags.length;mask++){
        const options={quality:mask%3};
        flags.forEach((f,i)=>options[f]=!!(mask&(1<<i)));
        const view={zoom,toX:x=>x*zoom,toY:y=>568+(y-568)*zoom,noFlash:options.noFlash,reducedMotion:options.reducedMotion};
        s.frame=2+Math.floor(mask*.7);decor.record(s);
        const previous=JSON.stringify(s);
        weather.atmosphere(c,scene,{state:s,view},options,stage,mask-128,zoom);
        decor.draw(c,s,view,options,stage,[],null,scene);
        if(depth||JSON.stringify(s)!==previous)throw Error('State changed '+[id,mode,mask]);
        checks++;
      }
    }
    summary.push({artwork,scenes:rows.length,checks,numbers});
  }
  if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'tempete-matrix.json'),JSON.stringify(summary,null,2));
  console.log('Numerical checks',summary);
}

// Obtain the real painting, match measurements and lens, without exporting
// a game state handle from the Veilbreak combat client.
async function observe(){
  const meteo=CQC_OPTIQUE_METEO,decor=CQC_DEGATS_DECOR;
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=360;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(.5,.5);
  const tiles=new WeakMap(),painted=new Set();
  const original=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
    if(/\/assets\/maree\/(fret|atelier)\.png$/.test(src.currentSrc))tiles.set(this.canvas,src.currentSrc.split('/').pop()+'#'+args[0]);
    return original.call(this,src,...args);
  };
  c.drawImage=function(src,...args){
    if(tiles.has(src))painted.add(tiles.get(src));
    return original.call(this,src,...args);
  };
  const blank=c.createImageData(640,360),empty=new Uint32Array(blank.data.buffer);
  let frame,seen;
  window.CQC_OPTIQUE_METEO={...meteo,atmosphere(ctx,scene,context,options,stage,pan,scale){
    frame={scene,context,options,stage,pan,scale};
    meteo.atmosphere(ctx,scene,context,options,stage,pan,scale);
  }};
  window.CQC_DEGATS_DECOR={...decor,draw(ctx,s,view,options,...args){
    seen=s;decor.draw(ctx,s,view,options,...args);
  }};
  const difference=(a,b)=>a.reduce((n,x,i)=>n+(x!==b[i]),0);
  const render=fn=>{
    // On SwiftShader a clear followed by no draw can return the previous
    // precipitation buffer. Start every isolated pass with known pixels.
    c.putImageData(blank,0,0);fn();
    return new Uint32Array(c.getImageData(0,0,640,360).data.buffer);
  };
  window.checkScenery=()=>{
    const {scene,context,options,stage,pan,scale}=frame;
    const {state,view}=context;
    if(state!==seen||!options.sceneryDamage||!options.weather)throw Error('Missing stage pass');
    const before=()=>JSON.stringify([state.a.x,state.b.x,state.a.life,state.b.life,state.frame,state.timer,
      state.projectiles,state.fx,decor.status(state)]);
    const snapshot=before();
    // Exercise only the observer. Preserve all resolutions of the combat engine.
    const s={...state,stage,frame:30,fx:[],projectiles:[],spatialArena:window.VeilbreakSpace?.view(state)||state.spatialArena};
    const draw=(camera=view,settings=options)=>render(()=>decor.draw(c,s,camera,settings,stage,[],null,scene));
    const air=(camera=pan,still=false)=>render(()=>meteo.atmosphere(c,scene,
      {state:s,view:{...view,reducedMotion:still}},options,stage,camera,scale));
    decor.record(s);
    const props=decor.status(s).props,target=props.at(-1);
    const result={id:stage.id,name:stage.name,backend:CQC_OPTIQUE.status().backend,zoom:view.zoom,weather:scene.weather,wet:scene.wet,
      family:(stage.legacyVisualDefinition||stage).family||'',bounds:s.spatialArena?[s.spatialArena.left,s.spatialArena.right]:null,
      object:target.type,props:props.length,actual:JSON.stringify(props)===JSON.stringify(decor.status(state).props)};
    const calm=air();
    result.parallax=difference(air(-135),air(135));
    result.still=difference(air(135,true),empty);
    s.frame=204;result.drift=difference(calm,air());s.frame=30;
    result.rewind=difference(calm,air());
    painted.clear();
    const intact=draw();
    const expected=new Set(props.filter(p=>p.type!=='vane'&&!(p.type==='crate'&&p.material==='grid'))
      .map(p=>p.type==='crate'?p.material:p.type));
    if(painted.size!==expected.size)throw Error('Missing artwork in '+stage.id+': '+[...painted]);
    result.tiles=[...painted];
    const shot=()=>({x:target.x+30,y:target.y-target.h*.61,vx:70,vy:0,def:{tag:'ballistic'},age:1,life:80});
    s.projectiles=[shot()];decor.record(s);decor.record(s);s.frame+=4;
    s.projectiles=[];decor.record(s);
    result.first=decor.status(s).props.at(-1).hp;
    result.contact=difference(intact,draw());
    s.projectiles=[shot()];decor.record(s);s.frame+=54;
    s.projectiles=[];decor.record(s);
    result.second=decor.status(s).broken;
    result.fragments=difference(intact,draw());
    s.frame+=200;s.round++;decor.record(s);
    result.survivors=decor.status(s).broken;
    const lamp=props.find(p=>p.type==='lamp');
    if(lamp){
      s.fx=[{kind:'blast',tag:'explosive',x:lamp.x,y:lamp.y-155,t:10}];
      s.frame++;decor.record(s);draw();s.fx=[];
      if(painted.size!==expected.size+1||decor.lamps(s,view).length)throw Error('Lamp still active in '+stage.id);
      result.tiles=[...painted];
    }
    const launch=()=>{
      s.frame=0;decor.record(s);
      s.fx=[{kind:'blast',tag:'explosive',x:(640-view.toX(0))/view.zoom,y:228,t:26,max:26}];
      s.frame=10;decor.record(s);s.fx=[];
    };
    launch();s.frame=22;decor.record(s);
    const volume={...options,sceneryDamage:false,volumes:true,spray:true};
    const fire=draw(view,volume),quiet=draw({...view,noFlash:true},volume);
    result.heat=difference(fire,quiet);
    result.reduced=difference(draw({...view,reducedMotion:true},volume),empty);
    result.disabled=difference(draw(view,{...volume,volumes:false}),empty);
    s.frame=98;decor.record(s);
    const smoke=draw(view,volume);
    result.smoke=difference(smoke,empty);
    launch();s.frame=98;decor.record(s);
    result.replay=difference(smoke,draw(view,volume));
    s.frame=190;decor.record(s);
    result.cleared=difference(empty,draw(view,volume));
    // Two actual low attacks in a fresh duel, with observation on each
    // tick. Neither the opposing actor nor a second object is in reach.
    const engine=CQCCombat048Pass8,boss=!!window.VeilbreakSpace;
    const duel=engine.create(state.a.f,boss?state.b.f:state.a.f,
      {training:true,veilbreakBounds:state.options.veilbreakBounds});
    duel.stage=stage;decor.record(duel);
    const hardware=decor.status(duel).props.at(-1);
    if(boss){
      result.boss=duel.b.f.id;
      if(hardware.x+hardware.w*.5>=engine.box(duel.b).x)throw Error('Hidden by boss '+stage.id);
    }else duel.b.x=hardware.x+300;
    duel.a.x=hardware.x-68;
    const anchor=duel.b.x;
    result.low=[];
    for(let i=0;i<2;i++){
      if(!engine.start(duel,duel.a,'low'))throw Error('Missing low attack');
      for(let t=0;t<80;t++){engine.step(duel);decor.record(duel);}
      result.low.push(decor.status(duel).props.at(-1).hp);
    }
    if(duel.a.life!==duel.a.max||duel.b.life!==duel.b.max||decor.status(duel).broken!==1)throw Error('Unexpected combat contact '+stage.id);
    if(boss&&duel.b.x!==anchor)throw Error('Displaced boss '+stage.id);
    result.untouched=snapshot===before();
    return result;
  };
  try{
    CQC_OPTIQUE_OPTIONS.preset('classic');
    CQC_OPTIQUE_OPTIONS.set({sceneryDamage:true,weather:true,atmosphere:true,volumes:true,reflections:true,spray:true});
    await decor.preload();
  }finally{CanvasRenderingContext2D.prototype.drawImage=original;}
}

const index=process.argv.indexOf('--matrix'),recording=index>=0&&process.argv[index+1];
if(recording&&!recording.startsWith('--'))await matrix(JSON.parse(await readFile(recording,'utf8')));
else await browserSweep();

async function browserSweep(){
  const {chromium,server}=await import('../../2026-12-12/scale/archive/local-browser.mjs');
  const all=index>=0||process.argv.includes('--all'),gpu=process.argv.includes('--gpu');
  const rows=[],errors=[];
  const args=gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl','--disable-gpu'];
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/';
  try{
    const page=await browser.newPage({viewport:gpu?{width:1280,height:800}:{width:844,height:390},hasTouch:!gpu});
    page.setDefaultTimeout(105000);
    const requests=[];
    page.on('request',req=>{if(/\/assets\/maree\/(fret|atelier)\.png$/.test(req.url()))requests.push(req.url().split('/').pop());});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https:/,route=>route.abort());
    await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    assert.deepEqual(requests,[]);
    await page.evaluate(observe);
    assert.deepEqual(requests.sort(),['atelier.png','fret.png']);
    const total=await page.evaluate(async()=>{
      const g=__CQC055Versus,id='oc__parallaxe';
      g.select(id,id);if(!await g.start(id,id,0,'local'))throw Error('Match failed');
      g.pause(true);
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
      const state=g.getState();state.phase='fight';state.phaseT=0;state.frame=100;
      return g.stages.length;
    });
    for(const i of all?Array.from({length:total},(_,i)=>i):[0,1,3,7,23,42]){
      const row=await page.evaluate(async i=>{
        const g=__CQC055Versus,stage=g.stages[i];
        await CQC_STAGE_LAYERS.preload(stage);
        if(CQC_STAGE_LAYERS.status(stage).state!=='ready')throw Error('Stage failed '+stage.id);
        g.getState().stage=stage;g.draw();return window.checkScenery();
      },i);
      rows.push(row);
      if(i%20===0)console.log(i,row.id);
    }
    await page.evaluate(()=>CQC_OPTIQUE_OPTIONS.preset('classic'));
    await page.goto(base+'originals/veilbreak/index.html');
    await page.evaluate(()=>{
      document.getElementById('battleOverlay').hidden=false;
      const frame=document.getElementById('battleFrame');
      addEventListener('message',e=>{
        if(e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='vb-painted')return;
        document.getElementById('battleLoading').hidden=true;
        frame.contentDocument.getElementById('pauseButton').click();
      });
      frame.src='battle.html?embedded=1';
    });
    const battle=await (await page.locator('#battleFrame').elementHandle()).contentFrame();
    await battle.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.ready);
    assert.equal(requests.length,2);
    await battle.evaluate(observe);
    const {fighters,stages}=JSON.parse(await readFile(new URL('../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
    for(const i of all?stages.keys():[0,3,4,14,19]){
      const stage=stages[i],config={fighterId:fighters[i%fighters.length].id,opponentId:stage.boss_id,stageId:stage.id,mode:'training'};
      await page.evaluate(config=>{
        document.getElementById('battleFrame').contentWindow.postMessage({type:'vb-start',config,token:config.opponentId},location.origin);
      },config);
      await battle.waitForFunction(id=>{
        const s=VeilbreakBattle.snapshot();return s.paused&&!s.loading&&s.config?.stageId===id;
      },stage.id);
      const row=await battle.evaluate(()=>window.checkScenery());
      rows.push(row);assert.equal(row.id,stage.id);assert.equal(row.boss,stage.boss_id);
    }
    if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'tempete-'+(gpu?'gpu':'canvas')+'.json'),JSON.stringify(rows,null,1));
    assert.deepEqual(errors,[]);
    for(const row of rows){
      const fail=JSON.stringify(row);
      assert.equal(row.backend,gpu?'webgl2':'canvas2d',fail);
      assert.ok(row.actual&&row.untouched&&[3,5].includes(row.props),fail);
      assert.ok(row.first===1&&row.second===1&&row.survivors===1,fail);
      assert.deepEqual(row.low,[1,0],fail);
      for(const key of ['contact','fragments','parallax','drift','heat','smoke'])assert.ok(row[key]>0,fail);
      for(const key of ['still','rewind','disabled','reduced','cleared','replay'])assert.equal(row[key],0,fail);
    }
    assert.equal(new Set(rows.map(r=>r.id)).size,all?total+stages.length:11);
    if(all)assert.equal(new Set(rows.flatMap(r=>r.tiles)).size,8);
    console.log('Verified',rows.length,'objects',Object.fromEntries(
      ['vane','valve','reel','relay'].map(k=>[k,rows.filter(r=>r.object===k).length])));
  }finally{await browser.close();server.close();}
  if(index>=0)await matrix(rows);
}
