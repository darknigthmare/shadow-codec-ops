/* node galerie-test.mjs /tmp/Horde.html [dossier des captures facultatif] */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(resolve(process.env.CQC_REPO||process.cwd(),'docs/cqc-reprise/2026-12-12/scale/archive/local-browser.mjs')).href);
const html=await readFile(resolve(process.argv[2]),"utf8"), shots=process.argv[3];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[];
try {
 const page=await browser.newPage({offline:true});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',req=>{if(!req.url().startsWith('data:'))errors.push(req.url())});
 const snap=async suffix=>{if(shots){await page.waitForTimeout(100);await page.screenshot({path:join(shots,'sud-'+suffix+'.jpg'),quality:80})}};
 await page.setContent(html,{timeout:60000});
 assert.deepEqual(errors,[]);
 const stats=await page.evaluate(async()=>{
  let drawings=0,commands=0;
  for(const row of data){
   const ids=new Set();
   for(const s of row.sides){
    s.list.forEach(([n])=>ids.add(Math.abs(n)));
    for(const t of s.tracks)if(t.some(([d])=>!s.list.some(([i])=>i===d)))throw Error(row.name+' · dessin inaccessible');
    commands+=s.tracks.length;
   }
   if(ids.size!==row.images)throw Error(row.name+' · dessin absent');
   for(const n of ids){
    const i=new Image();i.src=src(row,n);
    await i.decode();
    if(!i.naturalWidth||!i.naturalHeight)throw Error(row.name);
    drawings++;
   }
  }
  return {total:data.length,famille:family.length,animees:family.filter(r=>r.states===6&&r.moves===10).length,dessins:drawings,commandes:commands};
 });
 console.log(stats);
 assert.equal(stats.total,375);assert.equal(stats.famille,374);
 assert.equal(stats.animees,374);assert.equal(stats.commandes,7500);
 for(const [state,count] of [['new',190],['family',374],['paint',1]]){
  await page.selectOption('#level',state);
  assert.equal(await page.evaluate(()=>results.length),count);
 }
 await page.click('#clear');
 for(const [width,height]of [[1440,940],[821,760],[390,844],[320,690]]){
  await page.setViewportSize({width,height});
  const mobile=width<=820;
  const check=async()=>{
   const details=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('body,header,aside,#board,#layout,#cycle,.transport,#poses,#stats,#record,#strip,#timing,.filters,#grid,.pose,.tile,.info,.bar')].filter(e=>e.offsetWidth&&e.clientWidth+1<e.scrollWidth).map(e=>[e.id||e.className||e.tagName,e.clientWidth,e.scrollWidth]));
   assert.deepEqual(details,[],'Débordement '+width+' '+JSON.stringify(details));
  };
  await page.click('#clear');
  await page.evaluate(()=>window.scrollTo(0,0));
  await check();await snap(width+'-liste');
  await page.click('#next');assert.equal(await page.innerText('#page'),'2 / 19');
  await page.click('#prev');assert.equal(await page.innerText('#page'),'1 / 19');
  await page.fill('#query','introuvablezz');
  assert(await page.isVisible('#empty'));assert(!(await page.isVisible('aside')));
  await page.fill('#query','captain');
  await page.selectOption('#episode','SURVIVE');
  await page.selectOption('#profile','archive__captain');
  assert.equal(await page.locator('.tile').count(),2);
  await page.click('.tile');await check();
  assert.match(await page.innerText('#costume'),/Maquillage/);
  await page.click('#forward');assert.doesNotMatch(await page.innerText('#costume'),/Maquillage/);
  if(mobile)await page.click('#close');
  await page.click('#clear');
  await page.selectOption('#level','extra');await page.fill('#query','meryl mgs1');
  await page.click('.tile');await page.click('.pose[data-pose=guard]');
  await page.click('#face');assert.match(await page.innerText('#face'),/Gauche/);
  assert.match(await page.innerText('#direction'),/direct/);
  await page.click('.pose[data-pose=attack]');await page.waitForTimeout(100);
  await check();await snap(width+'-fiche');
  const next=await page.innerText('#index');await page.click('#stepForward');
  assert.notEqual(await page.innerText('#index'),next);await page.click('#stepBack');
  assert.equal(await page.innerText('#index'),next);
  await page.click('#slow');await page.selectOption('#move','9');await page.waitForTimeout(160);
  assert.equal(await page.innerText('#play'),'Pause');await page.click('#play');
  assert.equal(await page.innerText('#play'),'Reprendre');
  const paused=await page.locator('#marker').evaluate(e=>e.style.left);assert.notEqual(paused,'0%');
  await page.waitForTimeout(120);assert.equal(await page.locator('#marker').evaluate(e=>e.style.left),paused);
  await page.click('#play');await page.waitForTimeout(150);
  assert.notEqual(await page.locator('#marker').evaluate(e=>e.style.left),paused);
  if(mobile)await page.keyboard.press('Escape');
  await page.click('#clear');await page.selectOption('#level','base');
  await page.click('.tile');await page.click('.pose[data-pose=attack]');await page.click('#face');
  assert.match(await page.innerText('#direction'),/reflet/);await check();
  if(mobile)await page.click('#close');
  assert.deepEqual(errors,[]);console.log(width+' × '+height+' vérifié');
 }
} finally {await browser.close()}
