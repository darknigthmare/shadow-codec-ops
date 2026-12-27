import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[];
try {
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{if(e.text().includes('Codex'))console.log(e.text().slice(0,200));});
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,161));});
 p.setDefaultTimeout(95000);
 await p.route('https://**',r=>r.abort());
 await p.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
 await p.click('#tenue-open');
 const inspect=await p.evaluate(()=>{
   const r=document.querySelector('#fightFrame').contentWindow;
   return {dossiers:__CQC053Roster.fighters.length,fighters:document.querySelector('#tenue-fighter').length,
    total:r.__CQC055Versus.fighters.reduce((n,f)=>n+new Set(['original',...r.CQC_COSTUMES_PASS17.optionsFor(f.uid).map(o=>o.id),...r.CQC_NATIVE_WARDROBE.availableFor(f.uid).map(o=>o.id)]).size,0)};
 });
 console.log(inspect);
 assert.deepEqual(inspect,{dossiers:382,fighters:382,total:3441});
 const ready=async()=>{
   await p.waitForSelector('#tenue-plan[data-ready=true], #tenue-retry:not([hidden])',{state:'attached'});
   const info=await p.evaluate(()=>{
    const c=document.querySelector('#tenue-plan'),ctx=c.getContext('2d');
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    let count=0,x=0;
    for(let i=3;i<data.length;i+=4)if(data[i]>4){count++;x+=i;}
    return {expected:document.querySelector('#tenue-fighter').value,look:document.querySelector('#tenue-look').value,...c.dataset,count,x};
   });
   assert.ok(info.count>300,JSON.stringify(info));
   assert.equal(info.uid,info.expected);assert.equal(info.costume,info.look);
   return info;
 };
 const capture=async name=>{if(process.env.CQC_CAPTURE)await p.screenshot({path:join(process.env.CQC_CAPTURE,name+'.jpg'),quality:80});};
 if(process.argv.includes('--all')){
   const total=await p.evaluate(()=>{
     const menu=document.getElementById('tenue-fighter'),costume=document.getElementById('tenue-look'),move=document.getElementById('tenue-move');
     const canvas=document.getElementById('tenue-plan'),ctx=canvas.getContext('2d');
     const capture=document.createElement('canvas');capture.width=84;capture.height=78;
     const c=capture.getContext('2d',{willReadFrequently:true});
     function change(input,key){input.value=key;input.dispatchEvent(new Event('change'));}
     function check(){
       c.clearRect(0,0,84,78);c.drawImage(canvas,0,0,84,78);
       const image=c.getImageData(0,0,84,78).data;
       for(let i=3;i<image.length;i+=4)if(image[i]>8)return true;
       return false;
     }
     window.inspectDossier=async index=>{
       const uid=menu.options[index].value;
       change(menu,uid);
       const entry={uid,name:menu.selectedOptions[0].textContent,items:Array.from(costume.options,o=>[o.value,o.textContent]),commands:[],issues:[]};
       const deadline=performance.now()+24000;
       while(canvas.dataset.ready!=='true'){
         if(!document.getElementById('tenue-retry').hidden||performance.now()>deadline){
           entry.issues.push('repos indisponible');return entry;
         }
         await new Promise(resolve=>setTimeout(resolve,16));
       }
       if(canvas.dataset.uid!==uid||!check())entry.issues.push('repos');
       for(const option of Array.from(move.options).slice(1)){
         change(move,option.value);entry.commands.push(option.textContent);
         if(canvas.dataset.ready!=='true'||!check())entry.issues.push(option.value);
       }
       return entry;
     };
     return menu.length;
   });
   const rows=[];
   for(let index=0;index<total;index++){
     const row=await p.evaluate(i=>window.inspectDossier(i),index);rows.push(row);
     if(row.issues.length)console.log(row.uid,row.issues);
     if(rows.length%40===0)console.log('Dossiers',rows.length);
   }
   if(process.env.CQC_CAPTURE)await writeFile(join(process.env.CQC_CAPTURE,'registre.json.gz'),gzipSync(JSON.stringify(rows)));
   console.log('Covered',rows.length,rows.flatMap(r=>r.items).length,rows.flatMap(r=>r.commands).length);
   assert.equal(rows.flatMap(r=>r.items).length,3441);
   assert.deepEqual(rows.flatMap(r=>r.issues),[]);
   assert.equal(rows.flatMap(r=>r.commands).length,3820);
 }
 await ready();
 await p.selectOption('#tenue-fighter','oc__parallaxe');
 await ready();
 await p.waitForSelector('#tenue-head[data-kind=painting]');
 const looks=await p.locator('#tenue-look').evaluate(e=>Array.from(e.options,o=>o.value));
 console.log(looks);
 assert.equal(looks.length,9);
 for(const id of looks){
   await p.selectOption('#tenue-look',id);await ready();
   await p.selectOption('#tenue-move','specialForward');
   const a=await ready();assert.equal(a.pose,'active');
   await p.click('#tenue-prev');const b=await ready();
   await p.click('#tenue-next');const c=await ready();
   assert.notEqual(a.x,b.x);assert.equal(a.x,c.x);
   await p.click('#tenue-face');await ready();
   if(id==='ressac'){
     await p.waitForSelector('#tenue-head[data-kind=painting]');
     await p.click('#tenue-enlarge');
     await p.waitForSelector('#tenue-print[open]');
     assert.match(await p.textContent('#tenue-caption'),/Ressac/);
     await p.keyboard.press('Escape');
     assert.ok(await p.isVisible('#tenues'));
     await capture('ressac-carabine');
     for(const move of ['light','heavy','low','throw','special','specialDown','specialForward','specialBack','super','utility']){
       await p.selectOption('#tenue-move',move);
       const result=await ready();assert.equal(result.pose,'active');
       if(move==='utility')await capture('ressac-terminal');
     }
   }
   console.log(id,a.count);
 }
 for(const uid of ['core__khamsin','core__cunningham','completion__dwarf_gekko_mgs4','core__snake','core__meryl_mgs1']){
   console.log(uid);await p.selectOption('#tenue-fighter',uid);await ready();
   await p.selectOption('#tenue-move','special');await ready();
   if(uid==='completion__dwarf_gekko_mgs4'){await p.selectOption('#tenue-look','retro-msx');await ready();}
   if(uid==='core__snake'){
     await p.selectOption('#tenue-look','nextgen');await ready();
     await p.waitForSelector('#tenue-head[data-kind=scene]');
     await p.click('#tenue-enlarge');await p.waitForSelector('#tenue-print[open]');
     await capture('incarnation');await p.click('#tenue-restore');
   }
 }
 await p.setViewportSize({width:390,height:844});
 await p.fill('#tenue-search','zzzzzz');
 assert.equal(await p.locator('#tenue-fighter').evaluate(el=>el.length),0);
 await p.fill('#tenue-search','parallaxe');await ready();
 await p.selectOption('#tenue-look','cyborg');await ready();
 await capture('dossier-mobile');
 assert.ok(await p.locator('#tenues').evaluate(d=>d.scrollWidth<=d.clientWidth));
 await p.click('#tenue-play');await p.waitForFunction(()=>Number(document.querySelector('#tenue-tick').value)>3);
 await p.click('#tenue-play');
 await p.keyboard.press('Escape');
 assert.equal(await p.locator('#tenues').isVisible(),false);
 assert.deepEqual(await p.evaluate(()=>__CQC053Roster.getPicks()),[]);
 assert.deepEqual(errors,[]);
 console.log('OK');
}finally{await browser.close();server.close()}
