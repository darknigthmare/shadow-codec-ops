// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-13/techniques/menus.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const click=s=>page.click(s);
  const text=s=>page.textContent(s);
  const key=k=>page.keyboard.press(k);
  const slot=id=>click('#techMoves45 [data-slot="'+id+'"]');
  const select=(a,b)=>page.evaluate(([a,b])=>window.__CQC055Versus.select(a,b),[a,b]);
  const signature=uid=>page.evaluate(uid=>{
    const api=window.__CQC055Versus,p=api.fighters.find(f=>f.uid===uid).combat,t=p.signature;
    if(!t)return null;
    const label=who=>[t.from,t.to].map(slot=>api.commands(who)[slot]).join(' → ');
    return {...t,route:[t.from,t.to].join(','),j1:label(0),j2:label(1)};
  },uid);
  const meryl='core__meryl_mgs1',olga='core__olga_ninja';
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:90000});
  const info=await page.evaluate(()=>{
    const api=window.__CQC055Versus;
    for(const [player,action,code] of [[0,'special','KeyP'],[0,'heavy','KeyV'],[0,'super','KeyM'],[1,'special','KeyC'],[1,'d','KeyZ'],[1,'super','KeyX']]){
      if(!api.setBinding(player,action,code))throw Error(action);
    }
    return {fighters:api.fighters.length,slots:api.engine.SLOTS,
      trait:api.fighters.find(f=>f.combat.signature?.name)?.uid,
      noLinks:api.fighters.find(f=>!f.combat.links?.length)?.uid};
  });

  assert(info.trait,'Le catalogue des signatures doit être installé avant l’ouverture des dossiers');
  const olgaTrait=await signature(olga);
  assert(olgaTrait);
  await select(olga,meryl);
  const zoomSelector='.portraitZoom[aria-controls=p1Portrait]';
  const zoomState=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.portraitZoom'),button=>{
    const canvas=document.getElementById(button.getAttribute('aria-controls'));
    return [button.getAttribute('aria-pressed'),canvas.getBoundingClientRect().height>canvas.clientHeight*1.1];
  }));
  await click(zoomSelector);
  assert.deepEqual(await zoomState(),[['true',true],['false',false]]);
  await key('Enter');
  assert.deepEqual(await zoomState(),[['false',false],['false',false]]);
  await click('.portraitZoom[aria-controls=p2Portrait]');
  assert.deepEqual(await zoomState(),[['false',false],['true',true]]);
  await click('.portraitZoom[aria-controls=p2Portrait]');
  await click('#p1Info .read-tech45');
  assert.equal(await page.getAttribute('#techPortrait45','data-side'),'1');
  assert.equal(await page.locator('#techMoves45 button').count(),info.slots.length);
  assert.equal(await text('#techMoves45 [data-slot=special] kbd'),'P');
  await slot('heavy');
  if(olgaTrait){
    assert.equal(await page.inputValue('#linkRoute45'),olgaTrait.route);
    assert.equal(await text('#traitCommand45'),olgaTrait.j1);
    assert.equal(await text('#p1Info .trait-command45'),olgaTrait.j1);
    await page.selectOption('#linkRoute45','heavy,special');
  }
  assert.equal(await page.inputValue('#linkRoute45'),'heavy,special');
  assert.match(await text('#link45'),/V → P/);
  await key('ArrowDown');
  assert.equal(await page.getAttribute('#techMoves45 [data-slot=low]','aria-pressed'),'true');
  await slot('super');
  assert.match(await text('#moveCost45'),/TACTIC/);
  assert.doesNotMatch(await text('#moveCost45'),/SANS COÛT/);
  const superCost=await text('#moveCost45');
  await click('#techP245');
  assert.equal(await page.getAttribute('#techPortrait45','data-side'),'2');
  await slot('specialDown');
  assert.match(await text('#moveInput45'),/^Z \+ C ·/);
  assert.match(await text('#practiceHint45'),/↓ \+ P/);
  await click('#techP145');
  await slot('heavy');
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,800]]){
    await page.setViewportSize({width,height});
    const overflow=await page.evaluate(()=>['#tech45','#tech45 header','.tech-detail45','#techMoves45','#linkRoute45'].filter(s=>{
      const n=document.querySelector(s);return n.scrollWidth>n.clientWidth+1||n.clientWidth<80;
    }));
    assert.deepEqual(overflow,[],width+' × '+height+' · '+overflow.join(', '));
    await page.locator('#link45').scrollIntoViewIfNeeded();
    const rect=await page.locator('#link45').boundingBox();
    assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height+1);
  }
  await key('Escape');
  assert(await page.locator('#p1Info .read-tech45').evaluate(n=>n===document.activeElement));
  if(info.noLinks){
    await select(info.noLinks,meryl);
    await click('#techSelect45');
    assert(await page.isDisabled('#link45'));
    await key('Escape');
  }
  if(info.trait){
    await select(info.trait,meryl);
    await click('#techSelect45');
    const trait=await signature(info.trait);
    assert.equal(await text('#traitStyle45'),trait.style||'');
    assert.match(await text('#traitCooldown45'),/3 s .*180 images/);
    assert.equal(await text('#traitCommand45'),trait.j1);
    assert.equal(await page.inputValue('#linkRoute45'),trait.route);
    assert((await text('#link45')).includes(trait.j1));
    assert.equal(await text('#traitName45'),trait.name);
    assert.equal(await text('#traitEffect45'),trait.effect);
    assert((await text('#p1Info')).includes(trait.name));
    await key('Escape');
  }
  await select('core__old_snake',meryl);
  await click('#techSelect45');
  await slot('specialDown');
  assert.match(await text('#moveMechanism45'),/brouillage/);
  assert(await page.isDisabled('#confirm45'));
  await key('Escape');
  await select(meryl,olga);
  await click('#p2Info .read-tech45');
  await slot('heavy');
  assert.match(await text('#moveInput45'),/^G ·/);
  if(olgaTrait){
    assert.equal(await text('#traitCommand45'),olgaTrait.j2);
    assert.equal(await text('#p2Info .trait-command45'),olgaTrait.j2);
    await page.selectOption('#linkRoute45','heavy,special');
  }
  assert.match(await text('#link45'),/V → P/);
  await page.selectOption('#linkRoute45','light,heavy');
  assert.match(await text('#link45'),/J → V/);
  await page.selectOption('#linkRoute45','heavy,special');
  await click('#link45');
  await page.waitForSelector('#fightScreen',{timeout:90000});
  assert.deepEqual(await page.evaluate(()=>{
    const s=window.__CQC055Versus.getState();return [s.a.f.uid,s.b.f.uid,s.options.training];
  }),[olga,meryl,true]);

  // Step via the game entry point and the real mapped keys. No synthetic
  // success event. A cooldown fixture exercises a cancelled but refused move.
  const attempt=mode=>page.evaluate(mode=>{
    const api=window.__CQC055Versus,s=api.getState();
    const press=code=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code,key:code.slice(-1)}));
      window.dispatchEvent(new KeyboardEvent('keyup',{code,key:code.slice(-1)}));
      api.advance(1000/60);
    };
    api.resetDojo();
    const frame=s.frame;
    press(mode==='other'?'KeyJ':'KeyV');
    for(let i=0;i<50&&!s.a.attack?.confirmed;i++)api.advance(1000/60);
    if(mode==='denied')s.a.cooldowns.special=6;
    press(mode==='other'?'KeyV':'KeyP');
    return {status:document.querySelector('#trialStatus45').textContent,
      events:s.events.filter(e=>e.frame>frame).map(e=>[e.type,e.slot].filter(Boolean).join('/'))};
  },mode);
  const other=await attempt('other');
  assert(other.events.includes('confirmCancel/heavy'));
  assert.match(other.status,/LIER\s+V → P/);
  const denied=await attempt('denied');
  assert(denied.events.includes('denied'));
  assert(!denied.events.includes('confirmCancel/special')&&!denied.events.includes('start/special'));
  assert.match(denied.status,/LIER\s+V → P/);
  const success=await attempt('valid');
  assert(success.events.includes('start/special'));
  assert.equal(success.status,'EXERCICE RÉUSSI');
  await key('F1');
  const sides=['#pauseSidePass170','#pauseSidePass171'];
  assert.equal(await text(sides[0]+' article:first-of-type kbd'),'J');
  assert((await text(sides[0])).includes(superCost));
  if(olgaTrait){
    const note=await text(sides[0]+' .pass17-pause-note');
    for(const part of [olgaTrait.name,olgaTrait.style,olgaTrait.effect,olgaTrait.j1])assert(note.includes(part));
  }
  assert((await text(sides[1])).includes('Z + C'));
  await key('F2');
  assert.equal(await text(sides[0]+' article:first-of-type kbd'),'M');
  assert.equal(await text(sides[1]+' article:nth-of-type(2) kbd'),'Z + X');
  await click('#leaveFight');
  assert.match(await text('#p1Info h2'),/MERYL/i);
  assert.match(await text('#p2Info h2'),/OLGA/i);
  if(olgaTrait){
    // Start the signature from the second player's dossier. The dojo maps
    // its two actions to J1 and must retain the original pairing on exit.
    await click('#p2Info .read-tech45');
    assert.equal(await page.inputValue('#linkRoute45'),olgaTrait.route);
    await click('#link45');
    await page.waitForSelector('#fightScreen',{timeout:90000});
    assert((await text('#trialStatus45')).includes(olgaTrait.j1));
    const finished=await page.evaluate(()=>{
      const api=window.__CQC055Versus,s=api.getState(),b=api.getBindings().p1,t=s.a.f.combat.signature;
      const press=slot=>{
        const codes=slot==='low'?[b.d,b.light]:[b[slot]];
        for(const code of codes)window.dispatchEvent(new KeyboardEvent('keydown',{code}));
        api.advance(1000/60);
        for(const code of codes)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
      };
      api.resetDojo();
      press(t.from);
      for(let i=0;i<50&&!s.a.attack?.confirmed;i++)api.advance(1000/60);
      press(t.to);
      const status=()=>document.querySelector('#trialStatus45').textContent;
      if(status()==='EXERCICE RÉUSSI')throw Error('La commande seule a déclenché le bonus.');
      for(let i=0;i<50&&!s.a.cooldowns.signature;i++)api.advance(1000/60);
      if(!s.a.cooldowns.signature)throw Error('Aucun bonus après la seconde touche.');
      return status();
    });
    assert.equal(finished,'EXERCICE RÉUSSI');
    await key('F1');
    assert.match(await text(sides[0]+' .pass17-pause-note'),/3 s .*180 images/);
    await click('#leaveFight');
    assert.match(await text('#p2Info h2'),/OLGA/i);
  }
  assert.deepEqual(errors,[]);
  console.log('Versus · '+info.fighters+' combattants disponibles. Fiches, touches, liaisons, pause et retour validés. Trait contrôlé sur '+(info.trait||'aucun profil disponible')+'.');
}finally{
  await browser?.close();server.close();
}
