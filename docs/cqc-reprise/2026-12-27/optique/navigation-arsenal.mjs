import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const cap=process.env.CQC_CAPTURE;
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/modules/arsenal-files-v044.html';
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],sizes=[],times=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',res=>{if(res.status()>=400&&res.url().includes('/cqc/'))errors.push([res.status(),res.url()]);});
 await p.route(/^https:/,route=>route.abort());
 await p.goto(url,{waitUntil:'domcontentloaded'});
 const click=sel=>p.locator(sel).click();
 const ready=id=>p.waitForFunction(id=>{
  const label=document.getElementById('preview').getAttribute('aria-label');
  const def=window.__CQC044Arsenal?.data.machines.find(m=>m.id===id);
  return def&&!document.querySelector('.scope[data-load]')&&label.endsWith('· '+def.name)&&
   document.querySelector('#grid .selected')?.dataset.machine===id;
 },id,{timeout:25000});
 const state=()=>p.evaluate(()=>__CQC044Arsenal.profile());
 const playing=(id,mode='combat')=>p.waitForFunction(({id,mode})=>{
  const s=window.__CQC044Arsenal?.getState();
  return s?.def.id===id&&s.mode===mode&&s.tick>0;
 },{id,mode},{timeout:40000});
 const shot=async label=>{
  if(cap&&process.argv.includes('--captures'))
   await p.screenshot({path:join(cap,'arsenal-'+label+'.jpg'),quality:83,fullPage:true});
 };
 await ready('rex');
 await p.waitForFunction(()=>document.querySelectorAll('#grid [data-painted]').length===35);
 const summary=await p.evaluate(()=>{
  const {machines,campaigns}=__CQC044Arsenal.data;
  const ids=machines.map(d=>d.id);
  const pictures=[...document.querySelectorAll('#grid canvas')].map(canvas=>{
   const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   let ink=0;
   for(let i=3;i<bytes.length;i+=4)if(bytes[i]>80)ink++;
   return {id:canvas.dataset.painted,ink};
  });
  return {pictures,ids,missing:ids.filter(id=>!campaigns.some(c=>c.route.includes(id))),routes:campaigns.length};
 });
 assert.deepEqual(summary.missing,[]);
 assert.equal(summary.routes,16);
 assert.deepEqual(summary.pictures.map(p=>p.id),summary.ids);
 assert.deepEqual(summary.pictures.filter(p=>p.ink<800),[]);
 await shot('bureau');
 for(const [width,height]of [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],
  [844,390],[740,375],[390,844],[360,740],[320,568]]){
  await p.setViewportSize({width,height});
  const data=await p.evaluate(async()=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const rect=q=>document.querySelector(q).getBoundingClientRect();
   return {width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,
    bottom:Math.ceil(Math.max(rect('#practice').bottom,rect('#launch').bottom)),
    top:Math.floor(rect('#launch').top)};
  });
  assert.equal(data.width,data.page);
  assert.ok(data.bottom<=height&&data.top>0,JSON.stringify(data));
  sizes.push(data);
  if(width===390||width===844)await shot(width);
 }
 await p.setViewportSize({width:1366,height:768});
 // Flood the selector and let only the last request publish its image.
 await p.evaluate(()=>{for(const card of document.querySelectorAll('#grid .card'))card.click();});
 await ready(summary.ids.at(-1));
 const selected=async id=>{
  const t=Date.now();
  await p.locator('[data-machine="'+id+'"]').evaluate(b=>b.click());
  await ready(id);
  times.push({id,ms:Date.now()-t});
 };
 for(const id of summary.ids)await selected(id);
 console.log('Selected',times.length,'machines in',sizes.length,'viewports');
 await p.locator('#episode').selectOption('MGS2');
 const filtered=await p.locator('#grid .card').evaluateAll(list=>list.map(b=>b.dataset.machine));
 assert.deepEqual(filtered,['harrier','raymass','arsenal_gear','ray_mgs2_prototype']);
 await ready('harrier');
 await p.locator('#episode').selectOption('MGS4');
 await selected('mk2');
 const initial=await state();
 await click('#practice');await playing('mk2','practice');
 await p.keyboard.down('ArrowLeft');
 await p.waitForFunction(()=>__CQC044Arsenal.getState().player.x<290);
 await p.keyboard.up('ArrowLeft');
 await p.keyboard.press('Escape');
 await p.waitForFunction(()=>__CQC044Arsenal.getState().paused);
 await click('#resume');await p.waitForFunction(()=>!__CQC044Arsenal.getState().paused);
 await click('#leave');
 assert.deepEqual(await state(),initial);
 await click('[data-tab="routes"]');
 await p.waitForFunction(()=>document.querySelectorAll('#routes [data-painted]').length===16);
 await shot('parcours');
 await click('[data-route="alternate_frames"]');
 const campaign=['peacewalker_biped','rex_tts','ray_mgs2_prototype'];
 for(const [i,id]of campaign.entries()){
  await playing(id);
  const win=await p.evaluate(()=>{
   const {engine:E,getState}=__CQC044Arsenal;
   const s=getState();
   // Only the normal input path damages a subsystem. No record or HP writes.
   while(s.status==='fight'){
    const a=s.player,t=s.hp.findIndex((hp,j)=>hp>0&&E.isUnlocked(s,j));
    const jump=s.events.some(e=>e.kind==='stomp'&&e.warn-e.age<12&&e.warn-e.age>=6&&Math.abs(e.x-a.x)<e.w/2);
    const action=!a.parryCd&&s.bullets.some(b=>b.owner==='enemy'&&Math.hypot(b.x-a.x,b.y-a.y+78)<83);
    E.step(s,{fire:t>=0,heavy:a.rockets>0,target:t,action,jump,reload:!a.ammo&&!a.rockets&&!a.reload,ration:a.hp<=7500&&a.rations>0});
   }
   return {id:s.def.id,won:s.won,hp:s.player.hp,ticks:s.tick};
  });
  console.log('Route',win);
  assert.ok(win.won,id);
  await p.waitForSelector('#result:not(.hidden)');
  const profile=await state();
  assert.equal(profile.records[id]?.wins,1);
  if(i===campaign.length-1){
   assert.equal(profile.checkpoint,null);
   assert.equal(profile.campaignWins.alternate_frames,1);
   await click('#resultMenu');
  }else{
   assert.equal(profile.checkpoint?.id,campaign[i+1]);
   assert.equal(profile.checkpoint.route.index,i+1);
   if(i===0){
    await p.reload({waitUntil:'domcontentloaded'});
    await click('#continue');
   }else await click('#next');
  }
 }
 await click('[data-tab="records"]');
 assert.equal(await p.locator('#records tr').count(),35);
 await click('[data-tab="machines"]');
 await p.locator('#unbeaten').check();
 assert.equal(await p.locator('#grid .card').count(),32);
 await p.locator('#episode').selectOption('THE TWIN SNAKES');
 await click('#emptyGrid button');
 assert.equal(await p.locator('#grid .card').count(),1);
 await ready('rex_tts');
 assert.deepEqual(errors,[]);
 console.log('Verified',summary.routes,'routes and one three-stage campaign with reload');
 if(cap)await writeFile(join(cap,'navigation-arsenal.json'),JSON.stringify({summary,sizes,times,errors},null,2)+'\n');
}finally{await browser.close();server.close();}
