const assert=require('node:assert/strict');
(async()=>{
const {chromium,server}=await import('../../2026-12-12/scale/archive/local-browser.mjs');
const choice='dite-archive';
function observe(){
  const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
  const seen=new WeakMap();
  window.__undeadSeen=canvas=>seen.get(canvas)??[];
  proto.drawImage=function(image,...args){
    const value=draw.call(this,image,...args);
    // Core draws both actors to an intermediate scene before presenting it.
    // Transfer only this frame's observations, never a previous menu preview.
    if(image instanceof HTMLCanvasElement&&this.canvas.id==='game'&&args.length===4){
      seen.set(this.canvas,seen.get(image)??[]);
      seen.delete(image);
    }
    const url=image?.currentSrc||image?.src;
    if(typeof url==='string'&&window.CQC_OC_PAGES?.some(r=>url.endsWith(r.file))&&args.length===8){
      const path=url.slice(url.indexOf('/assets/')+1);
      const rect=args.slice(0,4);
      const stamp={file:path,rect,face:Math.sign(this.getTransform().a)};
      const history=seen.get(this.canvas)??[];
      history.push(stamp);
      if(history.length>14)history.shift();
      seen.set(this.canvas,history);
    }
    return value;
  };
}

async function exercise({uids,choice}){
  const sprites=CQC_COMBAT_SPRITES,choices=CQC_COSTUMES_PASS17;
  const rows=CQC_OC_PAGES;
  const ui=CQC_NATIVE_WARDROBE_UI.createSource(),pages=new Map(rows.map(v=>[v.uid,v]));
  const pool=window.__CQC055Versus?.fighters||Object.keys(CQC.roster).map(k=>({uid:'core__'+k}));
  const roster=new Map(pool.map(f=>[f.uid,f]));
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=480;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const box={x:0,y:0,width:384,height:480,padding:20};
  const results=[];
  for(const uid of uids){
    const check=(v,m)=>{if(!v)throw Error(uid+' '+m);};
    const row=pages.get(uid),source=roster.get(uid),before=source.costume;
    const option=ui.availableFor(uid).find(r=>r.id===choice);
    check(option?.family==='survive','identity');
    const entry=sprites.getEntry(uid,{costume:choice});
    check(entry.uid===uid&&entry.facing===1&&entry.mirror===!row.left,'binding');
    const rect=[row.x,row.y,row.w,row.h];
    const frame=entry.actions.idle.frames[0];
    check(frame.file===row.file&&frame.rect.every((v,i)=>v===rect[i]),'archive rect');
    check([0,1].every(s=>choices.chosen(s,uid)==='original'),'default');
    const views=[];
    for(const slot of [0,1]){
      const face=slot?-1:1;
      const selection=await ui.select(slot,uid,choice,{getFighter:()=>source});
      check(selection.committed&&choices.chosen(slot,uid)===choice,'equip J'+(slot+1)+' '+JSON.stringify(selection));
      if(!slot)check(choices.chosen(1,uid)==='original','J2 followed J1');
      check(sprites.status(uid,{costume:choice,face,action:'idle'}).ready,'decode');
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(source,slot);
      check(actor.uid===uid&&actor.costume===choice&&source.costume===before,'fighter copy');
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(ui.drawPreview(ctx,actor,box,face,{time:0,actionTime:0}),'draw J'+(slot+1));
      const stamp=window.__undeadSeen(canvas).at(-1);
      const sourceFrame=slot&&row.left||row;
      const expected=[sourceFrame.x,sourceFrame.y,sourceFrame.w,sourceFrame.h];
      check(stamp&&stamp.file===sourceFrame.file&&stamp.rect.every((v,i)=>v===expected[i])&&stamp.face===(row.left?1:face),'canvas source or direction');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1,area=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        if(pixels[(y*canvas.width+x)*4+3]<64)continue;
        minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);area++;
      }
      check(area>50&&maxY>minY&&maxX>minX,'empty preview');
      views.push([minX,minY,maxX,maxY,area]);
    }
    const [a,b]=views;
    check(Math.abs(a[3]-b[3])<=2&&Math.abs(a[1]-b[1])<=2,'stature');
    check(choices.select(0,uid,'original')&&choices.chosen(0,uid)==='original'&&choices.chosen(1,uid)===choice,'restore J1');
    check(choices.select(1,uid,'original')&&choices.chosen(1,uid)==='original','restore J2');
    results.push([uid,...views]);
  }
  return results;
}

