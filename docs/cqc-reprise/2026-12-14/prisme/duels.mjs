// Exercise the match clock and the visible canvas, including both boundaries of
// the active interval. No replacement of selectFrame, draw, timers or the moves.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  const report=await page.evaluate(async()=>{
    const game=window.__CQC055Versus,engine=game.engine,rows=window.CQC_PRISME_ACTIONS;
    // One representative outfit per incarnation, cycling through all six columns.
    const samples=rows.filter((row,i)=>i%6===Math.floor(i/6)%6);
    const screen=document.getElementById('game').getContext('2d'),draw=screen.drawImage.bind(screen);
    const marks=[];
    screen.drawImage=(image,...args)=>{
      if(args.length===8&&image.src?.includes('/assets/wardrobe-archive/releve-actions-')){
        marks.push([new URL(image.src).pathname.slice(1),args.slice(0,4).join(),Math.sign(screen.getTransform().a)]);
      }
      return draw(image,...args);
    };
    const stats={matches:0,commands:0,checks:0,active:0};
    for(let i=0;i<samples.length;i++){
      const pair=[samples[i],samples[(i+samples.length/2)%samples.length]];
      for(const [side,{uid,id}] of pair.entries()){
        if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Selection '+uid+' '+id);
      }
      if(!await game.start(pair[0].uid,pair[1].uid,0,'local'))throw Error('Start '+i);
      const state=game.getState();
      stats.matches++;
      for(const [side,{uid,id,sheet}] of pair.entries())for(const slot of engine.SLOTS){
        const sprite=CQC_COMBAT_SPRITES.getPlayableEntry(uid,{uid,costume:id});
        const key=[uid,id,side,slot].join('/');
        engine.reset(state);
        state.phase='fight';
        state.phaseT=0;
        const p=side?state.b:state.a;
        if(p.f.costume!==id || p.f.uid!==uid)throw Error(key+' costume');
        const resource=p.f.combat.resource;
        p.r=['heat','cost'].includes(resource.kind)?0:resource.max;
        p.meter=100;
        if(!engine.start(state,p,slot))throw Error(key+' '+p.feedback);
        stats.commands++;
        const {startup,active,recovery}=p.attack.def,end=startup+active;
        const times=new Set([1,startup-1,startup,end-1,end,end+recovery-1,end+recovery]);
        for(let t=1;t<=end+recovery;t++){
          engine.step(state);
          if(!times.has(t))continue;
          marks.length=0;
          game.draw();
          const expected=t>=startup&&t<end;
          const done=t===end+recovery;
          const selected=expected?sprite.actionMap[slot]:sprite.versusBeats[slot][t<startup?'startup':'recovery'];
          const cell=sheet.cells[selected];
          // A long-range move can leave the other fighter reacting after
          // this one has returned to rest. Check each drawing by its owner.
          const rival=pair[1-side].sheet.file;
          const ours=marks.filter(([file])=>file!==rival);
          const [file,rect,sign]=ours[0]||[];
          if(ours.length!==Number(!done) || !done && (file!==sheet.file ||
              rect!==[cell.x,cell.y,cell.w,cell.h].join() || sign!==(side?-1:1))){
            throw Error(key+' tick '+t+' '+JSON.stringify({marks,expected,phase:state.phase,tick:p.attack?.t}));
          }
          stats.checks++;
          if(expected)stats.active++;
        }
      }
    }
    return stats;
  });
  assert.deepEqual(errors,[]);
  assert.equal(report.matches,20);
  assert.equal(report.commands,400);
  assert.equal(report.active,682);
  assert.equal(report.checks,2682);
  console.log({browser:browser.version(),...report});
}finally{
  await browser?.close();
  server.close();
}
