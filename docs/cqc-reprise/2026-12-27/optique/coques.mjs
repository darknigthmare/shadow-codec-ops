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
      const sample=f.actor.life===f.actor.max*.125;
      if(!sample)return real.paint(ctx,f,o);
      const pixels=()=>ctx.getImageData(0,0,1280,720).data;
      const before=pixels(),fx=real.paint(ctx,f,o),after=pixels();
      let changed=0,alpha=0;
      for(let i=0;i<before.length;i+=4){
        if(before[i+3]!==after[i+3])alpha++;
        if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2])changed++;
      }
      const zones=real.status(f.actor);
      rows.set(f.actor.f.uid,{zones,changed,alpha,sparks:!!fx?.sparks,smoke:!!fx?.smoke,chips:!!fx?.chips});
      return fx;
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
  const issues=[],materials=new Set();
  for(const uid of result.ids){
    const row=result.rows[uid];
    const projected=row?.zones.every(z=>z.material==='projection');
    if(!row||row.alpha||!row.changed||row.zones.length!==3||!row.zones.every(z=>z.level===6)||
      !row.sparks||row.smoke===projected||row.chips===projected)issues.push([uid,row]);
    for(const z of row.zones)materials.add(z.material);
  }
  assert.deepEqual(issues,[]);
  assert.equal(materials.size,5);
  console.log(result.ids.length,'machines in',Math.ceil(result.ids.length/2),'Versus duels,',
    materials.size,'materials,',result.ids.length*3,'zones');
}finally{await browser.close();server.close();}
