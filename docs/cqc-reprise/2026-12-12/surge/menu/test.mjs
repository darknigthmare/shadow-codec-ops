// Portal with the actual movement viewer. No injected saves.
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';

const root=path.resolve(import.meta.dirname,'../../../..',process.env.CQC_TEST_DIST==='1'?'../dist':'../public');
const riptide=process.argv.includes('--low');
const evidence=riptide?path.resolve(import.meta.dirname,'../../riptide/menu'):import.meta.dirname;
const output=process.argv.includes('--write')?evidence:await mkdtemp(path.join(tmpdir(),'vb-menu-'));
await mkdir(output,{recursive:true});
const {fighters}=JSON.parse(await readFile(path.join(root,'cqc/data/veilbreak-content.json'),'utf8'));
const report={layouts:[],actors:[],shots:[],checks:[],errors:[]};
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
const origin='http://127.0.0.1:4891';
try{
 const page=await browser.newPage({viewport:{width:1366,height:720},hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 page.on('pageerror',err=>report.errors.push(err.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),name=decodeURIComponent(url.pathname);
  const file=path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
  if(url.origin!==origin||!file.startsWith(root+path.sep))return route.abort();
  try{await route.fulfill({path:file});}
  catch(err){report.errors.push([name,err.code]);await route.abort();}
 });
 const shot=async label=>{
  const {width,height}=page.viewportSize(),file=label+'-'+width+'.jpg';
  await page.screenshot({path:path.join(output,file),quality:84});
  report.shots.push({file,width,height});
 };
 const ready=async()=>{
  await page.waitForSelector('#motionApply:enabled',{timeout:15000});
  assert.equal(await page.locator('#motionCanvas').isVisible(),true);
 };
 const view=(width,height)=>page.setViewportSize({width,height});
 const fit=async()=>{
  const sizes=await page.locator('#motionRoom').evaluate(d=>{
    const issues=[];
    const b=d.getBoundingClientRect();
    for(const node of d.querySelectorAll('button,select')){
      const r=node.getBoundingClientRect();
      if(!r.width&&!r.height)continue;
      if(r.left<0||r.right>innerWidth||r.width<43.98||r.height<43.98||node.scrollWidth>node.clientWidth+1)
        issues.push([node.id||node.ariaLabel,r.width,r.height,node.scrollWidth-node.clientWidth]);
    }
    const a=document.getElementById('motionCanvas').getBoundingClientRect();
    return {mode:d.querySelector('[data-motion][aria-pressed="true"]').dataset.motion,width:innerWidth,height:innerHeight,horizontal:d.scrollWidth-d.clientWidth,vertical:d.scrollHeight-d.clientHeight,canvas:[a.width,a.height],issues,
      inside:b.left>=0&&b.top>=0&&b.right<=innerWidth+.01&&b.bottom<=innerHeight+.01};
  });
  report.layouts.push(sizes);
 };
 await page.goto(origin+'/cqc/originals/veilbreak/');
 await page.waitForSelector('#readStory:enabled');
 const save=()=>page.evaluate(()=>localStorage.getItem('cqc.veilbreak.outfits.v1'));
 if(riptide)await page.click('[data-pick="vb_switchback"]');
 const before=await save();
 for(const [w,h] of [[1366,768],[1024,710],[962,660],[844,390],[568,272],[720,900],[390,844],[320,520]]){
   await view(w,h);
   await page.evaluate(()=>scrollTo(0,0));
   if(w===1366||w===320)await shot('effectif');
   await page.locator('#motionOpen').tap();
   await ready();
   await fit();
   if([1366,390,568,320].includes(w))await shot('marche');
   await page.locator('#motionStep').tap();
   assert.match(await page.textContent('#motionIndex'),/^02 /);
   await page.locator('[data-motion="light"]').tap();
   await ready();
   assert.equal(await page.locator('#motionFrames button').count(),3);
   if(await page.locator('#motionFrames button').nth(1).isVisible())await page.locator('#motionFrames button').nth(1).tap();else await page.locator('#motionStep').tap();
   await fit();
   if(w===1366||w===390)await shot('geste');
   await page.locator('[data-motion="defense"]').tap();
   await ready();
   const labels=['Garde haute','Accroupi','Garde basse','Recul'];
   assert.deepEqual(await page.locator('#motionFrames button').evaluateAll(nodes=>nodes.map(b=>b.ariaLabel)),labels);
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.textContent('#motionLabel'),labels[3]);
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.textContent('#motionLabel'),labels[2]);
   assert.equal(await page.textContent('#motionIndex'),'03 / 04');
   await fit();
   if([1366,568,390,320].includes(w))await shot('defense');
   if(riptide)for(const mode of ['low','specialDown']){
     await page.locator('[data-motion="'+mode+'"]').tap();
     await ready();
     await page.keyboard.press('ArrowRight');
     assert.equal(await page.textContent('#motionLabel'),mode==='low'?'Frappe':'Glissé');
     assert.equal(await page.textContent('#motionIndex'),'02 / 03');
     await fit();
     if([1366,568,390,320].includes(w))await shot(mode);
   }
   await page.keyboard.press('Escape');
   assert.equal(await save(),before);
 }
 console.log(JSON.stringify(report.layouts.filter(x=>x.issues.length||x.horizontal||!x.inside)).slice(0,600));
 if(!process.argv.includes('--preview')){
  assert.ok(report.layouts.every(x=>!x.issues.length&&x.inside&&!x.horizontal&&!x.vertical));
  await view(1366,768);
  if(riptide)await page.click('[data-pick="vb_latch"]');
  const beforeTrial=await save();
  // A slow first selection must not paint over a newer request. No new
  // wardrobe entry is written until the player accepts the selection.
  await page.click('#motionOpen');await ready();
  await page.click('[data-motion="defense"]');await ready();
  let unblock,started;
  const signal=new Promise(ok=>{started=ok;});
  const wait=new Promise(ok=>{unblock=ok;});
  if(riptide){await page.click('[data-motion="low"]');await ready();}
  const delayed=riptide?'**/assets/low/vb_latch_extraction_low.png':'**/assets/defense/vb_latch_extraction.png';
  await page.route(delayed,async route=>{started();await wait;await route.fallback();});
  await page.selectOption('#motionLook',{index:1});
  await Promise.race([signal,page.waitForTimeout(5000).then(()=>{throw Error('Missing delayed request');})]);
  await page.selectOption('#motionLook',{index:0});
  await ready();
  const picture=()=>page.locator('#motionCanvas').evaluate(c=>c.toDataURL().slice(-6000));
  const original=await picture();
  const gotReply=page.waitForResponse(r=>r.url().endsWith(delayed.slice(2)));
  unblock();await gotReply;
  await page.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);});
  assert.equal(await picture(),original);
  assert.equal(await page.locator('#motionFrames button').count(),riptide?3:4);
  await page.unroute(delayed);
  const missing=riptide?'**/assets/low/vb_latch_gala_low.png':'**/assets/defense/vb_latch_gala.png';
  await page.route(missing,r=>r.abort());
  await page.selectOption('#motionLook','vb_latch_gala');
  await page.getByText('Mouvement indisponible.',{exact:false}).waitFor();
  assert.ok(await page.locator('#motionApply').isDisabled());
  assert.ok(await page.locator('#motionCanvas').isHidden());
  await page.unroute(missing);
  await page.click(riptide?'[data-motion="low"]':'[data-motion="defense"]');await ready();
  assert.equal(await page.locator('#motionFrames button').count(),riptide?3:4);
  await page.click('#motionClose');
  assert.equal(await save(),beforeTrial);
  report.checks.push('Chargement concurrent, erreur réseau, reprise et annulation de la sélection.');
  for(const f of fighters){
   await page.click('[data-pick="'+f.id+'"]');
   await page.click('#motionOpen');
   await ready();
   assert.equal(await page.textContent('#motionAgent'),f.name);
   const slots=riptide?(f.id==='vb_switchback'?['low','specialDown']:['low']):['defense'];
   assert.equal(await page.locator('[data-motion="specialDown"]').isVisible(),f.id==='vb_switchback');
   for(const slot of slots){
   await page.click('[data-motion="'+slot+'"]');await ready();
   for(const c of f.costumes){
    await page.selectOption('#motionLook',c.id);
    await ready();
    const res=await page.evaluate(()=>{
     const tiles=[...document.querySelectorAll('#motionFrames canvas')];
     const counts=tiles.map(tile=>{
       const pixels=tile.getContext('2d').getImageData(0,0,tile.width,tile.height).data;
       let n=0,s=0;
       for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){n++;s=(s+i*pixels[i-1])>>>0;}
       return {n,s};
     });
     return {min:Math.min(...counts.map(c=>c.n)),frames:counts.length,unique:new Set(counts.map(c=>c.s)).size};
    });
    assert.ok(res.min>500&&res.frames===(riptide?3:4)&&res.unique===res.frames,c.id);
    report.actors.push({id:c.id,...res,...(riptide?{slot}:{defense:res.frames})});
   }
   }
   await page.keyboard.press('Escape');
  }
  assert.equal(report.actors.length,riptide?88:80);
  report.checks.push(riptide?'80 coups bas et 8 glissés vérifiés en trois poses.':'80 tenues et 320 vignettes distinctes, aucune modification à la fermeture.');
  await page.click('#duoToggle');await page.click('#lookReserve');
  for(const [w,h] of [[320,520],[390,844],[568,272],[844,390],[962,660],[1024,710],[1366,768]]){
   await view(w,h);
   await page.evaluate(()=>scrollTo(0,0));
   await page.locator('#motionOpen').scrollIntoViewIfNeeded();
   const overlap=await page.evaluate(()=>{
    const ids=['motionOpen','lookLead','lookReserve'];
    const r=ids.map(id=>document.getElementById(id).getBoundingClientRect());
    return r.slice(1).some(b=>b.left<r[0].right&&b.right>r[0].left&&b.top<r[0].bottom&&b.bottom>r[0].top);
   });
   assert.equal(overlap,false,'Relais '+w);
   await page.locator('#motionOpen').tap({trial:true,timeout:2000});
  }
  const lead=await page.inputValue('#leadOutfit');
  await page.click('#motionOpen');await ready();
  await page.click(riptide?'[data-motion="low"]':'[data-motion="defense"]');await ready();
  await page.click('#motionNext');await ready();
  const reserve=await page.inputValue('#motionLook');
  await page.click('#motionPlay');
  await page.waitForSelector('#motionFrames button:nth-child(2)[aria-pressed=true]');
  await page.click('#motionSpeed');
  assert.equal(await page.textContent('#motionSpeed'),'×0,5');
  await page.click('#motionApply');
  assert.equal(await page.inputValue('#leadOutfit'),lead);
  assert.equal(await page.inputValue('#reserveOutfit'),reserve);
  await page.reload();await page.waitForSelector('#readStory:enabled');
  assert.equal(await page.inputValue('#reserveOutfit'),reserve);
  report.checks.push('Réserve équipée indépendamment de la première ligne et retrouvée après rechargement.');
 }
 assert.deepEqual(report.errors,[]);
}finally{
 await writeFile(path.join(output,'proof.json'),JSON.stringify(report,null,2)+'\n');
 console.log(output);
 await browser.close();
}
