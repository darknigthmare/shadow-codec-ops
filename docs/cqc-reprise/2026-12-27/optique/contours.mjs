import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-webgl','--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [stageId,opponentId] of [['vb_stage_dry_dock','vb_boss_drydock_goliath'],['vb_stage_marshalling_yard','vb_boss_rail_warden']]){
  await page.goto(base+'battle.html?'+new URLSearchParams({fighterId:'vb_switchback',opponentId,stageId,mode:'training'}),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.actors?.length===2);
  await page.locator('#pauseButton').click();
  const report=await page.evaluate(()=>{
   const snap=VeilbreakBattle.snapshot(),ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage;
   let draws=[];
   // The playable marker belongs on the final composite only, never on a caster.
   ctx.drawImage=function(src,...args){
    if(this.shadowBlur>0&&this.shadowOffsetY===-1)
      draws.push([src.tagName,src.width,src.height,this.shadowOffsetY]);
    return draw.call(this,src,...args);
   };
   const rows={zoom:snap.camera.zoom};
   for(const p of ['classic','next']){
     draws=[];CQC_OPTIQUE_OPTIONS.preset(p);
     draws=[];dispatchEvent(new Event('cqc-optique-change'));
     rows[p]=draws;
   }
   ctx.drawImage=draw;
   return rows;
  });
  console.log(opponentId,JSON.stringify(report));
  if(report.zoom<.72){
   assert.ok(report.classic.length>=1);
   assert.deepEqual(report.next,[['CANVAS',1280,720,-1]]);
  }else assert.equal(report.next.length,0);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
