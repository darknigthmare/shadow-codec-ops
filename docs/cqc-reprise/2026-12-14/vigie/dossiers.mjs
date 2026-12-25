import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu','--disk-cache-size=1000000']});
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(90000);
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_RITUELS_MATCH&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');

 const next=page.getByRole('button',{name:'Dossiers suivants'});
 const previous=page.getByRole('button',{name:'Dossiers précédents'});
 for(const [width,height] of [[1280,720],[1399,840],[1400,900],[1440,900],[1680,1050],[1920,1080],[2560,1440],[3200,1800]]){
   await page.setViewportSize({width,height});
   const rail=page.locator('.dossier-rail-pass16');
   await rail.evaluate(r=>{r.scrollLeft=0});
   await page.waitForFunction(()=>{
     const r=document.querySelector('.dossier-rail-pass16');
     const p=document.querySelector('.dossier-pages');
     return p.hidden===(r.scrollWidth<=r.clientWidth+1)&&p.firstChild.disabled;
   });
   if(width===1280||width===1400||width===1440){
     const visible=await page.locator('#selectScreen .roster').evaluate(roster=>
       [...roster.querySelectorAll('.fighter-card')].filter(card=>
         card.getBoundingClientRect().bottom<=roster.getBoundingClientRect().bottom).length);
     assert.ok(visible>=(width===1280?10:12),width+' px, '+visible+' vignettes');
   }
   const total=await rail.locator('button').count(),seen=new Set();
   let clicks=0;
   for(;;){
     const result=await rail.evaluate(r=>{
       const bounds=r.getBoundingClientRect();
       const visible=[],cut=[];
       for(const button of r.children){
         const b=button.getBoundingClientRect();
         if(b.right<=bounds.left+1||b.left>=bounds.right-1)continue;
         visible.push(button.dataset.dossier);
         if(b.left<bounds.left-.1||b.right>bounds.right+.1||
           button.scrollWidth>button.clientWidth||button.scrollHeight>button.clientHeight)cut.push(button.dataset.dossier);
       }
       return {visible,cut};
     });
     assert.deepEqual(result.cut,[],String(width));
     for(const id of result.visible)seen.add(id);
     if(!clicks&&width===1440&&process.env.CQC_RAIL_IMAGE)await page.screenshot({path:process.env.CQC_RAIL_IMAGE});
     if(!await next.isVisible()||await next.isDisabled())break;
     const x=await rail.evaluate(r=>r.scrollLeft);
     await next.click();
     await page.waitForFunction(x=>document.querySelector('.dossier-rail-pass16').scrollLeft>x,x);
     assert.ok(++clicks<total);
   }
   assert.equal(seen.size,total);
   for(let i=0;i<clicks;i++)await previous.click();
   assert.ok(await rail.evaluate(r=>r.scrollLeft<=1));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   console.log(width,total,clicks);
 }
 // Regular motion also lands on a whole column after the smooth scroll.
 await page.setViewportSize({width:1440,height:900});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await next.click();
 await page.waitForFunction(()=>{
   const r=document.querySelector('.dossier-rail-pass16');
   return Math.abs(r.children[8].getBoundingClientRect().left-r.getBoundingClientRect().left-1)<1;
 });
 await previous.click();
 await page.waitForFunction(()=>document.querySelector('.dossier-rail-pass16').scrollLeft<=1);
 assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
