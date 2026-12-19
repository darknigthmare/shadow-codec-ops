import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const labels=['Provocation','Victoire','Défaite'];
const write=process.argv.includes('--write');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const report={layouts:[],actors:{},poses:0,errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.setDefaultTimeout(10000);
 await page.goto(base+'/originals/veilbreak/index.html');
 const {fighters}=await page.evaluate(()=>fetch('/data/veilbreak-content.json').then(res=>res.json()));
 const ready=()=>page.locator('#motionApply:enabled').waitFor();
 const switchTo=async mode=>{await page.tap('[data-motion="'+mode+'"]');await ready();};
 const open=async id=>{
  await page.click('[data-pick="'+id+'"]');
  await page.tap('#motionOpen');await ready();
 };
 const fit=async(width,height)=>{
  await page.setViewportSize({width,height});
  const result=await page.locator('#motionRoom').evaluate(async el=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const issues=[];
   for(const node of el.querySelectorAll('button,select')){
    const r=node.getBoundingClientRect();
    if(!r.height)continue;
    if(r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
       r.width<43.98||r.height<43.98||node.scrollWidth>node.clientWidth+1||
       !node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
      issues.push([node.id||node.dataset.motion||node.ariaLabel,r.width,r.height,node.scrollWidth-node.clientWidth]);
   }
   if(el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight)issues.push('overflow');
   if(!document.getElementById('motionLabel').offsetHeight&&
     !getComputedStyle(document.getElementById('motionScene'),'::after').content.includes('Victoire'))issues.push('caption');
   return issues;
  });
  assert.deepEqual(result,[],width+'×'+height+' '+JSON.stringify(result));
  report.layouts.push([width,height]);
  if(write&&[1366,568,320].includes(width))await page.locator('#motionRoom').screenshot({path:join(import.meta.dirname,'attitudes-'+width+'.jpg'),quality:80});
 };
 await open('vb_switchback');
 for(const [mode,count] of Object.entries({walk:8,light:3,low:3,specialDown:3,defense:4,cadence:3})){
  await switchTo(mode);
  assert.equal(await page.locator('#motionFrames button').count(),count);
 }
 await page.tap('#motionStep');
 assert.equal(await page.textContent('#motionLabel'),'Victoire');
 for(const layout of [[1366,768],[1024,710],[962,660],[844,342],[844,390],[568,272],[720,900],[390,844],[320,520]])await fit(...layout);
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.textContent('#motionLabel'),'Défaite');
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.textContent('#motionLabel'),'Provocation');
 await page.tap('#motionPlay');
 await page.waitForFunction(()=>document.getElementById('motionLabel').textContent==='Victoire');
 await page.tap('#motionPlay');
 await page.keyboard.press('Escape');
 await page.setViewportSize({width:1366,height:768});
 assert.equal(await page.evaluate(()=>Object.keys(VeilbreakSigns).length),80);
 for(const fighter of fighters){
  await open(fighter.id);
  await switchTo('cadence');
  assert.equal(await page.textContent('#motionPlay'),'Lecture');
  for(const outfit of fighter.costumes){
   await page.selectOption('#motionLook',outfit.id);
   await ready();
   const frames=await page.locator('#motionFrames button').evaluateAll(nodes=>nodes.map(b=>{
    const c=b.querySelector('canvas'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let visible=0,hash=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){visible++;hash=Math.imul(hash^i^pixels[i-1],16777619)>>>0;}
    return {visible,hash,label:b.ariaLabel};
   }));
   assert.deepEqual(frames.map(f=>f.label),labels);
   assert.ok(frames.every(f=>f.visible>500),outfit.id);
   assert.equal(new Set(frames.map(f=>f.hash)).size,3);
   report.actors[outfit.id]=frames.map(f=>f.visible);
   report.poses+=frames.length;
  }
  await page.keyboard.press('Escape');
 }
 assert.equal(report.poses,240);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{reducedMotion:true}})));
 await open('vb_latch');
 assert.equal(await page.textContent('#motionPlay'),'Lecture');
 await page.keyboard.press('Escape');
 report.profileStopsAutoplay=true;
 assert.equal(await page.evaluate(()=>localStorage.getItem('cqc.veilbreak.outfits.v1')),null);
 assert.deepEqual(report.errors,[]);
 if(write)await writeFile(new URL('attitudes.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 console.log({layouts:report.layouts.length,outfits:Object.keys(report.actors).length,poses:report.poses,errors:report.errors});
}finally{await browser.close();server.close();}
