import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const fallback=process.argv.includes('--fallback'),write=process.argv.includes('--write');
const jumps=fallback?['Montée','Sommet','Réception']:['Flexion','Montée','Sommet','Descente','Réception'];
const sprint=['Flexion','Sprint','Reprise'];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const report={fallback,layouts:[],actors:{},poses:0,errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.setDefaultTimeout(14000);
 if(fallback)await page.route('**/assets/impulse/*.png',r=>r.abort());
 await page.goto(base+'/originals/veilbreak/index.html');
 report.sha256={};
 for(const name of ['motion-room.js','motion-room.css']){
  const res=await fetch(base+'/originals/veilbreak/'+name);
  assert.ok(res.ok);
  report.sha256[name]=createHash('sha256').update(new Uint8Array(await res.arrayBuffer())).digest('hex');
 }
 const {fighters}=await page.evaluate(()=>fetch('/data/veilbreak-content.json').then(res=>res.json()));
 const ready=()=>page.locator('#motionApply:enabled').waitFor();
 const switchTo=async mode=>{await page.tap('[data-motion="'+mode+'"]');await ready();};
 const open=async id=>{
  await page.click('[data-pick="'+id+'"]');
  await page.tap('#motionOpen');await ready();
 };
 const fit=async(width,height,mode)=>{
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
   if(el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight)issues.push(['overflow',el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
   const label=document.getElementById('motionLabel');
   if(['Sommet','Sprint','Victoire'].includes(label.textContent)&&!label.offsetHeight&&
     !getComputedStyle(document.getElementById('motionScene'),'::after').content.includes(label.textContent))issues.push('caption');
   return issues;
  });
  assert.deepEqual(result,[],width+'×'+height+' '+mode+' '+JSON.stringify(result));
  report.layouts.push([width,height,mode]);
  const capture=mode==='jump'?[1366,568,390,320]:mode==='sprint'?[1366,320]:[];
  if(write&&!fallback&&capture.includes(width)&&height!==480)
   await page.locator('#motionRoom').screenshot({path:join(import.meta.dirname,mode+'-'+width+'.jpg'),quality:80});
 };
 const layouts=[[1366,768],[1024,710],[962,660],[844,342],[844,390],[568,272],[720,900],[390,844],[360,650],[320,480],[320,520]];
 await open('vb_switchback');
 for(const layout of layouts)await fit(...layout,'walk');
 await switchTo('jump');
 await page.keyboard.press('ArrowRight');
 if(!fallback)await page.keyboard.press('ArrowRight');
 assert.equal(await page.textContent('#motionLabel'),'Sommet');
 for(const layout of layouts)await fit(...layout,'jump');
 if(!fallback){
  await switchTo('sprint');
  assert.equal(await page.textContent('#motionLabel'),'Sprint');
  for(const layout of layouts)await fit(...layout,'sprint');
 }else{
  await page.tap('[data-motion="sprint"]');
  await page.getByText('Mouvement indisponible.',{exact:false}).waitFor();
  assert.ok(await page.locator('#motionApply').isDisabled());
 }
 await switchTo('cadence');
 await page.tap('#motionStep');
 assert.equal(await page.textContent('#motionLabel'),'Victoire');
 for(const layout of layouts)await fit(...layout,'cadence');
 await page.keyboard.press('Escape');
 await page.setViewportSize({width:1366,height:768});
 assert.equal(await page.evaluate(()=>Object.keys(VeilbreakElevation).length),80);
 if(!fallback)assert.equal(await page.evaluate(()=>Object.keys(VeilbreakImpulse).length),80);
 const inspect=async(fighter,slot,labels)=>{
  await switchTo(slot);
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
   assert.equal(new Set(frames.map(f=>f.hash)).size,labels.length);
   (report.actors[outfit.id]??={})[slot]=frames.map(f=>f.visible);
   report.poses+=frames.length;
  }
 };
 for(const fighter of fighters){
  await open(fighter.id);
  await inspect(fighter,'jump',jumps);
  if(!fallback)await inspect(fighter,'sprint',sprint);
  await page.keyboard.press('Escape');
 }
 assert.equal(report.poses,fallback?240:640);
 assert.equal(await page.evaluate(()=>localStorage.getItem('cqc.veilbreak.outfits.v1')),null);
 // Use the real room button, rendering code and drawings, then drive exactly
 // one 40-tick cycle. Sampling remains independent of the host's refresh rate.
 await open('vb_switchback');
 await switchTo('jump');
 const samples=await page.evaluate(()=>{
  const byId=id=>document.getElementById(id);
  const c=byId('motionCanvas'),ctx=c.getContext('2d'),draw=ctx.drawImage;
  const next=window.requestAnimationFrame;
  let frame,current;
  const out=[];
  try{
   ctx.drawImage=function(img,x,y,w,h,dx,dy,dw,dh){
    const tr=this.getTransform();
    current={x,y,w,h,ratio:dw*h/(dh*w),top:dy+tr.f,bottom:dy+tr.f+dh,left:dx+tr.e,right:dx+tr.e+dw};
    return draw.apply(this,arguments);
   };
   window.requestAnimationFrame=fn=>{frame=fn;return 0;};
   byId('motionFrames').lastElementChild.click();
   byId('motionFrames').firstElementChild.click();
   byId('motionPlay').click();
   for(let i=0;i<41;i++){
    frame(1000+i*1000/60+(i?0.1:0));
    out.push({...current,label:byId('motionLabel').textContent});
   }
   byId('motionPlay').click();
  }finally{window.requestAnimationFrame=next;ctx.drawImage=draw;}
  return out;
 });
 const recipe=await page.evaluate(()=>{
  const key='originals/veilbreak/assets/fighters/vb_switchback.png';
  return {rise:VeilbreakElevation[key][4],extra:VeilbreakImpulse?.[key]?.[4]};
 });
 const byLabel={'Montée':recipe.rise[0],Sommet:recipe.rise[1],'Réception':recipe.rise[2],Flexion:recipe.extra?.[1],Descente:recipe.extra?.[0]};
 const expected=t=>t<3&&!fallback?'Flexion':t<13?'Montée':t<22?'Sommet':t<34?(fallback?'Montée':'Descente'):t<38||fallback?'Réception':'Flexion';
 const scale=(samples[0].bottom-samples[0].top)/byLabel[samples[0].label][5];
 let maxDeviation=0;
 for(const [index,s] of samples.entries()){
  const t=(index+(fallback?7:0))%40;
  assert.equal(s.label,expected(t),String(t));
  const rect=byLabel[s.label];
  assert.deepEqual([s.x,s.y,s.w,s.h],rect.slice(0,4));
  assert.ok(Math.abs(s.ratio-1)<.00001&&s.top>0&&s.bottom<=1300&&s.left>0&&s.right<1152);
  const tuck=['Montée','Sommet','Descente'].includes(s.label)?Math.max(0,.945-rect[5]):0;
  const y=Math.max(0,12.6*t-.36*t*(t+1))/170;
  maxDeviation=Math.max(maxDeviation,Math.abs(s.bottom-(1300*.95-scale*(tuck+y))));
 }
 assert.ok(maxDeviation<.01,String(maxDeviation));
 assert.deepEqual(samples[0],samples.at(-1));
 report.cycle={ticks:40,hz:60,maxDeviation,feet:samples.map(s=>Math.round(s.bottom*100)/100)};
 assert.deepEqual(report.errors,[]);
 if(write)await writeFile(new URL(fallback?'fallback.json':'checks.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 console.log({layouts:report.layouts.length,outfits:Object.keys(report.actors).length,poses:report.poses,maxDeviation,errors:report.errors});
}finally{await browser.close();server.close();}
