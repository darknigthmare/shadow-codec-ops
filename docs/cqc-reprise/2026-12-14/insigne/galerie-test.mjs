/* node galerie-test.mjs /tmp/Insigne.html [dossier des captures facultatif] */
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
  return {total:data.length,profils:new Set(data.map(r=>r.uid)).size,
   variantes:new Set(data.map(keyOf)).size,ajouts:data.filter(r=>r.new).length,
   ajoutsGauche:data.filter(r=>r.new&&matches(r,'left')).length,
   ajoutsDeuxRepos:data.filter(r=>r.new&&matches(r,'double')).length,
   animees:data.filter(r=>r.states===6&&r.moves===10).length,dessins:drawings,commandes:commands};
 });
 console.log(stats);
 assert.deepEqual(stats,{total:415,profils:80,variantes:415,ajouts:202,ajoutsGauche:3,
  ajoutsDeuxRepos:21,animees:415,dessins:4758,commandes:8300});
 for(const [state,count] of [['new',202],['prev',213],['base',336],['extra',79],
   ['double',44],['left',5],['both',73]]){
  await page.selectOption('#level',state);
  assert.equal(await page.evaluate(()=>results.length),count);
 }
 await page.click('#clear');
 await page.fill('#query','official--original-archives');
 const duplicates=page.locator('.tile[data-variant="official--original-archives"]');
 assert.equal(await duplicates.count(),5);
 for(const tile of await duplicates.all()){
  await tile.click();assert.equal(await page.getAttribute('#record','data-uid'),await tile.getAttribute('data-uid'));
  assert.equal(await page.getAttribute('#record','data-variant'),'official--original-archives');
 }
 const inspected=await page.evaluate(()=>{
  let inspected=0;
  for(const [idx,r] of results.entries())if(r.id==='official--original-archives'){
   go(idx);
   if($('#record').dataset.uid!==r.uid||$('#body').getAttribute('src')!==src(r,r.sides[0].poses.idle[0]))throw Error(r.uid);
   inspected++;
  }
  return inspected;
 });
 assert.equal(inspected,5);
 await page.click('#clear');
 await page.selectOption('#level','new');
 await page.evaluate(()=>{
  for(const [idx,r] of results.entries()){
   go(idx);
   for(const direction of [0,1]){
    if(direction)$('#face').click();
    for(const k of ['idle','walk','guard','crouch','attack','hit','ko']){
     const button=document.querySelector('[data-pose="'+k+'"]');button.click();
     const reflected=matches(r,'left')?direction===0:direction===1&&(!matches(r,'double')||k!=='idle');
     if($('#direction').textContent!==(reflected?'Vue en reflet':'Dessin direct')||
        Boolean($('#body').style.transform)!==reflected||
        $('#body').getAttribute('src')!==src(r,r.sides[direction].poses[k][0]))throw Error(r.uid+' '+r.id+' '+k);
    }
   }
  }
 });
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
  await page.click('#next');assert.equal(await page.innerText('#page'),'2 / 21');
  await page.click('#prev');assert.equal(await page.innerText('#page'),'1 / 21');
  await page.fill('#query','introuvablezz');
  assert(await page.isVisible('#empty'));assert(!(await page.isVisible('aside')));
  await page.fill('#query','auscam');
  await page.selectOption('#episode','PEACE WALKER');
  await page.selectOption('#profile','core__snake_pw');
  assert.equal(await page.locator('.tile').count(),1);
  await page.click('.tile');await check();
  assert.match(await page.innerText('#costume'),/Auscam/i);
  assert.match(await page.innerText('#origin'),/Deux repos/);
  await page.click('#face');assert.match(await page.innerText('#direction'),/direct/);
  await page.click('.pose[data-pose=attack]');assert.match(await page.innerText('#direction'),/reflet/);
  if(mobile)await page.click('#close');
  await page.fill('#query','');
  assert.equal(await page.evaluate(()=>results.length),35);
  await page.click('.tile');
  assert.equal(await page.locator('#variant option').count(),35);
  await page.selectOption('#variant',JSON.stringify(['core__snake_pw','pw-jungle-fatigues-auscam']));
  assert.equal(await page.getAttribute('#record','data-variant'),'pw-jungle-fatigues-auscam');
  await page.click('#forward');assert.doesNotMatch(await page.innerText('#costume'),/Auscam/);
  if(mobile)await page.click('#close');
  await page.click('#clear');
  await page.selectOption('#level','extra');await page.selectOption('#profile','core__raiden');
  await page.fill('#query','armure blanche');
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
  await page.click('#clear');await page.selectOption('#level','new');
  await page.fill('#query','eclaireur casquette de patrouille');
  await page.click('.tile[data-uid="archive__dd_mgo3"][data-variant="official--patrol-cap"]');
  assert.match(await page.innerText('#direction'),/reflet/);
  await page.click('.pose[data-pose=attack]');await page.click('#face');
  assert.match(await page.innerText('#direction'),/direct/);await check();
  if(mobile)await page.click('#close');
  await page.click('#clear');await page.selectOption('#level','new');
  await page.fill('#query','official--pre-transformation');
  await page.click('.tile');await page.click('.pose[data-pose=attack]');await page.click('#face');
  assert.match(await page.innerText('#direction'),/reflet/);await check();
  if(mobile)await page.click('#close');
  assert.deepEqual(errors,[]);console.log(width+' × '+height+' vérifié');
 }
} finally {await browser.close()}
