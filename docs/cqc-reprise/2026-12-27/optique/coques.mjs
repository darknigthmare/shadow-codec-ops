import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

// Check that the real Versus renderer passes all machine entries through the
// hull layer. Only this fixture sets life and the time of the previous impact.
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:100000});
  const result=await page.evaluate(async()=>{
    const game=__CQC055Versus;
    const machines=game.fighters.filter(f=>CQC_PASS18_MACHINES.physical(f,1)||f.visual?.kind==='machine'||f.combat?.passive?.machine);
    const real=window.CQC_OPTIQUE_BLINDAGE;
    const rows=new Map();
    window.CQC_OPTIQUE_BLINDAGE={...real,paint(ctx,f,o){
      const translate=ctx.translate;
      let count=0;
      ctx.translate=function(...args){count++;return translate.apply(this,args);};
      try{
        const fx=real.paint(ctx,f,o);
        if(f.actor.life===f.actor.max*.125)rows.set(f.fighter.uid,[count,!!fx?.sparks,!!fx?.smoke]);
        return fx;
      }finally{ctx.translate=translate;}
    }};
    CQC_OPTIQUE_OPTIONS.set({damage:true});
    for(let i=0;i<machines.length;i+=2){
      const a=machines[i],b=machines[(i+1)%machines.length];
      game.select(a.uid,b.uid);
      if(!await game.start(a.uid,b.uid,0,'local'))throw Error('Start failed '+a.uid+' / '+b.uid);
      game.pause(true);
      const s=game.getState();
      s.phase='fight';s.phaseT=0;s.frame=310;
      for(const p of [s.a,s.b]){p.life=p.max*.125;p.lastHit=308;}
      game.draw();
      game.abort();
    }
    return {ids:machines.map(f=>f.uid),rows:Object.fromEntries(rows)};
  });
  assert.deepEqual(errors,[]);
  assert.ok(result.ids.length>=33);
  for(const uid of result.ids)assert.deepEqual(result.rows[uid],[6,true,true],uid);
  console.log(result.ids.length,'machines in',Math.ceil(result.ids.length/2),'Versus duels');
}finally{await browser.close();server.close();}
