import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const write=process.argv.includes('--write');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
const report={layouts:[],draws:{},previewClock:process.argv.includes('--realtime')?1:0.25,reduced:false,lateImage:false,keyboardCancel:false,match:null,errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1366,height:764},hasTouch:true,reducedMotion:'no-preference'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.setDefaultTimeout(15000);
 await page.addInitScript(rate=>{
  if(top!==window)return;
  // Give Chromium time to rasterize several frames under CPU contention.
  // Only the top-level preview clock is slowed, never the game or network.
  if(rate!==1){
   const now=performance.now.bind(performance),next=requestAnimationFrame.bind(window);
   Object.defineProperty(performance,'now',{value:()=>now()*rate});
   window.requestAnimationFrame=callback=>next(stamp=>callback(stamp*rate));
  }
  window.poseLog=[];
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...xy){
   const kind=this.canvas.dataset.change;
   if(kind&&image.src){
    const mount=this.canvas.parentElement;
    const target=mount?.querySelector('img')?.id;
    const {a}=this.getTransform();
    window.poseLog.push({target,kind,path:new URL(image.src).pathname.split('/').pop(),
      x:xy[0],sign:Math.sign(a),atlas:/\/(walk|defense)\//.test(image.src)});
   }
   return draw.call(this,image,...xy);
  };
 },report.previewClock);
 const snap=async (name,selector)=>{
  if(write)await page.locator(selector).screenshot({path:join(import.meta.dirname,name+'.jpg'),quality:80});
 };
 const ready=async id=>page.waitForFunction(id=>{
   const img=document.getElementById(id);
   return img.complete&&img.naturalWidth&&img.currentSrc===img.dataset.requested;
 },id);
 const awaitRest=async()=>page.waitForFunction(()=>!document.querySelector('.selection-cels'));
 const observed=async (id,kind,sign=1)=>{
  await ready(id);
  await page.waitForFunction(({id,kind,sign})=>poseLog.some(d=>d.target===id&&d.kind===kind&&d.sign===sign&&d.atlas),{id,kind,sign});
  await awaitRest();
  const draws=await page.evaluate(({id,kind,sign})=>{
   const current=poseLog.filter(d=>d.target===id&&d.kind===kind&&d.sign===sign&&d.atlas);
   return [...new Set(current.map(c=>c.path+'#'+c.x))];
  },{id,kind,sign});
  assert.ok(draws.length);
  report.draws[id+'-'+kind]=draws;
 };
 const fit=async (w,h)=>{
  await page.setViewportSize({width:w,height:h});
  const issues=await page.locator('#agentPicker').evaluate(async el=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const issues=[];
   if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)issues.push('overflow');
   for(const b of el.querySelectorAll('button')){
    const r=b.getBoundingClientRect();
    if(!r.height)continue;
    if(r.width<44||r.height<44||r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight||
       !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(b.id||b.dataset.choice);
   }
   return issues;
  });
  assert.deepEqual(issues,[],w+'×'+h+' · '+issues);
  report.layouts.push([w,h]);
 };
 await page.goto(base+'index.html');
 await page.waitForSelector('#fighterSelect:enabled');
 await ready('heroFighter');
 // Exercise the warm-cache path on CI too. Cold or missing sheets may
 // legitimately arrive after the 485 ms transition. Test those separately.
 await page.evaluate(async()=>{
  const {fighters}=await fetch('/data/veilbreak-content.json').then(r=>r.json());
  const looks=fighters.flatMap(f=>f.costumes);
  const load=async path=>{
   const image=new Image();image.src='/'+path;await image.decode();return {image};
  };
  const choose=ids=>looks.filter(c=>ids.includes(c.id)).map(c=>c.sprite);
  window.warm=[
   await VeilbreakWalk.load(choose(['vb_pale_current_service','vb_latch_service','vb_switchback_service','vb_morrow_6_service','vb_rookglass_service','vb_pale_current_gala']),load),
   await VeilbreakDefense.load(choose(['vb_pale_current_gala','vb_rookglass_chassis']),load)
  ];
  if(warm[0].size!==6||warm[1].size!==2)throw new Error('Preload failed');
 });
 await page.click('[data-pick="vb_pale_current"]');
 await observed('heroFighter','select');
 await page.click('[data-look="vb_pale_current_gala"]');
 await observed('heroFighter','outfit');
 // Reject a native action sheet, then a costume image. In both cases an
 // actual illustration must remain visible and a subsequent click recovers.
 const missing='**/assets/defense/vb_pale_current_chassis.png';
 const failed=page.waitForEvent('requestfailed',{predicate:r=>r.url().endsWith(missing.slice(2))});
 await page.route(missing,r=>r.abort());
 await page.click('[data-look="vb_pale_current_chassis"]');
 await ready('heroFighter');await failed;await awaitRest();
 assert.ok(await page.locator('#heroFighter').evaluate(img=>img.naturalWidth&&getComputedStyle(img).opacity==='1'));
 await page.unroute(missing);
 const badStill='**/assets/costumes/vb_pale_current_revenant.png';
 await page.route(badStill,r=>r.abort());
 await page.click('[data-look="vb_pale_current_revenant"]');
 await page.waitForSelector('#heroFighter.portrait-only');
 await ready('heroFighter');
 await page.unroute(badStill);
 await page.click('[data-look="vb_pale_current_gala"]');
 await ready('heroFighter');await awaitRest();
 assert.ok(await page.locator('#heroFighter').evaluate(img=>!img.classList.contains('portrait-only')&&img.src.endsWith('vb_pale_current_gala.png')));
 report.missingArtRecovered=true;
 await page.check('#duoToggle');
 await page.selectOption('#reserveSelect','vb_morrow_6');
 await page.tap('#lookLead');
 await ready('heroFighter');
 await page.tap('#swapTeam');
 await observed('heroFighter','swap');
 assert.equal(await page.inputValue('#fighterSelect'),'vb_morrow_6');
 assert.equal(await page.inputValue('#reserveSelect'),'vb_pale_current');
 // A late response cannot restore an older costume or interrupt a new choice.
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const delayed='**/costumes/vb_morrow_6_gala.png';
 await page.route(delayed,async route=>{await gate;await route.continue();});
 await page.tap('[data-look="vb_morrow_6_gala"]');
 await page.waitForTimeout(120);
 assert.ok(await page.locator('#heroFighter').evaluate(img=>img.naturalWidth&&img.style.visibility==='visible'&&img.currentSrc!==img.dataset.requested));
 await page.tap('[data-look="vb_morrow_6_retro"]');
 await ready('heroFighter');release();
 await awaitRest();
 await page.unroute(delayed);
 assert.match(await page.locator('#heroFighter').getAttribute('src'),/vb_morrow_6_retro\.png$/);
 report.lateImage=true;
 await page.click('#versusMode');
 await ready('previewLead');await ready('previewRival');
 await page.selectOption('#controlSelect','local');
 await page.tap('#pickLead');
 for(const size of [[1366,764],[320,520],[390,844],[568,272],[844,342]])await fit(...size);
 await snap('crew-landscape','#agentPicker');
 await page.keyboard.press('Home');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'pickLead');
 assert.equal(await page.inputValue('#fighterSelect'),'vb_morrow_6');
 report.keyboardCancel=true;
 await page.setViewportSize({width:1366,height:764});
 await page.focus('#pickLead');await page.keyboard.press('Enter');
 await page.click('#pickSwap');await page.click('#pickApply');
 await observed('previewLead','swap');
 assert.equal(await page.inputValue('#matchLeadOutfit'),'vb_pale_current_gala');
 await page.tap('#pickRival');
 await page.tap('[data-choice="vb_switchback"]');
 await page.tap('#pickReserve');
 await page.tap('[data-choice="vb_rookglass"]');
 await snap('crew','#agentPicker');
 await page.tap('#pickApply');
 await observed('previewRival','select',-1);
 await page.tap('#pickRival');await page.tap('#pickSwap');await page.tap('#pickApply');
 await observed('previewRival','swap',-1);
 await page.selectOption('#matchRivalOutfit','vb_rookglass_chassis');
 await observed('previewRival','outfit',-1);
 await snap('duo','#setupDialog');
 await page.setViewportSize({width:320,height:520});
 await snap('duo-mobile','#setupDialog');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>poseLog.length=0);
 await page.selectOption('#matchLeadOutfit','vb_pale_current_retro');
 await ready('previewLead');
 await page.tap('#pickRival');await page.tap('#pickSwap');await page.tap('#pickApply');
 await ready('previewRival');
 await page.waitForTimeout(250);
 assert.equal(await page.evaluate(()=>poseLog.length),0);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{reducedMotion:true}})));
 await page.selectOption('#matchRivalOutfit','vb_switchback_gala');
 await ready('previewRival');await page.waitForTimeout(150);
 assert.equal(await page.evaluate(()=>poseLog.length),0);
 report.reduced=true;
 await page.setViewportSize({width:1366,height:764});
 await page.tap('#launchFree');await page.locator('#battleLoading').waitFor({state:'hidden',timeout:45000});
 const state=await page.frameLocator('#battleFrame').locator('#arena').evaluate(()=>VeilbreakBattle.snapshot());
 assert.deepEqual(state.errors,[]);
 const {opponentId,opponentReserveId,fighterId,reserveId,outfits}=state.config;
 assert.deepEqual([fighterId,reserveId,opponentId,opponentReserveId],['vb_pale_current','vb_morrow_6','vb_switchback','vb_rookglass']);
 assert.deepEqual(outfits,{fighterId:'vb_pale_current_retro',reserveId:'vb_morrow_6_retro',opponentId:'vb_switchback_gala',opponentReserveId:'vb_rookglass_chassis'});
 report.match={fighterId,reserveId,opponentId,opponentReserveId,outfits};
 assert.deepEqual(report.errors,[]);
 if(write)await writeFile(new URL('checks.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 console.log(report);
}finally{await browser.close();server.close();}
