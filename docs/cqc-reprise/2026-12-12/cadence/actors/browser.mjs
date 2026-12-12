/* Play two simultaneous taunts using the actual local keyboard event handlers.
   Stepping requestAnimationFrame explicitly ensures every pose can be observed. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
const out=process.argv.includes('--write')?import.meta.dirname:'/tmp/vb-cadence';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
const report={chromium:browser.version(),layouts:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())});
 await page.addInitScript(()=>{
   const real=requestAnimationFrame.bind(window);
   let draw,time;
   window.requestAnimationFrame=fn=>{
     if(fn.name!=='loop')return real(fn);
     draw=fn;return 0;
   };
   window.advance=n=>{
     if(!time)time=performance.now();
     for(let i=0;i<n;i++)draw(time+=1000/60+.001);
     return VeilbreakBattle.snapshot();
   };
 });
 await page.goto(base+'battle.html?mode=local&fighterId=vb_switchback&opponentId=vb_latch&costume=vb_switchback_gala&opponentCostume=vb_latch_extraction');
 await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='intro');
 const snap=n=>page.evaluate(n=>window.advance(n),n);
 const photo=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:84});
 let state=await snap(22);
 assert.equal(state.cadence.event.kind,'intro');
 await photo('intro');
 state=await snap(83);
 assert.equal(state.phase,'fight');
 await page.keyboard.press('t');
 await page.keyboard.press('Numpad9');
 state=await snap(14);
 assert.deepEqual(state.actors.map(x=>x.pose),['taunt','taunt']);
 report.actors=state.actors;
 report.simultaneous=state.cadence;
 await photo('taunts');
 await page.keyboard.press('Escape');
 const pause=await snap(45);
 assert.equal(pause.paused,true);
 assert.equal(pause.frame,state.frame);
 await page.keyboard.press('Escape');
 await page.keyboard.down('d');
 state=await snap(2);
 await page.keyboard.up('d');
 assert.equal(state.cadence.taunts[0],null);
 assert.ok(state.cadence.taunts[1]>0);
 state=await snap(80);
 assert.equal(state.cadence.event,null);
 for(const [width,height] of [[320,520],[360,740],[390,844],[568,272],[667,375],[844,390],[1024,768],[1366,768],[1920,1080]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const layout=await page.evaluate(()=>{
     const btns=[...document.querySelectorAll('.utility-actions button')];
     const rects=btns.map(b=>b.getBoundingClientRect());
     return {
       width:innerWidth,height:innerHeight,horizontal:document.documentElement.scrollWidth-innerWidth,
       clipped:btns.filter((b,i)=>b.clientWidth+1<b.scrollWidth||b.clientHeight+1<b.scrollHeight||
         rects[i].left<0||rects[i].right>innerWidth+1||rects[i].height<25).map(b=>b.id),
       size:rects.map(r=>[Math.round(r.width),Math.round(r.height)]),
       overlap:rects.some((r,i)=>rects.slice(i+1).some(b=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>.2&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.2))
     };
   });
   report.layouts.push(layout);
   if(width===320||width===568)await photo('challenge-'+width);
 }
 await page.locator('#touchPlayer').evaluate(b=>b.click());
 await page.locator('#tauntButton').click();
 state=await snap(16);
 assert.equal(state.actors[1].pose,'taunt');
 report.touch=state.cadence.taunts;
 await page.emulateMedia({reducedMotion:'reduce'});
 state=await snap(15);
 assert.equal(state.actors[1].pose,'taunt');
 report.reduced=state.actors[1].pose;
 assert.deepEqual(state.errors,[]);
 console.log(report.layouts.map(r=>[r.width,r.horizontal,r.clipped,r.overlap]),report.errors);
 assert.deepEqual(report.errors,[]);
 assert.ok(report.layouts.every(x=>!x.clipped.length&&!x.overlap&&x.horizontal<=0));
 await writeFile(out+'/browser.json',JSON.stringify(report,null,2)+'\n');
}finally{await browser.close();server.close()}
