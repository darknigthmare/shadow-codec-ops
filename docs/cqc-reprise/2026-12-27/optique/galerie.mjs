// Browse the paintings without selecting a combatant or preloading their whole wardrobe.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[],dir=process.env.CQC_CAPTURE;
try{
  const p=await b.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(75000);
  let outage=true;
  await p.route(/^https:/,r=>outage?r.abort():pinned(r));
  await p.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await p.click('#tenue-open');
  const capture=async name=>{if(dir)await p.screenshot({path:join(dir,name+'.jpg'),quality:90});};
  const cards=p.locator('#tenue-wall button');
  async function check(n){
    await p.waitForFunction(n=>{
      const list=[...document.querySelectorAll('#tenue-wall button')];
      return list.length===n&&list.every(item=>item.dataset.ready);
    },n);
    assert.deepEqual(await p.locator('#tenue-wall button[data-ready=false]').allTextContents(),[]);
    assert.ok(await p.locator('#tenue-gallery').evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth&&d.clientHeight<innerHeight));
  }
  await p.selectOption('#tenue-fighter','core__meryl_mgs1');
  await p.click('#tenue-browse');
  await check(8);
  assert.match(await p.textContent('#tenue-position'),/796/);
  await p.selectOption('#tenue-series','original');
  assert.match(await p.textContent('#tenue-position'),/382/);
  await p.selectOption('#tenue-series','other');await check(6);
  await p.selectOption('#tenue-series','next');await check(8);
  assert.match(await p.textContent('#tenue-position'),/23/);
  await capture('galerie-sillage');
  await p.fill('#tenue-query','venus nouvelle generation');await check(1);
  assert.equal(await cards.first().getAttribute('data-costume'),'oc-nextgen-collection');
  assert.match(await cards.first().textContent(),/Équipement d’infiltration/);
  await p.fill('#tenue-query','marionnette B next gen');
  await p.waitForSelector('#tenue-wall [data-uid="npc53__elsie_frances_acid"]');
  await check(1);
  assert.match(await cards.first().textContent(),/Marionnette B/);
  await p.fill('#tenue-query','');await check(8);
  await p.selectOption('#tenue-series','metal');await check(8);
  assert.match(await p.textContent('#tenue-position'),/385/);
  await capture('galerie-quais');
  await cards.nth(7).click();await p.keyboard.press('ArrowRight');
  await p.waitForFunction(()=>document.getElementById('tenue-detail').width===402);
  await p.keyboard.press('Escape');
  await check(8);
  assert.match(await p.textContent('#tenue-position'),/9 – 16/);
  assert.ok(await cards.first().evaluate(b=>b===document.activeElement));
  await p.keyboard.press('ArrowLeft');await check(8);
  assert.match(await p.textContent('#tenue-position'),/1 – 8/);
  await cards.first().click();
  const uid=await cards.first().getAttribute('data-uid'),costume=await cards.first().getAttribute('data-costume');
  await p.click('#tenue-follow');
  // The drawing is local. Only the motion atlas needs the remote CDN.
  await p.waitForSelector('#tenue-retry');
  await p.waitForFunction(({uid,costume})=>{
    const d=document.getElementById('tenue-head').dataset;
    return d.uid===uid&&d.costume===costume&&d.kind==='painting';
  },{uid,costume});
  assert.ok(await p.isDisabled('#tenue-move'));
  await p.click('#tenue-enlarge');
  assert.match(await p.textContent('#tenue-caption'),/Patrouille rousse/);
  await p.keyboard.press('Escape');
  outage=false;
  await p.click('#tenue-retry');
  await p.waitForFunction(()=>document.getElementById('tenue-plan').dataset.ready==='true'&&
    document.getElementById('tenue-head').dataset.kind==='painting');
  assert.ok(await p.isEnabled('#tenue-move'));
  await capture('galerie-tenue');
  await p.setViewportSize({width:390,height:844});
  await p.click('#tenue-browse');
  await p.fill('#tenue-query','paralLaxe');await p.waitForFunction(()=>document.getElementById('tenue-position').textContent==='1 – 8 / 9');
  await check(8);await capture('galerie-mobile');
  await p.click('#tenue-more');await check(1);
  await cards.first().click();
  assert.ok(await p.locator('#tenue-print').evaluate(d=>d.open&&d.scrollWidth<=d.clientWidth&&d.clientHeight<innerHeight));
  await p.keyboard.press('Escape');
  await p.fill('#tenue-query','zzzzzzzz');await check(0);
  assert.equal(await p.textContent('#tenue-position'),'Aucun portrait');
  await p.fill('#tenue-query','ressac  parallaxe');await check(1);
  await cards.first().click();
  await p.waitForFunction(()=>document.getElementById('tenue-detail').width>1000);
  await p.click('#tenue-restore');
  await p.click('#tenue-return');
  assert.equal(await p.inputValue('#tenue-fighter'),uid);
  assert.equal(await p.inputValue('#tenue-look'),costume);
  await p.click('#tenue-enlarge');assert.ok(await p.locator('#tenue-pages').isHidden());
  await p.keyboard.press('Escape');await p.click('#tenue-close');
  assert.deepEqual(await p.evaluate(()=>__CQC053Roster.getPicks()),[]);
  assert.deepEqual(errors,[]);
  console.log('Galerie · 796 portraits, 382 originaux, 385 châssis, 23 nouvelle génération, 6 autres · clavier, mobile, retour aux gestes, sélection intacte');
}finally{await b.close();server.close();}
