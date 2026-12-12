import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
const root=path.resolve(process.env.CQC_TEST_DIST==='1'?'dist':'public');
const dest=process.argv.includes('--write')?import.meta.dirname:await fs.mkdtemp(path.join(os.tmpdir(),'vb-guide-'));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined});
const origin='http://localhost',errors=[],layouts=[];
const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
const snap=()=>page.evaluate(()=>VeilbreakBattle.snapshot());
page.setDefaultTimeout(15000);
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',async r=>{
  const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
  try{await r.fulfill({path:file});}catch(e){errors.push([url.pathname,e.code]);await r.abort();}
});
const shot=name=>page.screenshot({path:path.join(dest,name+'.jpg'),quality:90});
try {
 const go=async q=>{
  await page.goto(origin+'/cqc/originals/veilbreak/battle.html?mode=training&'+q);
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='fight');
 };
 await go('fighterId=vb_latch&opponentId=vb_breakwater');
 await page.click('#pauseButton');
 const pauseFrame=(await snap()).frame;
 for(const [width,height] of [[1366,768],[844,390],[568,320],[390,844],[320,568]]){
  await page.setViewportSize({width,height});
  await page.locator('#techniquesButton').tap();
  assert.equal(await page.locator('#moveList section > div').count(),20);
  assert.equal(await page.locator('#moveList section h3').nth(1).textContent(),'J2 / BREAKWATER');
  await page.locator('#moveList summary').first().tap();
  assert.equal(await page.locator('.guide-time').first().isVisible(),true);
  const layout=await page.evaluate(()=>{
   const dlg=document.getElementById('battleDialog');
   return {width:innerWidth,height:innerHeight,horizontalOverflow:dlg.scrollWidth-dlg.clientWidth,
    columns:getComputedStyle(document.getElementById('moveList')).gridTemplateColumns.split(' ').length,
    visiblePortraits:[...document.querySelectorAll('#guideFaces img')].filter(img=>img.complete&&img.naturalWidth&&!img.hidden).length};
  });
  assert.equal(layout.columns,width>520?2:1);
  assert.ok(layout.horizontalOverflow<=1,JSON.stringify(layout));
  assert.equal(layout.visiblePortraits,2);
  layouts.push(layout);
  if(width===1366||width===390)await shot('guide-'+width);
  await page.locator('[data-page="finishers"]').tap();
  assert.equal(await page.locator('.guide-ending').count(),6);
  await page.locator('[data-page="help"]').tap();
  assert.ok(await page.locator('#helpContent').isVisible());
  await page.keyboard.press('Escape');
  assert.equal((await snap()).dialog,'pause');
  await page.waitForFunction(()=>[...document.querySelectorAll('#guideFaces img')].every(i=>i.naturalWidth>0));
  if(width===1366||width===320)await shot('pause-'+width);
 }
 assert.equal((await snap()).frame,pauseFrame);
 await page.setViewportSize({width:1366,height:768});
 await page.click('#techniquesButton');
 for(const [option,label] of [['pad','A'],['touch','Léger'],['keys','J']]){
  await page.selectOption('#guideLayout',option);
  assert.equal(await page.locator('#moveList kbd').first().textContent(),label);
 }
 await page.locator('#moveList summary').first().click();
 await page.locator('.guide-pin').first().click();
 await page.click('#resumeButton');
 await page.keyboard.press('j');
 await page.waitForFunction(()=>document.querySelector('#practiceMark').textContent.endsWith('× 1'));
 await page.click('#pauseButton');
 await page.click('#resumeButton');
 await page.waitForFunction(()=>VeilbreakBattle.snapshot().frame>150);
 assert.match(await page.textContent('#practiceMark'),/× 1$/);
 await shot('practice');
 await go('opponentId=vb_boss_custodian_k8');
 assert.equal(await page.locator('#practiceMark').isVisible(),false);
 await page.click('#pauseButton');
 await page.click('#finishersButton');
 assert.equal(await page.locator('.guide-ending').count(),3);
 assert.equal(await page.locator('.guide-unavailable').count(),1);
 assert.match(await page.locator('.guide-ending small').first().textContent(),/alimentation/);
 await shot('neutralisations');
 assert.deepEqual(errors,[]);
 console.log('Guide · 5 formats, 20 techniques, 3 modes de saisie, repère dojo, variantes humaines et machines');
 await fs.writeFile(path.join(dest,'probe.json'),JSON.stringify({
  browser:browser.version(),layouts,errors,pauseFrame,checks:['20 techniques','2 × 3 fiches entre agents','3 variantes contre machine','clavier, manette et tactile','repère actif au premier geste validé','aucun doublon de reprise','pause sans dérive']
 },null,2)+'\n');
}finally{await browser.close();}
