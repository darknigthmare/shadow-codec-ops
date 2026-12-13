// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/story/navigation.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/modules/chronicles-v056.html';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const click=selector=>page.click(selector);
  const count=async()=>Number((await page.textContent('#count')).split('/')[0]);
  const checkpoint=()=>page.evaluate(()=>CQC56.snapshot().profile.active);
  const selected=()=>page.getAttribute('.fighter.active','data-uid');
  // Isolate the launch/ready/pause handshake. No gameplay or save flags in the game are replaced.
  await page.route('**/unified-versus-v055.html?embed=story55',route=>route.fulfill({
    contentType:'text/html',
    body:`<!doctype html><script>
      window.__CQC055Versus={fighters:parent.CQC56.data.fighters};
      addEventListener('message',({data:d})=>{
        if(d.type==='cqc55.ping')parent.postMessage({type:'cqc55.ready',version:'0.55'},location.origin);
        if(d.type==='cqc55.start')parent.postMessage({type:'cqc55.started',token:d.token},location.origin);
      });
    </script>`
  }));
  await page.goto(url+'?uid=core__amanda_pw');
  await page.waitForFunction(()=>!!window.CQC56);
  assert.equal(await selected(),'core__amanda_pw');
  const total=await count();
  await page.fill('#search','phantom pain');
  const matches=await count();
  assert(matches>=26);
  const first=await selected();
  await click('#nextPage');
  assert.notEqual(await selected(),first);
  assert.equal(await selected(),await page.getAttribute('.fighter','data-uid'));
  await page.fill('#search','zzz-aucun-récit-zzz');
  assert.equal(await count(),0);
  assert(await page.isDisabled('#beginBtn'));
  await page.evaluate(()=>CQC56.begin());
  assert.equal(await checkpoint(),null);
  await click('#clearFilters');
  assert.equal(await count(),total);
  await page.selectOption('#filter','simulation');
  const sims=await count();
  await page.selectOption('#filter','individual');
  assert.equal(await count()+sims,total);
  await page.selectOption('#filter','favorites');
  assert.equal(await count(),0);
  await click('#clearFilters');
  await page.evaluate(()=>CQC56.select('core__amanda_pw'));
  await click('#beginBtn');
  await click('#nextBtn');
  const start=await checkpoint();
  assert.equal(start.page,1);
  await click('#illustrationBtn');
  await page.keyboard.press('ArrowRight');
  assert(await page.isDisabled('#artNext'));
  await page.keyboard.press('ArrowLeft');
  await click('#artPrev');
  assert(await page.isDisabled('#artPrev'));
  await click('#modalActions button');
  assert.deepEqual(await checkpoint(),start);

  await click('#galleryBtn');
  const amanda='.gallery-card[data-uid="core__amanda_pw"]';
  const ending=amanda+' [data-phase=outro]';
  assert(await page.isDisabled(ending));
  await page.locator(ending).evaluate(b=>b.onclick());
  assert.equal(await page.evaluate(()=>CQC56.snapshot().screen),'gallery');
  await click('#galleryBack');
  assert.equal(await page.evaluate(()=>CQC56.snapshot().screen),'scene');
  assert.deepEqual(await checkpoint(),start);
  await click('#exitBtn');
  await page.selectOption('#filter','new');
  assert.equal(await count(),total-1);
  assert.match(await page.textContent('#resumeBtn'),/AMANDA.*Prologue/);
  await click('#resumeBtn');
  await click('#skipBtn');
  assert.equal((await checkpoint()).phase,'pre');
  await page.evaluate(()=>{
    document.querySelector('#nextBtn').click();
    CQC56.showGallery();
  });
  assert(await page.isDisabled('#galleryBtn'));
  await page.waitForFunction(()=>CQC56.snapshot().pending?.started);
  const fighting=await checkpoint();
  assert.equal(fighting.phase,'fight');
  await page.evaluate(()=>{CQC56.showGallery();document.querySelector('#galleryBtn').click()});
  await click('#pauseBtn');
  await page.evaluate(()=>CQC56.showGallery());
  assert.deepEqual(await checkpoint(),fighting);
  assert.equal(await page.evaluate(()=>CQC56.snapshot().screen),'fight');
  await click('#modalActions button:first-child');
  await click('#quitBtn');
  await click('#modalActions button:last-child');
  assert.equal((await checkpoint()).phase,'pre');
  assert(await page.isEnabled('#galleryBtn'));

  // Create a local fixture through the core state machine, including a legitimate eight-duel unlock.
  const unlocked=await page.evaluate(()=>{
    const {data:d,core:c}=CQC56;
    let p=c.fresh(d);
    const uid=d.fighters[0].uid;
    p=c.begin(d,p,uid);
    while(!p.unlocked.length){
      const a=p.active;
      p=a.phase==='fight'?c.result(d,p,{winner:uid,loser:d.stories[uid].route[a.index].opponent}):c.next(d,p);
    }
    for(const f of d.fighters.slice(1,23))p=c.begin(d,p,f.uid);
    CQC56.importText(c.envelope(d,p,100));
    return uid;
  });
  const saved=await checkpoint();
  await click('#galleryBtn');
  await page.selectOption('#galleryMode','won');
  await click('.gallery-card[data-uid="'+unlocked+'"] [data-phase=outro]');
  await click('#illustrationBtn');
  assert.match(await page.textContent('.art-viewer p'),/Épilogue/);
  await click('#artNext');
  await click('#modalActions button');
  assert.equal(await page.evaluate(()=>CQC56.snapshot().replay.page),0);
  await click('#skipBtn');
  await page.selectOption('#galleryMode','seen');
  const last=page.locator('.gallery-card [data-phase=intro]').last();
  await last.scrollIntoViewIfNeeded();
  const top=await page.locator('#gallery').evaluate(el=>el.scrollTop);
  assert(top>0);
  await last.click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#gallery').evaluate(el=>el.scrollTop),top);
  assert(await last.evaluate(el=>el===document.activeElement));
  assert.deepEqual(await checkpoint(),saved);
  await page.selectOption('#galleryMode','art');
  await page.fill('#gallerySearch','mer');
  const found=await page.locator('.location-card').count();
  assert(found>1);
  await page.locator('.location-card').first().click();
  assert.equal(await page.textContent('#artPosition'),'1 / '+found);
  await click('#artNext');
  assert.equal(await page.textContent('#modalTitle'),await page.locator('.location-card').nth(1).textContent());
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>{
      const el=document.querySelector('#modal');
      return el.scrollWidth<=el.clientWidth+1;
    }),'illustration overflow '+width);
  }
  await click('#modalActions button');
  await click('#galleryBack');
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    assert(await page.evaluate(()=>['#menu','.hero-content','#roster'].every(s=>{
      const el=document.querySelector(s);
      return el.scrollWidth<=el.clientWidth+1;
    })),'menu overflow '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('Navigation validée.',{total,sims,matches,filteredLocations:found});
}finally{
  await browser?.close();
  server.close();
}
