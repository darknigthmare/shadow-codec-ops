// Verify selection adjustments in the native renderer. Capture the fighter
// after its per-frame correction, removing only the choreographed travel.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const hd=process.argv.includes('--hd');
  const viewport=hd?{width:1280,height:720}:{width:1440,height:900};
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(async()=>{
    const api=CQC_COMBAT_SPRITES,game=__CQC055Versus;
    const lots=[CQC_SILLAGE_ACTIONS,CQC_RESSAC_ACTIONS,CQC_BALISE_ACTIONS.slice(0,12),CQC_BALISE_ACTIONS.slice(12)].map(rows=>
      rows.slice(0,6).flatMap((a,i)=>[a,rows[i+6]]));
    const bed={uid:'core__raiden_mgs4',id:'official--epilogue-human-shell'};
    const ready=async({uid,id})=>{
      for(const face of [1,-1])if(!await api.whenReady(uid,{face,costume:id}))throw Error(uid+' '+id);
    };
    const pair=({uid,id})=>{
      const fighter=game.fighters.find(f=>f.uid===uid);
      for(const side of [0,1]){
        const canvas=document.getElementById('p'+(side+1)+'Portrait');
        game.drawPortrait(canvas,CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,side,id));
      }
    };
    await ready(bed);pair(bed);
    window.nextPair=async ([lot,i])=>{
      const item=lots[lot][i]||bed;
      await ready(item);pair(item);
    };
    const history=new Map(),rest=new Map(),path=new WeakMap(),epilogue=new Set();
    const cx=CanvasRenderingContext2D.prototype,clear=cx.clearRect,translate=cx.translate;
    cx.clearRect=function(...args){
      path.delete(this);
      return clear.apply(this,args);
    };
    cx.translate=function(x,y){
      if(this.canvas.classList?.contains('cqc-transition')&&!path.has(this))path.set(this,[x,y]);
      return translate.call(this,x,y);
    };
    const sample=document.createElement('canvas'),context=sample.getContext('2d',{willReadFrequently:true});
    const paint=api.drawFitted;
    function measure(f,box,face,pose,x,y){
      const {width:w,height:h}=box;
      sample.width=w;sample.height=h;
      context.translate(x,y);
      if(!paint(context,f,box,face,pose))throw Error('Pose absente '+f.uid);
      const {data}=context.getImageData(0,0,w,h);
      let top=h,bottom=-1;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        if(data[(j*w+i)*4+3]<64)continue;
        if(!i||!j||i===w-1||j===h-1)throw Error('Contour rogné '+f.uid+' '+f.costume);
        top=Math.min(top,j);bottom=Math.max(bottom,j);
      }
      const belt=[];
      for(let j=Math.round(top+(bottom-top)*.47);j<=Math.round(top+(bottom-top)*.65);j++){
        const xs=[];
        for(let i=0;i<w;i++)if(data[(j*w+i)*4+3]>=64)xs.push(i);
        if(xs.length)belt.push(xs[Math.floor(xs.length/2)]);
      }
      if(!belt.length)throw Error('Silhouette vide '+f.uid);
      belt.sort((a,b)=>a-b);
      return {axis:belt[Math.floor(belt.length/2)],bottom};
    }
    api.drawFitted=function(c,f,box,face,pose){
      const drawn=paint.apply(this,arguments);
      if(!drawn||!path.has(c))return drawn;
      const entry=api.getPlayableEntry(f.uid,f);
      const {frame}=api.selectFrame(entry,pose);
      const key=[f.uid,f.costume,face].join('/');
      if(f.costume===bed.id){
        if(frame!==entry.actions.idle.frames[0])throw Error('Lit remplacé en sélection');
        epilogue.add(face);
        return drawn;
      }
      if(frame.file!==entry.archiveActionFrame?.file)return drawn;
      const id=key+'/'+frame.rect.join();
      if(history.has(id))return drawn;
      const [dx,dy]=path.get(c),matrix=c.getTransform();
      if(matrix.a!==1||matrix.d!==1)throw Error('Agrandissement temporaire '+key);
      if(!rest.has(key))rest.set(key,measure(f,box,face,{action:'idle',time:0},0,0));
      const original=rest.get(key),live=measure(f,box,face,pose,matrix.e-dx,matrix.f-dy);
      history.set(id,{key,x:Math.abs(live.axis-original.axis),y:Math.abs(live.bottom-original.bottom)});
      return drawn;
    };
    window.overview=()=>{
      const rows=[...history.values()];
      const summary={faces:epilogue.size,appearances:rest.size,poses:rows.length,
        meanX:rows.reduce((s,r)=>s+r.x,0)/rows.length,
        maxX:Math.max(...rows.map(r=>r.x)),maxY:Math.max(...rows.map(r=>r.y))};
      history.clear();rest.clear();epilogue.clear();
      return summary;
    };
  });
  await page.clock.install({time:new Date('2026-12-20T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-20T12:00:02Z'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  // At 1440 × 900 four Sillage poses exceed the frame even when centred.
  // Dirty Duck's machine needs 370 px in guard and has 358 here.
  // Keep the original scale and test the same guard at a wider aspect ratio.
  const expected=hd?[
    [2,'Balise · Détention et poste de tir',60,13],[3,'Balise · Galerie et captifs',60,12]
  ]:[
    [0,'Sillage',56,14],[1,'Ressac',48,16],
    [2,'Balise · Détention et poste de tir',60,18],[3,'Balise · Galerie et captifs',58,19]
  ];
  for(const [lot,name,count,max] of expected){
    for(let i=0;i<=12;i++){
      await page.evaluate(pair=>nextPair(pair),[lot,i]);
      await page.clock.runFor(2500);
      assert.equal(await page.locator('.cqc-transition').count(),0);
    }
    const metrics=await page.evaluate(()=>overview());
    console.log(name,metrics);
    assert.deepEqual(errors,[]);
    assert.equal(metrics.faces,2);
    assert.equal(metrics.appearances,24);
    assert.equal(metrics.poses,count);
    assert.ok(metrics.meanX<=3&&metrics.maxX<=max&&metrics.maxY<=2);
  }
  const denied=await page.evaluate(async()=>{
    const api=CQC_COMBAT_SPRITES,{uid,id}=CQC_PRISME_ACTIONS[0];
    const frame=api.getPlayableEntry(uid,{costume:id}).archiveActionFrame;
    await api.whenReady(uid,{action:'attack',costume:id,face:1});
    const context=CanvasRenderingContext2D.prototype,get=context.getImageData;
    let reads=0;
    try{
      context.getImageData=()=>{reads++;throw new DOMException('Denied','SecurityError')};
      return [api.selectionGestureAxis(frame),api.selectionGestureAxis(frame),reads];
    }finally{context.getImageData=get}
  });
  assert.deepEqual(denied,[null,null,1]);
}finally{
  await browser?.close();
  server.close();
}
