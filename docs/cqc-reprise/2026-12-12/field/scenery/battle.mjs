import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const {stages} = JSON.parse(await readFile(new URL('../../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
const browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH,args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const host = 'http://127.0.0.1:'+server.address().port;
const report={chromium:browser.version(),path:'/originals/veilbreak/battle.html?mode=training',desktop:[],touch:[],paused:0,reduced:0,errors:[]};
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:812,height:375}:{width:1280,height:720},hasTouch:mobile});
    page.on('pageerror',err=>report.errors.push(err.message));
    page.on('response',res=>{if(res.status()>=400)report.errors.push([res.status(),new URL(res.url()).pathname])});
    await page.addInitScript(()=>{
      let active;
      window.stageCalls=new Map();
      Object.defineProperty(window,'VeilbreakScenery',{set(module) {
        active={...module,draw(c,id,role,frame,dx,dy) {
          stageCalls.set(role,{id,frame});
          module.draw(c,id,role,frame,dx,dy);
        }};
      },get(){return active;}});
    });
    for(const {id} of stages){
      await page.goto(host+report.path+'&stageId='+id);
      await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.frame>=3,null,{timeout:10000});
      const result=await page.evaluate(()=>{
        const state=VeilbreakBattle.snapshot();
        return {id:state.config.stageId,planes:state.planes.length,actors:state.actors.length,
          hooks:[...stageCalls.keys()],live:[...stageCalls.values()].every(s=>s.id===state.config.stageId&&s.frame>0),errors:state.errors};
      });
      assert.equal(result.id,id);
      assert.equal(result.planes,5);
      assert.equal(result.actors,2);
      assert.deepEqual(result.hooks,['far','back','mid']);
      assert.equal(result.live,true);
      assert.deepEqual(result.errors,[]);
      if(id==='vb_stage_service_lift'){
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>VeilbreakFX.reducedMotion());
        const stopped=await page.evaluate(async()=>{
          stageCalls.clear();
          const frame=VeilbreakBattle.snapshot().frame;
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return stageCalls.size===0 && VeilbreakBattle.snapshot().frame>frame;
        });
        assert.ok(stopped,'reduced motion stops scenery while combat continues');
        report.reduced++;
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>stageCalls.size===3);
      }
      const paused=await page.evaluate(async()=>{
        document.getElementById('pauseButton').click();
        const first=VeilbreakBattle.snapshot();
        stageCalls.clear();
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return first.paused && first.frame===VeilbreakBattle.snapshot().frame && stageCalls.size===0;
      });
      assert.ok(paused,id+' pause');
      report.paused++;
      report[mobile?'touch':'desktop'].push(id);
    }
    await page.close();
  }
}finally{await browser.close();server.close()}
await writeFile(new URL('battle.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
assert.deepEqual(report.errors,[]);
console.info('40 training arenas verified with two actors and three background hooks per stage');
