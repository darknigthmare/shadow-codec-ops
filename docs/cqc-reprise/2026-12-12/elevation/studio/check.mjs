import assert from 'node:assert/strict';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
const filename=process.argv[2],origin='http://localhost';
const cqc=new URL('../../../../../public/cqc/',import.meta.url);
const result={actors:0,outfits:0,poses:0,layouts:[],errors:[],files:0};
const files=new Set();
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try{
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768},hasTouch:true});
 page.on('pageerror',e=>result.errors.push(e.message));
 await page.route('**/*',async r=>{
  const url=new URL(r.request().url()),entry=url.pathname.slice(1);
  const path=entry.replace(/^public\/cqc\//,'');
  if(url.origin!==origin||!(path==='index.html'||/^originals\/veilbreak\/assets\/(impulse|elevation|stages)\/vb_\w+\.png$/.test(path))){
    result.errors.push(url.href);return r.abort();
  }
  files.add(path);
  const body=filename.endsWith('.zip')?
   execFileSync('unzip',['-p',filename,entry],{maxBuffer:10e6}):
   await fs.readFile(path==='index.html'?filename:new URL(path,cqc));
  return r.fulfill({body,contentType:path==='index.html'?'text/html; charset=utf-8':'image/png'});
 });
 await page.goto(origin+'/index.html');
 await page.waitForSelector('canvas[data-phase=apex]');
 if(process.env.STUDIO_SHOT)await page.screenshot({path:process.env.STUDIO_SHOT,quality:91});
 for(const [w,h] of [[320,520],[390,844],[568,272],[844,390],[1366,768],[1920,1080]]){
   await page.setViewportSize({width:w,height:h});
   const issues=await page.evaluate(()=>{
     const bad=[];
     if(document.documentElement.scrollWidth>innerWidth)bad.push('horizontal');
     for(const el of document.querySelectorAll('button,select,input')){
       const box=el.getBoundingClientRect();
       if(box.left<-.5||box.right>innerWidth+.5||box.width<25||box.height<30)bad.push(el.id||el.textContent);
     }
     return bad;
   });
   assert.deepEqual(issues,[],String(w)+' '+issues);
   result.layouts.push([w,h]);
 }
 await page.locator('#play').tap();
 await page.waitForFunction(()=>view.dataset.phase!=='apex');
 await page.locator('#play').tap();
 await page.locator('#swap').click();
 await page.waitForSelector('canvas[aria-busy=false]');
 assert.equal(await page.inputValue('#left'),'5');
 await page.locator('#next').tap();
 await page.locator('#prev').tap();
 if(!process.argv.includes('--preview')){
  for(let i=0;i<10;i++){
   for(let j=0;j<8;j+=2){
    await page.evaluate(async([i,j])=>{choose('left',i,j);choose('right',i,j+1);await refresh();},[i,j]);
    const poses=await page.evaluate(()=>{
      if(pair.length!==2||!by('problem').hidden)throw Error('Absent');
      let n=0;
      for(const b of controls){
        b.click();
        if(view.dataset.phase!==b.dataset.phase)throw Error('Wrong sequence');
        for(const [side,p] of pair.entries()){
          const ref=[...p.cells,...p.impulse].find(c=>c.phase===b.dataset.phase);
          if(!ref?.image.naturalWidth)throw Error('Image non décodée');
          if(p.id!==actors[by(ids[side]).value].looks[by(ids[side]+'Look').value][1].split('/').pop().slice(0,p.id.length))throw Error('Inversion');
          n++;
        }
      }
      return n;
    });
    result.outfits+=2;
    result.poses+=poses;
   }
   result.actors++;
  }
  result.files=files.size;
  assert.equal(result.poses,480);assert.equal(result.files,42);
 }
 assert.deepEqual(result.errors,[]);
 console.log(JSON.stringify(result));
 if(process.argv.includes('--write')&&result.poses===480)await fs.writeFile(import.meta.dirname+'/check.json',JSON.stringify(result,null,2)+'\n');
}finally{await browser.close();server.close()}
