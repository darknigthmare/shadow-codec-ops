// Real portal, real battle iframe, catalogue on disk. No injected saves.
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';

const root=path.resolve(import.meta.dirname,process.env.CQC_TEST_DIST==='1'?'../dist':'../public');
const output=process.env.CQC_BROWSER_EVIDENCE||await mkdtemp(path.join(tmpdir(),'vb-menu-'));
await mkdir(output,{recursive:true});
const {fighters,stages,enemies,bosses}=JSON.parse(await readFile(path.join(root,'cqc/data/veilbreak-content.json'),'utf8'));
const report={outfits:{},sectors:[],shots:[],checks:[],errors:[]};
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
 const ready=async(...selectors)=>{
  await page.waitForFunction(selectors=>selectors.every(s=>{
   const images=[...document.querySelectorAll(s)];
   return images.length&&images.every(img=>img.naturalWidth&&img.complete&&(!img.dataset.requested||img.currentSrc===img.dataset.requested));
  }),selectors);
 };
 const view=async(width,height)=>page.setViewportSize({width,height});
 const sizes=[[1366,720],[320,520],[390,844],[568,272],[844,342]];
 const fit=async selector=>{
  const problems=await page.locator(selector).evaluate(node=>{
   const issues=[];
   if(node.scrollWidth>node.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1)issues.push('horizontal overflow');
   if(node.open&&node.scrollHeight>node.clientHeight+1)issues.push('modal overflow');
   for(const el of node.querySelectorAll('button,select')){
    const r=el.getBoundingClientRect();
    if(!r.height)continue;
    if(r.width<44||r.height<44||r.left<-.5||r.right>innerWidth+.5||
       (node.open&&(r.top<-.5||r.bottom>innerHeight+.5)))issues.push([el.id||el.className,r.toJSON()]);
    const x=r.left+r.width/2,y=r.top+r.height/2;
    if(y>=0&&y<innerHeight&&!el.contains(document.elementFromPoint(x,y)))issues.push('covered '+(el.id||el.className));
   }
   return issues;
  });
  assert.deepEqual(problems,[],selector+' / '+JSON.stringify(page.viewportSize()));
 };
 await page.goto(origin+'/cqc/originals/veilbreak/');
 await page.waitForSelector('#readStory:enabled');
 await ready('#heroFighter','#fieldStage','#agentDeck img','#lookDeck img');
 assert.equal(await page.locator('#agentDeck button').count(),fighters.length);
 for(const [w,h] of sizes){
  await view(w,h);
  await page.evaluate(()=>scrollTo(0,0));
  await fit('#operation');
  await fit('#modes');
  if(w===1366||w===320)await shot('effectif');
 }
 await view(1366,720);
 await page.focus('#agentDeck [aria-pressed=true]');
 await page.keyboard.press('ArrowDown');
 assert.equal(await page.inputValue('#fighterSelect'),fighters[5].id);
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.inputValue('#fighterSelect'),fighters[4].id);
 await page.keyboard.press('Home');
 assert.equal(await page.inputValue('#fighterSelect'),fighters[0].id);
 report.checks.push('Grille de dix portraits au clavier et commandes de 44 px sur cinq formats');

 // Measure the opaque bounds and support point, ignoring PNG padding.
 for(const f of fighters){
  await page.click('[data-pick="'+f.id+'"]');
  const looks=f.costumes.filter(c=>c.sprite);
  assert.equal(await page.locator('#lookDeck button').count(),looks.length);
  assert.equal(await page.inputValue('#fighterSelect'),f.id);
  await ready('#lookDeck img');
  const cells=await page.locator('#lookDeck img').evaluateAll(imgs=>imgs.map(img=>({
   file:new URL(img.currentSrc).pathname,
   width:img.naturalWidth,
   offset:Math.round((img.parentElement.getBoundingClientRect().x+img.parentElement.clientLeft-img.getBoundingClientRect().x)/img.parentElement.clientWidth)
  })));
  assert.equal(new Set(cells.map(cell=>cell.file)).size,1,f.id);
  assert.ok(cells[0].file.includes('/assets/looks/'+f.id+'-'));
  assert.ok(cells.every((cell,i)=>cell.width===180*looks.length&&cell.offset===i),f.id);
  let base;
  for(const look of looks){
   await page.click('[data-look="'+look.id+'"]');
   await ready('#heroFighter','#leadOutfitArt');
   assert.equal(await page.inputValue('#leadOutfit'),look.id);
   assert.equal(await page.textContent('#lookTitle'),look.name);
   const pose=await page.locator('#heroFighter').evaluate(async(img,c)=>{
    // The load event updates the anchor after the decode task.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const [x,y,w,h]=c.bounds,r=img.getBoundingClientRect(),box=img.parentElement.getBoundingClientRect();
    const scale=r.height/img.naturalHeight;
    return {path:new URL(img.src).pathname,height:h*scale,
     pivot:r.left+(x+w*c.pivot)*scale-box.x-box.width/2,
     bottom:r.top+(y+h)*scale-box.bottom};
   },look);
   assert.equal(pose.path,'/cqc/'+look.sprite);
   base??=pose.height;
   assert.ok(Math.abs(base-pose.height)<1&&Math.abs(pose.pivot)<1&&Math.abs(pose.bottom)<1,look.id+' '+JSON.stringify(pose));
  }
  report.outfits[f.id]=looks.length;
 }
 report.checks.push('Aperçus et sélecteurs synchronisés, stabilité des hauteurs, pieds et appuis sous le pixel');
 const main=fighters[0],backup=fighters[1];
 await page.locator('[data-pick="'+main.id+'"]').tap();
 await page.locator('#lookDeck [aria-pressed=true]').focus();
 await page.keyboard.press('Home');
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.inputValue('#leadOutfit'),main.costumes.at(-1).id);
 await page.check('#duoToggle');
 await page.selectOption('#reserveSelect',backup.id);
 await page.locator('#lookReserve').tap();
 await page.locator('[data-look="'+backup.costumes[1].id+'"]').tap();
 assert.equal(await page.inputValue('#reserveOutfit'),backup.costumes[1].id);
 await page.locator('#lookLead').tap();
 assert.equal(await page.inputValue('#leadOutfit'),main.costumes.at(-1).id);
 await page.reload();
 await page.waitForSelector('#readStory:enabled');
 assert.equal(await page.inputValue('#leadOutfit'),main.costumes.at(-1).id);
 assert.equal(await page.inputValue('#reserveOutfit'),backup.costumes[1].id);
 for(const [w,h] of sizes){
  await view(w,h);
  await page.evaluate(()=>scrollTo(0,0));
  await fit('#operation');
 }
 report.checks.push('Équipe 2v2 et tenues distinctes conservées après rechargement');
 await view(1366,720);
 await page.click('#versusMode');
 await page.click('#openTerrain');
 await page.keyboard.press('End');
 assert.equal(await page.textContent('#terrainName'),stages.at(-1).name);
 await page.keyboard.press('Escape');
 assert.equal(await page.inputValue('#stageSelect'),stages[0].id);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'openTerrain');
 await page.click('#openTerrain');
 for(const [i,stage] of stages.entries()){
  if(i)await page.keyboard.press('ArrowRight');
  await ready('#terrainPainting');
  assert.equal(await page.textContent('#terrainName'),stage.name);
  assert.equal(await page.locator('#terrainPainting').evaluate(img=>new URL(img.src).pathname),'/cqc/'+stage.backgroundAsset);
  report.sectors.push(stage.id);
 }
 for(const [w,h] of sizes){
  await view(w,h);
  await fit('#terrainDialog');
  if(w===1366||w===568)await shot('terrains');
 }
 await page.locator('[data-act="1"]').tap();
 await page.locator('[data-site="8"]').tap();
 await page.locator('#applyTerrain').tap();
 assert.equal(await page.inputValue('#stageSelect'),stages[8].id);
 await page.selectOption('#opponentSelect',main.id);
 await page.click('#matchRivalLabel [data-outfit-step="1"]');
 await ready('#previewLead','#previewRival','#previewStage');
 assert.equal(await page.inputValue('#matchRivalOutfit'),main.costumes[1].id);
 assert.equal(await page.inputValue('#matchLeadOutfit'),main.costumes.at(-1).id);
 for(const [w,h] of sizes){
  await view(w,h);
  await fit('#setupDialog');
  if(w===844)await shot('versus');
 }
 report.checks.push('Vingt décors dans la carte, annulation et validation, tenues indépendantes en miroir');
 await view(1366,720);
 await page.click('#launchFree');
 const frame=page.frameLocator('#battleFrame');
 await frame.locator('#pauseButton').waitFor();
 await page.locator('#battleLoading').waitFor({state:'hidden'});
 await frame.locator('#pauseButton').click();
 await frame.locator('#selectionButton').click();
 await page.locator('#battleOverlay').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.pick),main.id);
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.inputValue('#fighterSelect'),backup.id);
 assert.equal(await page.inputValue('#reserveSelect'),main.id);
 assert.equal(await page.textContent('#campaignCount'),'0 / 40 rencontres');
 report.checks.push('Combat réel, pause, retour au portrait actif et échange des deux agents sans progression');
 for(const [tab,actors] of [['enemies',enemies],['bosses',bosses]]){
  await page.click('#tab-'+tab);
  assert.equal(await page.locator('.roster-card').count(),actors.length);
  const portraits=actors.filter(a=>a.portrait);
  assert.deepEqual(await page.locator('.roster-portrait').evaluateAll(imgs=>imgs.map(img=>new URL(img.src).pathname)),portraits.map(a=>'/cqc/'+a.portrait));
  if(portraits.length){
   await page.click('[data-detail="'+portraits[0].id+'"]');
   await ready('.dossier-art','.dossier-portrait');
   await page.keyboard.press('Escape');
  }
  report[tab+'Portraits']=portraits.length;
 }
 assert.deepEqual(report.errors,[]);
 await writeFile(path.join(output,'menu-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('VEILBREAK menu',report.outfits,report.checks,output);
}finally{
 await browser.close();
}
