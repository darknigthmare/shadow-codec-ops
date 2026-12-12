import assert from 'node:assert/strict';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
const filename=process.argv[2];
const origin='http://localhost';
const cqc=new URL('../../../../../public/cqc/',import.meta.url);
const atlas=JSON.parse(await fs.readFile(new URL('atlas.json',import.meta.url)));
const allowed=new Set(['index.html',...atlas.map(x=>x.path)]);
const result={actors:0,poses:0,layouts:[],errors:[]};
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try{
 const page=await browser.newPage({offline:true});
 page.on('pageerror',e=>result.errors.push(e.message));
 await page.route('**/*',async r=>{
  const url=new URL(r.request().url()),path=url.pathname.slice(1);
  if(url.origin!==origin||!allowed.has(path)){result.errors.push(url.href);return r.abort()}
  const body=filename.endsWith('.zip')?
   execFileSync('unzip',['-p',filename,path],{maxBuffer:10e6}):
   await fs.readFile(path==='index.html'?filename:new URL(path,cqc));
  return r.fulfill({body,contentType:path==='index.html'?'text/html; charset=utf-8':'image/png'});
 });
 await page.goto(origin+'/index.html');
 await page.waitForFunction(()=>document.querySelector('#caption').textContent.includes('J1'));
 for(const [width,height] of [[320,520],[390,844],[568,272],[1366,768]]){
  await page.setViewportSize({width,height});
  const fit=await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&
   [...document.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.clientHeight>=44));
  if(!fit)console.log(await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll("button")].map(b=>[b.textContent,b.scrollWidth,b.clientWidth,b.clientHeight])]));
  assert.ok(fit,width+'');
  result.layouts.push([width,height]);
 }
 if(process.env.GALLERY_SHOT)await page.screenshot({path:process.env.GALLERY_SHOT,quality:84});
 for(let i=0;i<10;i++){
  const count=await page.evaluate(async i=>{
    el('agent').selectedIndex=i;
    choose();
    let count=0;
    for(let n=0;n<8;n++){
      el('look').selectedIndex=n;
      await show();
      const [name,sprite]=cast[i].looks[n];
      if(!(loaded.id===VeilbreakSigns[sprite][0]&&loaded.display===name))throw Error(name);
      for(let pose=0;pose<3;pose++){
        el('poses').children[pose].click();
        const c=el('poses').children[pose].firstChild;
        const alpha=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let area=0;
        for(let k=3;k<alpha.length;k+=4)if(alpha[k]>70)area++;
        if(area<1000||el('label').textContent!==labels[pose])throw Error(name+' / '+pose);
        count++;
      }
    }
    return count;
  },i);
  result.poses+=count;
  result.actors++;
 }
 await page.locator('#facing').click();
 assert.ok((await page.locator('#caption').textContent()).endsWith('J2'));
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.locator('#label').textContent(),'Provocation');
 assert.deepEqual(result.errors,[]);
 assert.equal(result.poses,240);
 console.log(JSON.stringify(result));
 if(process.argv.includes('--write'))await fs.writeFile(import.meta.dirname+'/gallery.json',JSON.stringify(result,null,2)+'\n');
}finally{await browser.close();server.close()}
