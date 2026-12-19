// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/dossiers/navigation.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const key=k=>page.keyboard.press(k);
  const click=s=>page.click(s);
  const delta='archive__naked_delta',xof='archive__xof_hospital_1984';
  const card=uid=>page.locator('#roster [data-uid="'+uid+'"]');
  const chosen=(slot,uid)=>page.evaluate(([slot,uid])=>CQC_COSTUMES_PASS17.chosen(slot,uid),[slot,uid]);
  const search=page.locator('#search');
  const query=page.locator('.wardrobe-tools input');
  const origin=page.locator('.wardrobe-tools select');
  const selection=page.locator('.cqc-wardrobe-option[aria-selected="true"]:visible');
  const credit=page.locator('.cqc-wardrobe-content .cqc-wardrobe-credit');
  const confirm=page.locator('.cqc-wardrobe-action:last-child');
  const open=slot=>click('.cqc-wardrobe-slot-pass19:has(select[id$="-p'+slot+'-pass17"]) .cqc-wardrobe-button:visible');
  const apply=async()=>{
    await confirm.click();
    await query.waitFor({state:'detached'});
  };
  const checkFrame=async(width,height)=>{
    await page.setViewportSize({width,height});
    const clipped=await page.evaluate(()=>{
      const bounds=n=>document.querySelector(n).getBoundingClientRect();
      const dialog=bounds('dialog[open]');
      return ['.wardrobe-tools input','.wardrobe-tools select','.cqc-wardrobe-list',
        '.cqc-wardrobe-preview','.cqc-wardrobe-content .cqc-wardrobe-credit','.cqc-wardrobe-actions'].filter(n=>{
        const r=bounds(n);
        return r.left<Math.max(dialog.left,0)||r.right>Math.min(dialog.right,innerWidth)||
          r.top<Math.max(dialog.top,0)||r.bottom>Math.min(dialog.bottom,innerHeight)||r.width<20||r.height<8;
      });
    });
    assert.deepEqual(clipped,[],width+' × '+height+' · '+clipped.join(', '));
  };

  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:90000});

  // A mismatched dossier must have a real exit even on an empty first page.
  await click('[data-dossier="dossier-shadow-moses"]');
  await search.fill('Crocodile borgne');
  assert.equal(await page.locator('#roster .fighter-card').count(),0);
  assert.equal(await page.textContent('#pageLabel'),'Aucun résultat');
  assert(await page.isDisabled('#prevPage')&&await page.isDisabled('#nextPage'));
  await click('#resetDossiers');
  assert.equal(await search.inputValue(),'');
  assert.equal(await page.getAttribute('[data-dossier="TOUS"]','aria-pressed'),'true');
  assert(await page.isEnabled('#nextPage'));
  await search.fill('guns of the patriots digital red');
  assert.match(await card('core__old_snake').innerText(),/Digital Red/i);
  await search.fill('delta crocodile borgne');
  assert.match(await card(delta).innerText(),/Crocodile borgne/i);
  await card(delta).click();
  assert.equal(await chosen(0,delta),'original');
  await open(1);
  assert.equal(await query.inputValue(),'crocodile borgne');
  assert.equal(await page.locator('.cqc-wardrobe-option:visible').count(),2);
  assert(await selection.evaluate(n=>n===document.activeElement));
  await key('End');
  assert.match(await selection.innerText(),/Archives/i);
  assert.equal(await credit.textContent(),'Tenue d’archives');
  await key('ArrowDown');
  assert.match(await selection.innerText(),/Adaptation/i);
  assert.equal(await credit.textContent(),'Adaptation CQC');
  await origin.selectOption('oc');
  assert.equal(await page.locator('.cqc-wardrobe-option:visible').count(),0);
  assert(await confirm.isDisabled());
  await query.fill('zombie');
  assert.match(await credit.textContent(),/Création originale/);
  await key('Escape');
  await query.waitFor({state:'detached'});
  assert.equal(await chosen(0,delta),'original');
  assert.equal(await search.inputValue(),'delta crocodile borgne');
  await open(1);
  await origin.selectOption('archive');
  assert.equal(await selection.getAttribute('data-costume'),'official--one-eyed-crocodile-cap-archives');
  for(const [w,h] of [[1280,800],[844,390],[320,568],[390,844]])await checkFrame(w,h);
  await apply();
  assert.equal(await chosen(0,delta),'official--one-eyed-crocodile-cap-archives');

  // The second mobile button must search and commit only its own fighter.
  await click('#mobileP2');
  await search.fill('xof hopital chassis cybernetique ambre');
  await card(xof).click();
  await open(2);
  assert.equal(await page.textContent('#cqc-native-wardrobe-title'),'Vestiaire · J2');
  assert.equal(await selection.getAttribute('data-costume'),'oc-cyborg-atelier');
  await query.fill('dite secouriste');
  assert.equal(await selection.getAttribute('data-costume'),'oc-survive-atelier');
  await apply();
  assert.equal(await chosen(1,xof),'oc-survive-atelier');
  assert.equal(await chosen(0,delta),'official--one-eyed-crocodile-cap-archives');

  // Dialogs, stages, gallery, query, dossier and game menu are separate levels.
  await page.setViewportSize({width:1280,height:800});
  await click('[data-dossier="dossier-phantom-pain"]');
  await click('#matchSettingsButtonPass17');
  await key('Escape');
  await page.waitForSelector('#matchSettingsPass17',{state:'hidden'});
  await click('#launch');
  await page.waitForSelector('#stageBackPass17');
  await key('Escape');
  await page.waitForSelector('#selectScreen');
  await click('#openGallery');
  await page.waitForSelector('#closeGallery');
  await key('Escape');
  assert(await page.isVisible('#selectScreen'));
  assert(await page.locator('#openGallery').evaluate(n=>n===document.activeElement));
  assert.match(await search.inputValue(),/ambre/);
  await key('Escape');
  assert.equal(await search.inputValue(),'');
  assert.equal(await page.getAttribute('[data-dossier="dossier-phantom-pain"]','aria-pressed'),'true');
  await key('Escape');
  assert.equal(await page.getAttribute('[data-dossier="TOUS"]','aria-pressed'),'true');
  await Promise.all([page.waitForURL(base+'index.html',{waitUntil:'domcontentloaded'}),key('Escape')]);

  await page.goto(base+'index.html?module=unified',{waitUntil:'domcontentloaded'});
  await page.frameLocator('#moduleFrame').locator('#backCommand').click({timeout:90000});
  await page.waitForSelector('#player',{state:'hidden'});
  assert.equal(await page.evaluate(()=>document.querySelector('#command').inert),false);
  assert.deepEqual(errors,[]);
  console.log('Versus · dossiers, recherche, archives, adaptations, OC, J1/J2, clavier, quatre formats et retours direct/intégré validés.');
} finally {
  await browser?.close();
  server.close();
}
