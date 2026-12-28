import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';

// Replay the same rifle shot from both sides with lighting on, off and muted.
// Observe actual render calls and the actual simulation. No canned projectiles.
const browser=await chromium.launch({
  executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const results=await page.evaluate(async()=>{
    const game=__CQC055Versus,id='oc__parallaxe',engine=game.engine;
    game.select(id,id);
    if(!await game.start(id,id,3,'local'))throw Error('Start failed');
    game.pause(true);
    const s=game.getState(),rows=[],lights=CQC_OPTIQUE_LUMIERES;
    let emitted=[];
    window.CQC_OPTIQUE_LUMIERES={...lights,draw(ctx,sources){
      emitted=sources;
      lights.draw(ctx,sources);
    }};
    for(const side of ['a','b'])for(const profile of ['classic','next','muted']){
      CQC_OPTIQUE_OPTIONS.preset(profile==='classic'?'classic':'next');
      engine.reset(s);
      s.phase='fight';s.phaseT=0;s.frame=0;s.options.noFlash55=profile==='muted';
      const p=s[side],target=side==='a'?s.b:s.a;
      if(!engine.start(s,p,'specialForward'))throw Error('Cannot start rifle shot');
      const start=p.attack.def.startup,path=[],events=[];
      let contact=false;
      for(let tick=1;tick<=start+84;tick++){
        engine.step(s);
        const q=s.projectiles[0];
        if(q)path.push([tick,q.x,q.y,q.vx,q.vy]);
        const impact=!contact&&s.fx.some(f=>f.kind==='hit'&&f.tag==='ballistic');
        if(impact)contact=true;
        if(impact||[start-1,start,start+4,start+10,start+84].includes(tick)){
          emitted=[];
          game.draw();
          events.push(emitted.map(l=>[l.x,l.y]));
        }
      }
      rows.push({profile,side,events,path,life:target.life,activations:p.stats.activations});
    }
    return rows;
  });
  assert.deepEqual(errors,[]);
  for(const side of ['a','b']){
    const [classic,next,muted]=results.filter(r=>r.side===side);
    assert.ok(classic.path.length>10);
    for(const r of [classic,next,muted]){
      assert.equal(r.activations,1);
      assert.equal(r.life,classic.life);
      assert.deepEqual(r.path,classic.path);
    }
    assert.equal(classic.events.flat().length,0);
    assert.equal(muted.events.flat().length,0);
    assert.equal(next.events.length,6,'the bullet must land before the light expires');
    const [windup,shot,travel,late,impact,done]=next.events;
    assert.equal(windup.length,0);
    assert.equal(impact.length,1);
    assert.equal(done.length,0);
    assert.ok(shot.length>0&&travel.length>0&&late.length===1);
    const sign=side==='a'?1:-1;
    assert.ok(sign*(late[0][0]-shot[0][0])>0);
    console.log(side,classic.path.length,'positions per trajectory, one shot',next.events.map(e=>e.length));
  }
}finally{
  await browser.close();
  server.close();
}