function pick(pair){
  if(window.__CQC055Versus)window.__CQC055Versus.select(...pair);
  else{
    document.querySelector('[data-player="'+pair[0].slice(6)+'"]').click();
    const opponent=document.getElementById('opponent');
    opponent.value=pair[1].slice(6);opponent.dispatchEvent(new Event('change'));
  }
}
function settings(pair){
  return pair.map((uid,slot)=>{
    const chosen=CQC_COSTUMES_PASS17.chosen(slot,uid);
    const control=document.getElementById('mobile-costume-p'+(slot+1)+'-pass17');
    return [uid,chosen,control.value];
  });
}
async function setPair(page,pair,choice){
  await page.evaluate(pick,pair);
  const expected=pair.map(uid=>[uid,choice,choice]);
  await page.waitForFunction(({pair,choice})=>pair.every((uid,i)=>
    CQC_COSTUMES_PASS17.chosen(i,uid)===choice&&document.getElementById('mobile-costume-p'+(i+1)+'-pass17').value===choice),{pair,choice});
  assert.deepEqual(await page.evaluate(settings,pair),expected);
}
async function boot(page,mode){
  const route=mode==='versus'?'unified-versus-v055.html?original=parallaxe':'core-v032.html';
  await page.goto(base+'modules/'+route,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
}
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',headless:true,
    args:['--disable-component-update','--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const mode of ['versus','core']){
    const errors=[],failed=[];
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    page.setDefaultTimeout(25000);
    page.on('pageerror',err=>{errors.push(err.message);console.error(mode,err.message);});
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await page.addInitScript(observe);
    await boot(page,mode);
    const uids=await page.evaluate(()=>CQC_OC_PAGES.filter(r=>window.__CQC055Versus||r.uid.startsWith('core__')).map(r=>r.uid));
    assert.equal(uids.length,32); const views=await page.evaluate(exercise,{uids,choice});
    console.log(mode,views.length,'poses x 2');
    const pair=uids.slice(0,2);assert.equal(pair.length,2);
    await setPair(page,pair,'original');
    for(let i=0;i<2;i++)await page.locator('#mobile-costume-p'+(i+1)+'-pass17').evaluate((el,id)=>{el.value=id;el.dispatchEvent(new Event('change',{bubbles:true}))},choice);
    await setPair(page,pair,choice);
    if(mode==='versus'){
      await page.locator('#launch').click();await page.locator('#stageConfirmPass17').click();
      await page.waitForFunction(()=>__CQC055Versus.getState()?.phase==='fight');
    }else{
      await page.evaluate(()=>{CQC.start()});
      await page.waitForFunction(()=>CQC.match?.phase==='fight');
    }
  // Inspect the actual match canvas, not just its player state.
  await page.waitForFunction(pair=>{
    const stamps=window.__undeadSeen(document.getElementById('game'));
    const sources=CQC_OC_PAGES;
    return pair.every((uid,i)=>{
      const pose=sources.find(r=>r.uid===uid);
      const row=i&&pose.left||pose;
      return stamps.some(s=>s.file===row.file&&s.rect.join()===[row.x,row.y,row.w,row.h].join()&&
        s.face===(i&&!pose.left?-1:1));
    });
  },pair);
  const observed=await page.evaluate(()=>{
    const vs=window.__CQC055Versus,state=vs?vs.getState():CQC.match;
    const actors=vs?[state.a,state.b]:state.fighters;
    const players=actors.map(p=>vs?[p.f.uid,p.f.costume,p.face]:['core__'+p.id,p.costume,p.facing]);
    const teams=state.teams?.map(t=>t.members.map(p=>[p.f.uid,p.f.costume]))??null;
    const stamps=window.__undeadSeen(document.getElementById('game'));
    return {players,teams,drawn:[...new Map(stamps.map(s=>[s.file+'#'+s.rect,s])).values()]};
  });
  assert.deepEqual(observed.players,pair.map((uid,i)=>[uid,choice,i?-1:1]));
    assert.deepEqual(errors,[]);
    console.log(mode,JSON.stringify(observed.players));
    await page.screenshot({path:mode==='versus'?__dirname+'/versus.jpg':__dirname+'/core.jpg',quality:90});
    await page.close();
  }
}finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
