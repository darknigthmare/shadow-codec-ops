// Check each reviewed outfit against its own walking sheet.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {existsSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const cwd=fileURLToPath(new URL('../../../../',import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage({reducedMotion:'no-preference'}),errors=[];
  page.setDefaultTimeout(90000);
  await page.clock.install();
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(base))return r.abort();
    const path=url.slice(base.length);
    if(!/^assets\/wardrobe-archive\/[a-z\d-]+\.png$/.test(path)||
      existsSync(cwd+'public/cqc/'+path))return r.continue();
    const body=execFileSync('git',['cat-file','blob','HEAD:public/cqc/'+path],
      {cwd,maxBuffer:8*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
    return r.fulfill({contentType:'image/png',body});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode);
  const rows=await page.evaluate(async()=>{
    const api=CQC_COMBAT_SPRITES,results=[];
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=480;canvas.height=420;
    const floor=380;
    function frame(key,box){
      const d=c.getImageData(0,0,480,420).data;
      let y=0,digest=0;
      for(let i=3;i<d.length;i+=4)if(d[i]>64){
        y=(i/4/480)|0;
        if(!y||y===419||i%1920===3||i%1920===1919)throw Error('Clipped stride '+key);
        if(box){
          const x=(i%1920)>>2;
          if(x<box.x||x>=box.x+box.width||y<box.y||y>=box.y+box.height)throw Error('Compact portrait '+key);
        }
        digest=Math.imul(digest^i,16777619)^d[i];
      }
      if(!y)throw Error('Blank step '+key);
      return {y,digest};
    }
    for(const {key,walkSource} of CQC_OPTIQUE_ACCESSOIRES.catalogue){
      if(walkSource!=='single')continue;
      const [uid,costume]=key.split(':'),f={...__CQC055Versus.fighters.find(f=>f.uid===uid),costume};
      const entry=api.getPlayableEntry(uid,f),tile=entry.actions.walk.frames[0];
      if(entry.actions.walk.frames.length!==1||!api.hasStride(f,tile))throw Error('Missing stride '+key);
      if(!await api.whenReady(uid,f))throw Error('Load '+key);
      if(api.hasStride({...f,costume:'original'},tile))throw Error('Mixed identity '+key);
      for(const face of [-1,1]){
        const support=[],images=new Set(),preview=new Set(),retreat=new Set();
        let secondary=0;
        const distances=Array.from({length:36},(_,i)=>i*6);
        for(const worldX of distances){
          const nativeSpriteMotion={worldX,velocityX:face*6,nativeWorldScale:1};
          const pose={walk:true,nativeSpriteMotion,frame:22,time:2};
          c.clearRect(0,0,480,420);
          if(!api.draw(c,f,240,floor,face,1,pose))throw Error('Paint '+key);
          const {y,digest}=frame(key);
          images.add(digest);support.push(y+1-floor);
          if(!api.strideBounds(nativeSpriteMotion))throw Error('Missing torso datum '+key);
          const moved=CQC_OPTIQUE_ACCESSOIRES.paint(c,{fighter:f,actor:{vx:6*face,lastHit:-300,life:100},
            nativePose:pose,state:{frame:22},face,x:240,y:floor,height:entry.displayHeight},
            {weather:'rain'},{accessories:true});
          if(moved)secondary++;
          if(frame(key).y!==y)throw Error('Foot altered by hair '+key);
        }
        for(const [type,frames] of [['selection',preview],['retrait',retreat]]){
          for(let age=0;age<CQC_RITUELS_MATCH.durations[type];age++){
            const pose=CQC_RITUELS_MATCH.pose(f,face,type,age);
            if(!Number.isFinite(pose?.stridePhase))continue;
            c.clearRect(0,0,480,420);
            const box={x:0,y:0,width:480,height:420,padding:30,selection:true};
            if(!api.drawFitted(c,f,box,face,pose))throw Error('Fitted '+type+' '+key);
            frames.add(frame(key).digest);
          }
        }
        // Even a narrow source cell may swing a cane past the edge of
        // the portrait. Test every step, in both orientations.
        const small={x:148,y:50,width:184,height:320,padding:12,selection:true};
        let compact=0;
        for(let i=0;i<16;i++){
          c.clearRect(0,0,480,420);
          const pose={walk:true,stridePhase:i/16};
          if(!api.drawFitted(c,f,small,face,pose))throw Error('Narrow stride '+key);
          frame(key,small);
          compact++;
        }
        results.push({key,face,images:images.size,preview:preview.size,retreat:retreat.size,secondary,compact,
          min:Math.min(...support),max:Math.max(...support)});
      }
    }
    return results;
  });
  if(process.env.CQC_CAPTURE)writeFileSync(join(process.env.CQC_CAPTURE,'marches.json'),JSON.stringify(rows));
  const range=field=>[Math.min(...rows.map(r=>r[field])),Math.max(...rows.map(r=>r[field]))];
  const narrow=rows.reduce((n,r)=>n+r.compact,0);
  console.log({profiles:rows.length/2,images:range('images'),preview:range('preview'),retreat:range('retreat'),narrow,
    secondary:range('secondary'),floor:[range('min')[0],range('max')[1]]});
  assert.deepEqual(errors,[]);
  assert.equal(rows.length,500);
  assert.equal(narrow,rows.length*16);
  for(const row of rows){
    assert.ok(row.images>=30&&row.preview>=4&&row.retreat>=3&&row.secondary===36,JSON.stringify(row));
    assert.ok(row.min>=-2&&row.max<=2,row.key);
  }
  // Advance the actual selection controller frame by frame. A busy runner
  // can otherwise skip a short walking beat between two animation callbacks.
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+5000)));
  const selection=await page.evaluateHandle(async()=>{
    const api=CQC_COMBAT_SPRITES,g=__CQC055Versus;
    const pair=[['core__snake_pw','official--miller-uniform'],['core__viper','oc-furry-archive']];
    const entering=new Set(),marching=new Set(),fit=api.drawFitted,draw=api.draw;
    api.drawFitted=function(c,f,box,face,pose){
      const ok=fit.apply(this,arguments);
      if(ok&&Number.isFinite(pose?.stridePhase))entering.add(f.uid);
      return ok;
    };
    api.draw=function(c,f,x,y,face,scale,pose){
      const ok=draw.apply(this,arguments);
      if(ok&&api.strideBounds(pose?.nativeSpriteMotion))marching.add(f.uid);
      return ok;
    };
    for(const [side,[uid,costume]] of pair.entries()){
      if(!CQC_COSTUMES_PASS17.select(side,uid,costume))throw Error('Outfit '+uid);
      if(!await api.whenReady(uid,{costume}))throw Error('Load '+uid);
    }
    const ids=pair.map(([uid])=>uid);
    g.select(...ids);
    return {entering,marching,ids};
  });
  await page.clock.runFor(2400);
  await page.clock.resume();
  const live=await selection.evaluate(async({entering,marching,ids})=>{
    const g=__CQC055Versus;
    if(!await g.start(...ids,0,'local'))throw Error('Start failed');
    g.pause(true);
    const s=g.getState();
    s.phase='fight';s.phaseT=0;s.frame=111;
    s.a.vx=5;s.b.vx=-5;
    g.draw();
    return {entering:[...entering],marching:[...marching],outfits:[s.a.f.costume,s.b.f.costume]};
  });
  await selection.dispose();
  console.log(live);
  assert.deepEqual(live.entering.sort(),['core__snake_pw','core__viper']);
  assert.deepEqual(live.marching.sort(),live.entering);
  assert.deepEqual(live.outfits,['official--miller-uniform','oc-furry-archive']);
  assert.deepEqual(errors,[]);

  // Core advances from the actual controller input. Walking backwards here
  // activates the guard, which must keep its own drawing and interrupt gait.
  await page.addInitScript(()=>{window.__CQC_TEST__=true;});
  await page.goto(base+'modules/core-v032.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC?.testing);
  await page.evaluate(async()=>{
    document.querySelector('[data-mode="local"]').click();
    document.querySelector('[data-player="snake_pw"]').click();
    if(!CQC_COSTUMES_PASS17.select(0,'core__snake_pw','official--miller-uniform'))throw Error('Core outfit');
    CQC.start();
  });
  await page.waitForFunction(()=>CQC.playing&&CQC.match?.fighters?.[0]?.id==='snake_pw');
  const core=await page.evaluate(()=>{
    const api=CQC_COMBAT_SPRITES,draw=api.draw,poses=[];
    CQC.pause(true);
    CQC.testing.advance(48,()=>[{press:['skip']},{press:[]}]);
    api.draw=function(c,f,x,y,face,scale,pose){
      const painted=draw.apply(this,arguments);
      if(f.uid==='core__snake_pw'){
        const motion=pose?.nativeSpriteMotion;
        poses.push([CQC.match.fighters[0].animKey,f.costume,motion?.worldX,!!api.strideBounds(motion),CQC.match.fighters[0].x,CQC.match.phase]);
      }
      return painted;
    };
    for(const dir of ['right','left','right']){
      for(let i=0;i<8;i++){
        CQC.testing.advance(1,()=>[{[dir]:true,press:[]},{press:[]}]);
        CQC.renderer.draw(CQC.match,{time:CQC.match.frame/60});
      }
    }
    document.getElementById('motion').click();
    CQC.renderer.draw(CQC.match,{time:CQC.match.frame/60});
    return poses;
  });
  const forward=core.slice(0,8),guard=core.slice(8,16),resume=core.slice(16,24),reduced=core.at(-1);
  assert.equal(core.length,25);
  assert.ok(core.every(([,costume,,,,phase])=>costume==='official--miller-uniform'&&phase==='fight'));
  for(const steps of [forward,resume]){
    assert.ok(steps.every(([anim,,worldX,active,x])=>anim==='walkForward'&&active&&worldX===Math.round(x)));
    assert.ok(steps.every((p,i)=>!i||p[2]>steps[i-1][2]));
  }
  assert.ok(guard.every(([anim,,,active],i)=>anim==='guard'&&!active&&(!i||guard[i][4]<guard[i-1][4])));
  assert.equal(reduced[0],'walkForward');
  assert.equal(reduced[3],false);
  console.log({core:{forward:forward.length,guard:guard.length,resume:resume.length,reduced:!reduced[3]}});
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
