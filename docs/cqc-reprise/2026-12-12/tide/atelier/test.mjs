import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dest=process.argv.includes('--write')?import.meta.dirname:await fs.mkdtemp(path.join(os.tmpdir(),'tide-kit-'));
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'tide-offline-'));
const html=path.join(temp,'index.html');
execFileSync('python3',[path.join(import.meta.dirname,'export.py'),html]);
const zip=process.argv.find(arg=>arg.endsWith('.zip'));
const fromArchive=file=>execFileSync('unzip',['-p',path.resolve(zip),file],{maxBuffer:24*1024*1024});
const entries=zip?new Set(execFileSync('unzip',['-Z1',path.resolve(zip)],{encoding:'utf8'}).trim().split('\n')):null;
const served=new Set();
if(zip)assert.deepEqual(fromArchive('index.html'),await fs.readFile(html));
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
const report={browser:b.version(),errors:[],outfits:[],machines:[],layouts:[]};
try{
 const page=await b.newPage({viewport:{width:1366,height:768},offline:true,hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(7500);
 page.on('pageerror',e=>{report.errors.push(e.message);console.log(String(e).slice(0,180));});
 const dir=path.resolve('public/cqc');
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),file=path.resolve(dir,'.'+u.pathname);
  if(u.origin!=='http://localhost'||!file.startsWith(dir+path.sep))return r.abort();
  if(!zip)return r.fulfill({path:u.pathname==='/index.html'?html:file});
  const name=u.pathname.slice(1);
  if(!entries.has(name)){
   report.errors.push('Absent du ZIP '+name);
   return r.abort();
  }
  const contentType=name==='index.html'?'text/html; charset=utf-8':name.endsWith('.webp')?'image/webp':'image/png';
  served.add(name);
  return r.fulfill({contentType,body:fromArchive(name)});
 });
 await page.goto('http://localhost/index.html');
 const check=async()=>{
  await page.waitForFunction(()=>ready);
  return page.evaluate(()=>{
    const frames=[0,actors[no]?.timing[0]??1,sequence.end];
    if(mech)frames.splice(1,1,39,70,126,180);
    const pixels=frames.map(n=>{
      render(n,true);
      const data=ctx.getImageData(0,0,1440,900).data;
      let lit=0,signature=0;
      for(let i=3;i<data.length;i+=40)if(data[i]>200){lit++;signature=(signature+Math.imul(i,data[i-3]))>>>0;}
      return {lit,signature};
    });
    return {name:document.querySelector('h1').textContent,style:$('style').selectedOptions[0].textContent,pixels};
  });
 };
 const screen=async name=>page.screenshot({path:path.join(dest,name+'.jpg'),quality:88,fullPage:true});
 const layout=async(width,height)=>{
  await page.setViewportSize({width,height});
  const result=await page.evaluate(()=>({
    body:document.documentElement.scrollWidth-innerWidth,
    cropped:[...document.querySelectorAll('button,h1')].filter(e=>e.scrollWidth-e.clientWidth>1).map(e=>e.textContent)
  }));
  report.layouts.push({width,height,...result});
  assert.equal(result.body,0);
  assert.deepEqual(result.cropped,[]);
 };
 await check();
 await page.evaluate(()=>render(actors[no].timing[0],true));
 await layout(1366,768);await screen('agents');
 await layout(390,844);await screen('mobile');
 await layout(320,520);await layout(844,390);
 for(const n of [1,2,0]){
   await page.selectOption('#stage',String(n));
   assert.ok(await page.locator('#back').evaluate(async img=>{await img.decode();return img.naturalWidth;}));
 }
 await page.locator('#step').tap();await page.locator('#mirror').tap();await page.locator('#mirror').tap();
 for(let i=0;i<10;i++){
  await page.evaluate(i=>pick(i),i);
  for(let k=0;k<8;k++){
    await page.selectOption('#style',String(k));
    const r=await check();
    assert.equal(new Set(r.pixels.map(p=>p.signature)).size,3,r.name+' '+r.style);
    assert.ok(r.pixels.every(p=>p.lit>1000));
    report.outfits.push(r);
  }
  console.log('agent',i+1);
 }
 await page.click('#machine');await check();
 await page.selectOption('#style','1');
 await page.waitForFunction(()=>ready);
 await page.evaluate(()=>render(68,true));
 await layout(1366,768);await screen('machine');
 await layout(320,520);await layout(390,844);
 for(let i=0;i<19;i++){
   await page.evaluate(i=>pick(i),i);
   const r=await check();
   assert.ok(r.pixels.every(p=>p.lit>100));
   assert.ok(new Set(r.pixels.map(p=>p.signature)).size>=3,r.name);
   report.machines.push(r);
 }
 await page.click('#play');await page.click('#slow');
 await page.waitForFunction(()=>t>1&&t<190);
 await page.click('#play');
 assert.equal(report.outfits.length,80);assert.equal(report.machines.length,19);
 assert.deepEqual(report.errors,[]);
 if(zip){
  const missing=[...entries].filter(name=>!name.endsWith('.txt')&&!served.has(name));
  report.archive={images:served.size-1,missing};
  assert.deepEqual(missing,[]);
  assert.equal(report.archive.images,127);
 }
 console.log('validated',report.outfits.length,report.machines.length);
}finally{
 await fs.writeFile(path.join(dest,'offline.json'),JSON.stringify(report,null,2)+'\n');
 await b.close();await fs.rm(temp,{recursive:true});
}
