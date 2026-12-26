/* node galerie-test.mjs /tmp/Retro.html [dossier des captures facultatif] */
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
  let drawings=0,commands=0,rituals=0;
  for(const row of data){
   const ids=new Set();
   for(const s of row.sides){
    s.list.forEach(([n])=>ids.add(Math.abs(n)));
    for(const t of s.tracks)if(t.some(([d])=>!s.list.some(([i])=>i===d)))throw Error(row.name+' · dessin inaccessible');
    if(row.rig)rituals+=s.tracks.length;else commands+=s.tracks.length;
   }
   if(ids.size!==row.drawings.length||(!row.rig&&ids.size!==row.images))throw Error(row.name+' · dessin absent');
   for(const n of ids){
    const i=new Image();i.src=src(row,n);
    await i.decode();
    if(!i.naturalWidth||!i.naturalHeight)throw Error(row.name);
    if(!row.rig)drawings++;
   }
  }
  return {total:data.length,profils:new Set(data.map(r=>r.uid)).size,
   variantes:new Set(data.map(keyOf)).size,ajouts:data.filter(r=>r.new).length,
   ajoutsDeuxRepos:data.filter(r=>r.new&&matches(r,'double')).length,
   animees:data.filter(r=>r.states===6&&r.moves===10).length,dessins:drawings,commandes:commands,rituels:rituals};
 });
 console.log(stats);
 assert.deepEqual(stats,{total:373,profils:373,variantes:373,ajouts:187,
  ajoutsDeuxRepos:1,animees:371,dessins:5510,commandes:7420,rituels:40});
 for(const [state,count] of [['new',187],['prev',186],['base',276],['extra',95],['pair',106],
   ['double',11],['both',95],['rig',2]]){
  await page.selectOption('#level',state);
  assert.equal(await page.evaluate(()=>results.length),count);
 }
 await page.click('#clear');
 let silhouettes=0;
 for(const shape of ['wide','compact','tall']){
  await page.selectOption('#shape',shape);
  const n=await page.evaluate(shape=>results.every(r=>r.shape===shape)?results.length:0,shape);
  assert(n>0);silhouettes+=n;
 }
 assert.equal(silhouettes,373);
 await page.click('#clear');
 await page.fill('#query','oc-retro-archive');
 assert.equal(await page.evaluate(()=>results.length),263);
 const inspected=await page.evaluate(()=>{
  let inspected=0;
  for(const [idx,r] of results.entries())if(r.id==='oc-retro-archive'){
   go(idx);
   if($('#record').dataset.uid!==r.uid||$('#body').getAttribute('src')!==src(r,r.sides[0].poses.idle[0]))throw Error(r.uid);
   inspected++;
  }
  return inspected;
 });
 assert.equal(inspected,263);
 await page.click('#clear');
 await page.fill('#query','Rétro');
 assert.equal(await page.evaluate(()=>results.length),373);
 await page.fill('#query','oc-retro-atelier');
 assert.equal(await page.evaluate(()=>results.length),1);
 assert.equal(await page.getAttribute('.tile','data-uid'),'archive__xof_hospital_1984');
 await page.click('#clear');
 await page.selectOption('#level','pair');
 await page.evaluate(()=>{
  for(const [idx,r] of results.entries()){
   go(idx);
   if($('#pairSet').hidden||$('#pair').children.length!==2)throw Error(r.uid);
   for(const direction of [0,1]){
    const id=r.sides[direction].poses.idle[0];
    const button=$('#pair').children[direction];
    if(id<=0||button.querySelector('img').getAttribute('src')!==src(r,id))throw Error(r.uid+' repos');
    button.click();
    if($('#body').getAttribute('src')!==src(r,id)||$('#body').style.transform)throw Error(r.uid+' reflet');
   }
  }
 });
 await page.click('#clear');
 await page.selectOption('#level','new');
 await page.evaluate(()=>{
  for(const [idx,r] of results.entries()){
   go(idx);
   for(const direction of [0,1]){
    if(direction)$('#face').click();
    for(const k of ['idle','walk','guard','crouch','attack','hit','ko']){
     const button=document.querySelector('[data-pose="'+k+'"]');button.click();
     const reflected=direction===1&&(!matches(r,'double')||k!=='idle');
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
   const details=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('body,header,aside,#board,#layout,#cycle,.transport,#poses,#stats,#record,#pairSet,#pair,#pair button,#strip,#timing,.filters,#grid,.pose,.tile,.info,.bar')].filter(e=>e.offsetWidth&&e.clientWidth+1<e.scrollWidth).map(e=>[e.id||e.className||e.tagName,e.clientWidth,e.scrollWidth]));
   assert.deepEqual(details,[],'Débordement '+width+' '+JSON.stringify(details));
  };
  await page.click('#clear');
  await page.evaluate(()=>window.scrollTo(0,0));
  await check();await snap(width+'-liste');
  await page.click('#next');assert.equal(await page.innerText('#page'),'2 / 19');
  await page.click('#prev');assert.equal(await page.innerText('#page'),'1 / 19');
  await page.fill('#query','introuvablezz');
  assert(await page.isVisible('#empty'));assert(!(await page.isVisible('aside')));
  await page.fill('#query','retro mist');
  await page.selectOption('#episode','THE PHANTOM PAIN');
  await page.selectOption('#profile','core__skull_mist');
  assert.equal(await page.locator('.tile').count(),1);
  await page.click('.tile');await check();
  assert.match(await page.innerText('#costume'),/rétro/i);
  assert.match(await page.innerText('#origin'),/Deux repos/);
  await page.click('#face');assert.match(await page.innerText('#direction'),/direct/);
  await page.click('.pose[data-pose=attack]');assert.match(await page.innerText('#direction'),/reflet/);
  await page.click('#pairTitle');
  assert.equal(await page.locator('#pair button').count(),2);
  await page.click('#pair button[data-side="0"]');assert.match(await page.innerText('#face'),/Droite/);
  await page.click('#pair button[data-side="1"]');assert.match(await page.innerText('#face'),/Gauche/);
  assert.match(await page.innerText('#direction'),/direct/);await check();await snap(width+'-duo');
  await page.click('#pairTitle');
  if(mobile)await page.click('#close');
  await page.click('#clear');
  await page.selectOption('#level','extra');await page.selectOption('#profile','core__quiet');
  await page.fill('#query','quiet retro');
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
  await page.selectOption('#shape','wide');await check();
  assert.equal(await page.locator('#grid.broad').count(),1);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.tile')].every(e=>e.dataset.shape==='wide'&&e.querySelector('.crop').offsetWidth>100)),true);
  await page.click('.tile');await page.click('.pose[data-pose=attack]');await page.click('#face');
  assert.match(await page.innerText('#direction'),/reflet/);await check();await snap(width+'-horizontal');
  const fit=await page.evaluate(()=>{
   const row=results[current],bounds=$('#board').getBoundingClientRect();
   let peak=0,base=0;
   for(const direction of [0,1]){
    if(side!==direction)$('#face').click();
    for(const [id]of row.sides[side].list){
     display(id);
     const rect=$('#trim').getBoundingClientRect();
     const scale=parseFloat($('#body').style.width)/row.drawings[Math.abs(id)-1][0];
     if(!base)base=scale;
     if(Math.abs(base-scale)>.1||rect.left<bounds.left+10||rect.right>bounds.right-10||
         rect.top<bounds.top+44||rect.bottom>bounds.bottom-12)throw Error('Cadrage ou échelle incohérente '+row.uid+' '+id);
     peak=Math.max(peak,rect.width/bounds.width,rect.height/bounds.height);
    }
   }
   return peak;
  });
  assert(fit>.4,'Silhouette horizontale trop petite '+fit);
  if(mobile)await page.click('#close');
  await page.click('#clear');await page.selectOption('#level','rig');
  assert.equal(await page.locator('.tile').count(),2);
  for(const i of [0,1]){
    await page.locator('.tile').nth(i).click();
    await check();
    assert.equal(await page.locator('#poses [data-cue]').count(),10);
    assert.equal(await page.innerText('#direction'),'Rendu du moteur');
    await page.click('#face');
    await page.locator('#poses [data-cue="4"]').click();
    assert.equal(await page.innerText('#play'),'Pause');
    assert.equal(await page.inputValue('#move'),'4');
    await page.click('#play');
    await check();
    if(i===1)await snap(width+'-articulation');
    if(mobile)await page.click('#close');
  }
  assert.deepEqual(errors,[]);console.log(width+' × '+height+' vérifié');
 }
} finally {await browser.close()}
