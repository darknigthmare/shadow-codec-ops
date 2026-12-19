// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/selection.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const meryl='core__meryl_mgs1',olga='core__olga_ninja',delta='archive__naked_delta';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||
      (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_RITUELS_MATCH&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');

  const settle=()=>page.waitForFunction(()=>[1,2].every(side=>document.getElementById('p'+side+'Portrait').dataset.artState==='ready')&&
    !document.querySelector('.cqc-transition,.cqc-selection-cue'));
  const show=(a,b)=>page.evaluate(([a,b])=>{
    window.__CQC055Versus.select(a,b);
    return [...document.querySelectorAll('.cqc-transition,.cqc-selection-cue')].map(n=>[n.dataset.player,n.dataset.kind||'outgoing']);
  },[a,b]);
  const inspect=()=>page.evaluate(()=>window.selectionProbe);
  const reset=()=>page.evaluate(()=>{window.selectionProbe={poses:[],departures:[],cues:[],last:{}}});
  await show(meryl,olga);
  await settle();
  await reset();
  await page.evaluate(()=>{
    // Observe the public renderer and real DOM. Never replace the frames or
    // the readiness signal, which are the very things under test.
    const api=window.CQC_COMBAT_SPRITES,draw=api.drawFitted;
    api.drawFitted=function(c,f,box,face,pose){
      const drawn=draw.apply(this,arguments);
      if(!drawn)return drawn;
      const layer=c.canvas;
      if(/^p[12]Portrait$/.test(layer.id))selectionProbe.last[layer.id]=[f.uid,face,f.costume||'original'];
      if(layer.classList.contains('cqc-depart')){
        selectionProbe.departures.push([f.uid,layer.dataset.player,face,pose.entityKey]);
      }
      if(layer.classList.contains('cqc-entree')){
        const entry=api.getEntry(f.uid,f),actions=entry.facing===face?entry.actions:entry.oppositeActions||entry.actions;
        const frame=api.selectFrame({...entry,actions},pose).frame,rest=actions.idle.frames[0];
        const geometry=api.previewGeometry(f,box,face);
        const main=document.getElementById('p'+layer.dataset.player+'Portrait');
        const {width,height}=main;
        const original=api.previewGeometry(f,{x:0,y:0,width,height,padding:Math.min(width,height)*.055,selection:true},face);
        selectionProbe.poses.push({id:f.uid,side:layer.dataset.player,face,
          independent:frame.file!==rest.file||frame.rect.join()!==rest.rect.join(),
          eligible:CQC_RITUELS_MATCH.eligible(f,face),
          stable:width===layer.width&&height===layer.height&&geometry.scale===original.scale&&geometry.floor===original.floor&&geometry.x===original.x});
      }
      return drawn;
    };
    new MutationObserver(records=>{
      for(const r of records)for(const n of r.addedNodes)if(n.classList?.contains('cqc-selection-cue')){
        selectionProbe.cues.push([n.dataset.player,n.dataset.kind]);
      }
    }).observe(document.getElementById('selectScreen'),{childList:true,subtree:true});
  });

  const swap=await show(olga,meryl);
  for(const side of ['1','2'])for(const kind of ['release','select','outgoing'])assert(swap.some(([id,k])=>id===side&&k===kind),side+' · '+kind);
  await settle();
  const swapped=await inspect();
  assert(swapped.poses.some(p=>p.side==='1'&&p.id===olga&&p.face===1&&p.independent));
  assert(swapped.poses.some(p=>p.side==='2'&&p.id===meryl&&p.face===-1&&p.independent));
  assert(swapped.poses.every(p=>p.eligible&&p.stable));
  for(const side of ['1','2'])assert.equal(swapped.poses.filter(p=>p.side===side).at(-1).independent,false);
  assert.ok(swapped.departures.some(([id,side,face,key])=>id===meryl&&side==='1'&&face===1&&key==='retrait-1'));
  assert.ok(swapped.departures.some(([id,side,face,key])=>id===olga&&side==='2'&&face===-1&&key==='retrait-2'));
  assert.deepEqual(await show(olga,meryl),[],'An unchanged selection must stay still.');

  // One zoom must never change the other side's size or orientation.
  await page.click('.portraitZoom[aria-controls="p1Portrait"]');
  await reset();
  const change=await show(meryl,meryl);
  assert.deepEqual(change,[],'No transition over a magnified portrait.');
  await settle();
  assert.equal(await page.getAttribute('#p1Portrait','data-zoom'),'true');
  assert.notEqual(await page.getAttribute('#p2Portrait','data-zoom'),'true');
  const zoomed=await inspect();
  assert.deepEqual(zoomed.poses,[]);
  assert.deepEqual(zoomed.last.p1Portrait,[meryl,1,'original']);
  await page.click('.portraitZoom[aria-controls="p1Portrait"]');

  // Hold a real, previously unrequested sheet and switch away before decode.
  const pending='archive__raiden_vr';
  const sheet=await page.evaluate(uid=>CQC_COMBAT_SPRITES.getEntry(uid).actions.idle.frames[0].file,pending);
  let unblock;
  const gate=new Promise(r=>{unblock=r});
  await page.route('**/'+sheet,async route=>{await gate;await route.continue()});
  try{
    const outgoing=await show(pending,meryl);
    assert(outgoing.some(([side,kind])=>side==='1'&&kind==='outgoing'));
    assert.equal(await page.getAttribute('#p1Portrait','data-art-state'),'loading');
    const held=page.locator('.cqc-depart[data-player="1"][data-hold]');
    assert(await held.isVisible());
    const snapshot=await held.evaluate(c=>c.toDataURL());
    await page.waitForTimeout(940); // longer than even the slowest exit
    assert.equal(await held.evaluate(c=>c.toDataURL()),snapshot);
    await show(olga,meryl);
  }finally{unblock()}
  assert(await page.evaluate(uid=>CQC_COMBAT_SPRITES.whenReady(uid,{action:'idle',face:1}),pending));
  await settle();
  assert.equal((await inspect()).last.p1Portrait[0],olga,'A stale decoder replaced a newer choice.');

  // A pose-only costume receives frame feedback, never borrowed movements.
  await show(delta,meryl);
  await settle();
  await reset();
  await page.click('.cqc-wardrobe-slot-pass19:has(#costume-p1-pass17) .cqc-wardrobe-button');
  const costume='official--one-eyed-crocodile-cap-archives';
  await page.click('dialog[open] button[data-costume="'+costume+'"]');
  await page.click('dialog[open] .cqc-wardrobe-action:last-child');
  await page.waitForFunction(({delta,costume})=>CQC_COSTUMES_PASS17.chosen(0,delta)===costume,{delta,costume});
  await settle();
  const dressed=await inspect();
  assert.deepEqual(dressed.last.p1Portrait,[delta,1,costume]);
  assert(dressed.cues.some(([side,kind])=>side==='1'&&kind==='costume'));
  assert.ok(dressed.poses.length);
  assert.ok(dressed.poses.every(p=>p.id===delta&&p.side==='1'&&p.stable&&!p.independent));

  // The first request for an OC is a portrait only. A second sheet supplies
  // all six actions. Verify a real transition while that download is pending.
  const major='core__ocelot',survival='oc-survive-archive';
  // Restore a saved preference through the slot controller. Equipping
  // directly in the wardrobe would already have decoded the combat sheet.
  assert(await page.evaluate(({major,survival})=>CQC_COSTUMES_PASS17.select(0,major,survival),{major,survival}));
  await reset();
  let releaseSheet;
  const hold=new Promise(r=>{releaseSheet=r});
  await page.route('**/releve-actions-002.png',async route=>{await hold;await route.continue()});
  try{
    const request=page.waitForRequest('**/releve-actions-002.png',{timeout:15000});
    await show(major,meryl);
    await request;
    await page.waitForFunction(()=>document.getElementById('p1Portrait').dataset.artState==='ready');
    assert.deepEqual((await inspect()).last.p1Portrait,[major,1,survival]);
    assert.ok((await inspect()).poses.every(p=>!p.independent));
  }finally{releaseSheet()}
  await settle();
  const linked=await inspect();
  assert(linked.poses.some(p=>p.id===major&&p.side==='1'&&p.independent&&p.stable&&p.eligible));
  assert.equal(await page.evaluate(({major,survival})=>CQC_COMBAT_SPRITES.status(major,
    {costume:survival,face:1,action:'walk'}).ready,{major,survival}),true);

  await page.emulateMedia({reducedMotion:'reduce'});
  assert.deepEqual(await show(meryl,olga),[]);
  await settle();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>localStorage.setItem('cqc-v044-profile',JSON.stringify({settings:{motion:false}})));
  assert.deepEqual(await show(olga,meryl),[]);
  await page.evaluate(()=>localStorage.removeItem('cqc-v044-profile'));
  await show(delta,olga);
  await page.emulateMedia({reducedMotion:'reduce'});
  await settle();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:390,height:844});
  await page.click('#mobileP2');
  await reset();
  await page.evaluate(()=>{
    // Read the effects from the live canvas nodes. A cue by itself can
    // still be painted if the roster is rebuilt and drops the animation.
    window.cardMotion=()=>document.getAnimations().flatMap(({effect})=>{
      const node=effect?.target;
      const card=node?.matches('#roster canvas')&&node.closest('.fighter-card');
      if(!card)return [];
      const frames=effect.getKeyframes();
      return [{uid:card.dataset.uid,duration:effect.getTiming().duration,
        moved:frames.some(k=>k.transform!==frames.at(-1).transform),
        first:Number(frames[0].opacity),last:Number(frames.at(-1).opacity)}];
    });
    const observer=new MutationObserver(()=>{
      if(!document.querySelector('#roster .cqc-selection-cue'))return;
      selectionProbe.cards=cardMotion();
      observer.disconnect();
    });
    observer.observe(document.getElementById('roster'),{childList:true,subtree:true});
  });
  await page.click('#roster [data-uid="'+meryl+'"]');
  await settle();
  const mobile=await inspect();
  assert(mobile.cues.some(([side,kind])=>side==='2'&&kind==='release'));
  assert(mobile.cues.some(([side,kind])=>side==='2'&&kind==='select'));
  assert(!mobile.cues.some(([side])=>side==='1'));
  assert.ok(mobile.poses.length>0&&mobile.poses.every(p=>p.side==='2'&&p.stable),JSON.stringify(mobile.poses.slice(0,2)));
  const incoming=mobile.cards.find(a=>a.uid===meryl),outgoing=mobile.cards.find(a=>a.uid===olga);
  assert(incoming?.moved&&incoming.duration>=1450&&incoming.duration<=1950&&
    incoming.first===0&&incoming.last===1,JSON.stringify(mobile.cards));
  assert(outgoing?.moved&&outgoing.duration>=650&&outgoing.duration<=850&&
    outgoing.first===1&&outgoing.last===1,JSON.stringify(mobile.cards));
  await page.waitForFunction(()=>!cardMotion().length,{},{timeout:10000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await show(meryl,olga);
  assert.deepEqual(await page.evaluate(()=>cardMotion()),[]);
  assert.deepEqual(errors,[]);
  console.log('Versus · deux orientations, poses natives, désélection, zoom, chargement tardif, tenue fixe, mouvements réduits et mobile validés.');
}finally{
  await browser?.close();
  server.close();
}
