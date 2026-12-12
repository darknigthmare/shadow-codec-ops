import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
const dest=process.argv.includes('--write')?import.meta.dirname:await fs.mkdtemp(path.join(os.tmpdir(),'vb-salon-'));
const zip=process.argv.find(s=>s.endsWith('.zip'));
const entries=zip?new Set(execFileSync('unzip',['-Z1',path.resolve(zip)],{encoding:'utf8'}).trim().split('\n')):null;
const served=new Set(), errors=[];
const report={errors,agents:0,walk:0,gestures:0,stages:0,layouts:[]};
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try{
 const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
 page.on('pageerror',err=>errors.push(err.message));
 page.setDefaultTimeout(5000);
 const dir=path.resolve('public/cqc');
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),name=u.pathname.slice(1);
  if(u.origin!=='http://localhost'||!/^([\w./-]+)$/.test(name)||name.includes('..'))return r.abort();
  if(!zip)return r.fulfill({path:name==='index.html'?process.argv[2]:path.resolve(dir,name)});
  if(!entries.has(name)){errors.push(name);return r.abort();}
  const body=execFileSync('unzip',['-p',path.resolve(zip),name],{maxBuffer:24*1024*1024});
  const contentType=name==='index.html'?'text/html; charset=utf-8':name.endsWith('.webp')?'image/webp':'image/png';
  served.add(name);
  return r.fulfill({contentType,body});
 });
 await page.goto('http://localhost/index.html');
 const check=async expected=>{
  await page.waitForSelector('#motionApply:enabled',{state:'attached'});
  assert.equal(await page.locator('#motionFrames button').count(),expected);
  assert.ok(await page.locator('#motionCanvas').evaluate(c=>!c.hidden));
 };
 await check(8);
 for(const [width,height] of [[1366,768],[320,520],[390,844],[568,272],[844,390]]){
  await page.setViewportSize({width,height});
  const size=await page.locator('dialog').evaluate(n=>[n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]);
  report.layouts.push({width,height,size});assert.deepEqual(size,[0,0]);
 }
 await page.setViewportSize({width:1366,height:768});
 await page.selectOption('#agent','4');await check(8);
 await page.selectOption('#place','8');
 await page.evaluate(async()=>{let img=new Image();img.src=stages[8].backgroundAsset;await img.decode()});
 await page.screenshot({path:path.join(dest,'salon.jpg'),quality:91});
 if(zip){
  for(let i=0;i<20;i++){
   await page.selectOption('#place',String(i));
   const width=await page.evaluate(async n=>{
    const url=stages[n].backgroundAsset;
    if(!document.getElementById('motionScene').style.backgroundImage.includes(url))return 0;
    const image=new Image();image.src=url;await image.decode();return image.naturalWidth;
   },i);
   assert.ok(width>0);report.stages++;
  }
  for(let a=0;a<10;a++){
   await page.selectOption('#agent',String(a));report.agents++;
   for(const action of ['walk','light']){
    await page.click('[data-motion="'+action+'"]');
    for(let i=0;i<8;i++){
     await page.locator('#motionLook').selectOption({index:i});
     const count=action==='light'?3:i?4:8;
     await check(count);
     if(action==='light')report.gestures+=count;else report.walk+=count;
    }
   }
  }
  report.images=served.size-1;
  assert.equal(report.images,190);
  assert.equal(report.walk,360);
  assert.equal(report.gestures,240);
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify(report));
}finally{
 await fs.writeFile(path.join(dest,'portable.json'),JSON.stringify(report,null,2)+'\n');
 await browser.close();
}
