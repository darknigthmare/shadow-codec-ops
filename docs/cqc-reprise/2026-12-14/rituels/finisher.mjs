// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/finisher.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  // V.draw renders normal fights. Only the real RAF callback enters drawFinisher46.
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    let callback, clock, ticking=false;
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='loop')return raf(fn);
      callback=fn;if(!ticking)clock=performance.now();return 0;
    };
    window.renderFinisherFrame=delta=>{clock+=delta*1000/60;ticking=true;try{callback(clock);}finally{ticking=false;}};
  });
  await page.goto(origin+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters && window.CQC_RITUELS_MATCH &&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const run=async reduced=>{
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
    const start=await page.evaluate(async()=>{
      const V=__CQC055Versus;
      const uid='core__meryl_mgs1', rival='core__olga_mgs2';
      if(!window.CQC_GESTES?.[uid])throw Error('Load CQC_GESTES before testing the gesture');
      document.querySelector('#rounds').value='1';
      V.setFinisherMode('stylized');
      await V.start(uid,rival,0,'local');
      const s=V.getState();
      if(!s || s.rounds!==1 || s.options.mode!=='local' || !CQC_RITUELS_MATCH.eligible(s.a.f,1))throw Error('Missing P38 fighter');
      const advance=()=>V.advance(1000/60);
      for(let i=0;i<120&&s.phase==='intro';i++)advance();
      // Shorten only the approach and health. A normal contact must decide the round.
      s.a.x=580;s.b.x=644;s.b.life=1;
      if(!V.engine.start(s,s.a,'light'))throw Error('Contact unavailable');
      for(let i=0;i<180&&!s.finished;i++)advance();
      const f=V.getFinisherState(),fin=f.window?.profile.finishers[0];
      if(!s.finished||s.winner!==0||s.b.life!==0||!s.a.stats.hits||!fin||f.window.winner!==0)
        throw Error('The game did not open a finisher window '+JSON.stringify([s.phase,s.winner,s.a.stats,s.b.life]));
      return {uid,name:fin.name,id:fin.id,phases:fin.phases,duration:fin.duration,prior:f.progress.history.length};
    });
    assert.equal(await page.locator('#finishOptions46 [data-fin]').count(),4);
    await page.locator('#finishOptions46 [data-fin="0"]').click();
    assert.equal(await page.locator('#finisherName46').textContent(),start.name);
    const capture=await page.evaluate(({start,reduced})=>{
      const V=__CQC055Versus,R=CQC_RITUELS_MATCH,S=CQC_COMBAT_SPRITES,s=V.getState();
      const state=()=>JSON.stringify([s.frame,s.timer,s.phase,s.events,s.metrics,s.a.x,s.b.x,s.a.life,s.b.life,s.winner]);
      const before=state(), info=V.getFinisherState(), scene=info.scene;
      if(info.window||!scene||scene.fin.id!==start.id||scene.duration!==start.duration)throw Error('Wrong finisher');
      const frames=[],canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
      const draw=S.draw,paint=ctx.drawImage;
      let entry,stamp;
      window.CQC_RITUELS_MATCH={...R,finish(...args){
        const [,f,face,,,t,phase,current,motion]=args,pose=R.finish(...args);
        if(motion!==reduced||f.uid!==start.uid)throw Error('Wrong finisher target or motion setting');
        const changed=pose!==current;
        const gesture=R.pose(f,face,'final',Math.min(63,Math.floor(t*64)));
        if(changed&&(reduced||t>=.24&&t<.8||JSON.stringify(pose)!==JSON.stringify(gesture)))
          throw Error('Unexpected pose substitution at '+phase);
        entry={phase,t,changed,face};
        return pose;
      }};
      ctx.drawImage=function(image,...coords){
        if(image.src&&coords.length===8)stamp={src:image.src,rect:coords.slice(0,4)};
        return paint.call(this,image,...coords);
      };
      S.draw=function(c,f,x,y,face,scale,pose){
        stamp=null;
        const ok=draw.call(this,c,f,x,y,face,scale,pose);
        if(c===ctx&&entry&&f.uid===start.uid){
          const sprite=S.getEntry(f.uid,f);
          const directional=face!==sprite.facing&&sprite.oppositeActions?{...sprite,actions:sprite.oppositeActions}:sprite;
          const {frame,action,requested}=S.selectFrame(directional,pose);
          // Unmodified phases can use the renderer’s internal action clock.
          const allowed=entry.changed?[frame]:directional.actions[action].frames;
          if(!ok||face!==entry.face||requested!==action||!allowed.some(candidate=>stamp?.src.endsWith('/'+candidate.file)&&stamp.rect.join()===candidate.rect.join()))
            throw Error('Wrong P38 frame '+JSON.stringify({entry,requested,action,ok,stamp,expected:frame.rect}));
          frames.push({...entry,action});entry=null;
        }
        return ok;
      };
      try{
        let prev=0;
        for(const pct of [0,.1,.22,.27,.42,.57,.73,.83,.92,.98]){
          const now=Math.floor(start.duration*pct);
          window.renderFinisherFrame(now-prev);prev=now;
          const phase=frames.at(-1)?.phase;
          if(!phase||document.querySelector('#finisherPhase46').textContent!==phase.toUpperCase())
            throw Error('Phase was not rendered');
          if(before!==state())throw Error('The finisher changed the completed combat');
        }
        window.renderFinisherFrame(start.duration-prev+1);
      }finally{window.CQC_RITUELS_MATCH=R;S.draw=draw;ctx.drawImage=paint;}
      const final=V.getFinisherState();
      if(final.window||final.scene||final.progress.history.length!==start.prior+1||
          final.progress.history.at(-1).id!==start.id||!final.progress.done[start.id])throw Error('Wrong finish history');
      return {frames,phases:[...new Set(frames.map(r=>r.phase))],winner:s.winner};
    },{start,reduced});
    assert.equal(capture.frames.length,10);
    assert.deepEqual(capture.phases,start.phases);
    assert.equal(capture.winner,0);
    const gestures=capture.frames.filter(r=>r.changed);
    if(reduced)assert.equal(gestures.length,0);
    else {
      assert.ok(gestures.some(r=>r.t<.24));
      assert.ok(gestures.some(r=>r.t>=.80));
    }
    await page.waitForSelector('#result:visible');
    assert.ok((await page.locator('#resultText').textContent()).includes(start.name));
    assert.ok(await page.locator('#finisherCaption46').isHidden());
    console.log(JSON.stringify({id:start.id,reduced,phases:capture.phases,
      winnerFrames:capture.frames.map(frame=>frame.action),gestures:gestures.length}));
  };
  await run(false);
  await run(true);
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  server.close();
}
