/* Playwright. Check both the in-match meters and Pause > Techniques after rotating. */
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../../../../',process.env.CQC_TEST_DIST==='1'?'dist':'public');
const origin='http://localhost',base=origin+'/cqc/originals/veilbreak/';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true});
const write=process.argv.includes('--write');
const report={browser:browser.version(),layouts:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:320,height:520},hasTouch:true});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(u.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
  await r.fulfill({path:file}).catch(()=>r.abort());
 });
 await page.goto(base);
 await page.selectOption('#fighterSelect','vb_blind_ledger');
 await page.click('#versusMode');await page.selectOption('#controlSelect','local');
 await page.selectOption('#opponentSelect','vb_boss_drydock_goliath');
 await page.click('#launchFree');await page.frameLocator('#battleFrame').locator('#hud1 .hull-status').waitFor();
 const frame=await page.locator('#battleFrame').elementHandle().then(el=>el.contentFrame());
 for(const [width,height] of [[320,520],[390,844],[568,272],[667,375],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  await frame.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const layout=await frame.evaluate(()=>{
   const el=s=>document.querySelector(s);
   const rival=el('#hud1 .hull-status');
   const rect=e=>e.getBoundingClientRect();
   const extent=e=>[rect(e).left,rect(e).top,rect(e).right,rect(e).bottom].map(Math.round);
   const visible=e=>rect(e).width>0&&rect(e).height>0&&rect(e).top>=0&&rect(e).left>=0&&rect(e).right<=innerWidth+.5&&rect(e).bottom<=innerHeight+.5;
   const fields=[...rival.children];
   return {frame:[innerWidth,innerHeight],p1Hidden:el('#hud0 .hull-status').hidden,
    widthOverflow:document.documentElement.scrollWidth-innerWidth,
    hud:extent(rival),inside:visible(rival),size:parseFloat(getComputedStyle(rival).fontSize),
    fields:fields.map(e=>{
      const label=e.querySelector('span'),value=e.querySelector('strong');
      return {box:extent(e),text:e.textContent,percent:e.dataset.integrity,over:e.scrollWidth-e.clientWidth,
        labelFits:visible(label)&&rect(label).right<=rect(value).left+.5,
        valueFits:visible(value)&&rect(value).right<=rect(e).right+.5};
    })};
  });
  const result={width,height,...layout};
  report.layouts.push(result);
  console.log(width,JSON.stringify(layout));
  const shot=async label=>{if(write)await page.screenshot({path:path.join(import.meta.dirname,label+'-'+width+'.jpg'),quality:83});};
  await shot('hud');
  await frame.locator('#pauseButton').tap();
  await frame.locator('#techniquesButton').tap();
  const note=frame.locator('.guide-hull');
  await note.waitFor({timeout:8000});
  await note.scrollIntoViewIfNeeded();
  result.guide=await note.evaluate(e=>{
    const d=document.getElementById('battleDialog');
    const r=e.getBoundingClientRect(),s=d.getBoundingClientRect();
    return {text:e.innerText,over:e.scrollWidth-e.clientWidth,overDialog:d.scrollWidth-d.clientWidth,
      inside:r.left>=s.left-.5&&r.right<=s.right+.5,visible:r.bottom>0&&r.top<innerHeight};
  });
  await shot('tech');
  await frame.locator('#resumeButton').tap();
  await frame.locator('#dialogBackdrop').waitFor({state:'hidden',timeout:6000});
 }
 assert.deepEqual(report.errors,[]);
}finally{
 if(write)await fs.writeFile(path.join(import.meta.dirname,'mobile.json'),JSON.stringify(report,null,2)+'\n');
 await browser.close();
}
