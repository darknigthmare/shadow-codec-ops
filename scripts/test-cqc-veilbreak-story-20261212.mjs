import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';

const root=path.resolve(import.meta.dirname,process.env.CQC_TEST_DIST==='1'?'../dist':'../public');
const evidence=process.env.CQC_BROWSER_EVIDENCE||await mkdtemp(path.join(tmpdir(),'cqc-vb-story-'));
await mkdir(evidence,{recursive:true});
const {fighters}=JSON.parse(await readFile(path.join(root,'cqc/data/veilbreak-content.json'),'utf8'));
const scenes=fighters.flatMap(f=>[...f.story.intro,...f.story.ending].map(s=>({...s,name:f.name})));
assert.equal(new Set(scenes.map(s=>s.imageAsset)).size,60);
const report={portal:'VEILBREAK',captures:[],checks:[],sceneIds:[],lines:0};
const origin='http://127.0.0.1:4891',storyRequests=[],errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(7500);
 page.on('pageerror',e=>errors.push(e.message));
 // Static files only. The final victory below uses an explicit iframe fixture.
 await page.route(origin+'/**',async route=>{
  const name=new URL(route.request().url()).pathname;
  const file=path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
  assert.ok(file.startsWith(root+path.sep));
  if(name.includes('/assets/story/'))storyRequests.push(name);
  return route.fulfill({path:file});
 });
 const capture=async name=>{
  const file=name+'.jpg';
  await page.screenshot({path:path.join(evidence,file),quality:92});
  report.captures.push({file,...page.viewportSize()});
 };
 const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('cqc.veilbreak.campaign.v1')).profiles.vb_latch);
 const loadProfiles=async profiles=>{
  await page.evaluate(profiles=>{
   const key='cqc.veilbreak.campaign.v1',save=JSON.parse(localStorage.getItem(key));
   save.profiles=profiles;
   localStorage.setItem(key,JSON.stringify(save));
  },profiles);
  await page.reload();
  await page.waitForSelector('#readStory:enabled');
 };
 const checkScene=async scene=>{
  await page.waitForFunction(src=>{
   const img=document.querySelector('#storyArt img');
   return img?.complete&&img.naturalWidth>=1280&&img.naturalHeight>=720&&new URL(img.currentSrc).pathname===src;
  },'/cqc/'+scene.imageAsset);
  assert.equal(await page.textContent('#storyText'),scene.text,scene.id);
  assert.equal(await page.getAttribute('#storyArt','aria-busy'),'false');
 };
 const noFight=async()=>{
  assert.equal(await page.isVisible('#storyDialog'),false);
  assert.equal(await page.isVisible('#battleOverlay'),false);
 };
 const [{story:{intro,ending}}]=fighters;
 await page.goto(origin+'/cqc/originals/veilbreak/');
 await page.waitForSelector('#readStory:enabled');
 assert.deepEqual(storyRequests,[]);
 await page.click('#campaignMode');
 await checkScene(intro[0]);
 assert.deepEqual(storyRequests.toSorted(),intro.slice(0,2).map(s=>'/cqc/'+s.imageAsset).toSorted());
 assert.equal(await page.isDisabled('#storyPrev'),true);
 await page.keyboard.press('ArrowLeft');
 await checkScene(intro[0]);
 for(const [width,height] of [[1440,900],[320,520],[568,272],[844,342],[390,844],[1024,700]]){
  await page.setViewportSize({width,height});
  // Stress each original string at this size, then restore the active page.
  const layout=await page.evaluate(scenes=>{
   const one=selector=>document.querySelector(selector);
   const title=one('#storyTitle'),copy=one('.story-copy'),text=one('#storyText');
   const original=[title.textContent,text.textContent];
   const clipped=[],top=one('#storyNext').getBoundingClientRect().top;
   for(const scene of scenes){
    title.textContent=scene.name;
    text.textContent=scene.text;
    const rect=one('#storyDialog').getBoundingClientRect();
    const buttons=[...document.querySelectorAll('#storyDialog button:not([hidden])')];
    if(rect.x<-.5||rect.right>innerWidth+.5||rect.y<-.5||rect.bottom>innerHeight+.5||
       copy.scrollWidth>copy.clientWidth+1||copy.scrollHeight>copy.clientHeight+1||
       Math.abs(top-one('#storyNext').getBoundingClientRect().top)>1||
       buttons.some(b=>{
        const r=b.getBoundingClientRect();
        return r.height<44||r.width<44||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight;
       }))clipped.push(scene.id);
   }
   [title.textContent,text.textContent]=original;
   return clipped;
  },scenes);
  assert.deepEqual(layout,[],width+'×'+height);
  if([1440,320,568,844].includes(width))await capture('intro-'+width);
 }
 report.checks.push('Titres, textes et commandes de 44 px ou plus pour chaque scène sur six formats');
 await page.keyboard.press('ArrowRight');
 await checkScene(intro[1]);
 await page.keyboard.press('Escape');
 await noFight();
 assert.deepEqual(await profile(),{intro:false,ending:false,campaign:0,bossrush:0});
 await page.reload();
 await page.click('#readStory');
 await checkScene(intro[1]);
 await page.locator('#storyPrev').tap();
 await checkScene(intro[0]);
 const session=await page.context().newCDPSession(page);
 const {x,y,width,height}=await page.locator('#storyArt').boundingBox();
 for(const [type,position] of [['touchStart',.8],['touchMove',.5],['touchMove',.3],['touchEnd',null]]){
  await session.send('Input.dispatchTouchEvent',{type,touchPoints:position?[{x:x+width*position,y:y+height/2}]:[]});
 }
 await checkScene(intro[1]);
 await page.click('#storyNext');
 await checkScene(intro[2]);
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.textContent('#storyAction'),'Terminer');
 await page.click('#storyNext');
 await noFight();
 assert.equal((await profile()).intro,true);
 assert.equal((await profile()).campaign,0);
 report.checks.push('Chargement adjacent à la demande, reprise après rechargement, flèches, toucher, balayage et Échap sans lancement involontaire');

 // Hold one decoded illustration until a newer page is visible.
 await page.evaluate(src=>{
  const decode=HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode=function(){
   if(new URL(this.src).pathname!==src)return decode.call(this);
   HTMLImageElement.prototype.decode=decode;
   return decode.call(this).then(()=>new Promise(resolve=>{window.releaseImage=resolve;}));
  };
 },'/cqc/'+intro[1].imageAsset);
 await page.click('#readStory');
 await checkScene(intro[0]);
 await page.waitForFunction(()=>!!window.releaseImage);
 await page.click('#storyNext');
 assert.equal(await page.locator('#storyArt img').count(),0);
 await page.click('#storyNext');
 await checkScene(intro[2]);
 await page.evaluate(()=>{window.releaseImage();return new Promise(requestAnimationFrame);});
 await checkScene(intro[2]);
 await page.click('#storyNext');
 const broken=fighters[1].story.intro[0];
 await page.route('**/'+broken.imageAsset,route=>route.fulfill({status:404,body:''}),{times:1});
 await page.selectOption('#fighterSelect',fighters[1].id);
 await page.click('#readStory');
 await page.waitForSelector('#storyArt span');
 assert.equal(await page.textContent('#storyText'),broken.text);
 assert.equal(await page.locator('#storyArt img').count(),0);
 await page.click('#storyClose');
 await noFight();
 await page.selectOption('#fighterSelect',fighters[0].id);
 report.checks.push('Décodage tardif ignoré et texte intact en cas de réponse 404 simulée');

 await loadProfiles({vb_latch:{campaign:39,bossrush:20,intro:true,ending:true}});
 await page.click('#tab-fighters');
 await page.click('[data-detail="vb_latch"]');
 assert.equal(await page.locator('[data-chapter=ending]').count(),0);
 // A stale completion flag, boss rush or altered DOM must not unlock an ending.
 await page.locator('[data-chapter=intro]').evaluate(b=>{b.dataset.chapter='ending';b.click();});
 await noFight();
 await page.keyboard.press('Escape');
 await loadProfiles({vb_latch:{campaign:39,bossrush:20,intro:true,ending:false}});
 await page.route('**/battle.html?embedded=1',route=>route.fulfill({contentType:'text/html',body:
  '<script>addEventListener("message",e=>{if(e.data.type==="vb-start")parent.postMessage({type:"vb-result",token:e.data.token,result:{winner:0,frames:60}},location.origin)});parent.postMessage({type:"vb-ready"},location.origin);</script>'}));
 await page.click('#continueCampaign');
 await page.waitForSelector('#resultDialog[open]');
 assert.equal((await profile()).campaign,40);
 await page.click('#resultNext');
 await checkScene(ending[0]);
 await page.setViewportSize({width:320,height:520});
 await capture('denouement-320');
 assert.equal(await page.getAttribute('#storyMusicButton','aria-pressed'),'false');
 await page.click('#storyMusicButton');
 assert.equal(await page.getAttribute('#storyMusicButton','aria-pressed'),'true');
 await page.click('#storyNext');
 assert.equal(await page.getAttribute('#storyMusicButton','aria-pressed'),'true');
 await page.setViewportSize({width:568,height:272});
 await checkScene(ending[1]);
 await capture('denouement-568');
 await page.click('#storyClose');
 assert.equal(await page.getAttribute('#storyMusicButton','aria-pressed'),'false');
 assert.equal((await profile()).ending,false);
 await page.reload();
 await page.click('#continueCampaign');
 await checkScene(ending[1]);
 await page.click('#storyNext');
 await checkScene(ending[2]);
 await page.click('#storyNext');
 await noFight();
 assert.equal((await profile()).ending,true);
 report.checks.push('Victoire finale simulée par iframe, verrou avant la 40e victoire, reprise du dénouement sans valider la lecture à la fermeture');
 report.checks.push('Le thème se déclenche sur demande, reste actif entre les scènes et se coupe à la fermeture');

 await loadProfiles(Object.fromEntries(fighters.map(f=>[f.id,{campaign:40,bossrush:0,intro:true,ending:false}])));
 await page.setViewportSize({width:1440,height:900});
 await page.click('#tab-fighters');
 for(const fighter of fighters){
  const rival=fighter.story.rival;
  await page.click('[data-detail="'+fighter.id+'"]');
  await page.click('.rivalry summary');
  await page.locator('.rivalry').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('.rivalry img')].every(img=>img.naturalWidth>0));
  const rows=await page.locator('.rivalry li').evaluateAll(lines=>lines.map(li=>({
   speaker:li.querySelector('strong').textContent,text:li.querySelector('p').textContent,
   image:new URL(li.querySelector('img').src).pathname
  })));
  assert.deepEqual(rows,rival.dialogue.map(line=>{
   const actor=fighters.find(f=>f.realName.startsWith(line.speaker+' '));
   assert.ok([rival.fighter_id,fighter.id].includes(actor.id));
   return {...line,image:'/cqc/'+actor.portrait};
  }));
  report.lines+=rows.length;
  if(fighter.id==='vb_morrow_6')await capture('dialogue');
  for(const kind of ['intro','ending']){
   const selector='[data-chapter='+kind+']';
   await page.click(selector);
   assert.equal(await page.textContent('#storyTitle'),fighter.name);
   assert.equal(await page.isVisible('#storyMusicButton'),kind==='ending');
   assert.equal(await page.evaluate(()=>window.VeilbreakStoryMusic.snapshot().agent),kind==='ending'?fighter.id:null);
   for(const scene of fighter.story[kind]){
    await checkScene(scene);
    report.sceneIds.push(scene.id);
    if(scene.id==='vb_switchback_ending_1')await capture('denouement');
    await page.click('#storyNext');
   }
   await noFight();
   assert.equal(await page.isVisible('#dossierDialog'),true);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.chapter),kind);
  }
  await page.keyboard.press('Escape');
 }
 assert.equal(report.sceneIds.length,60);
 assert.equal(report.lines,30);
 assert.equal(await page.inputValue('#fighterSelect'),'vb_latch');
 const profiles=await page.evaluate(()=>JSON.parse(localStorage.getItem('cqc.veilbreak.campaign.v1')).profiles);
 for(const f of fighters)assert.deepEqual(profiles[f.id],{campaign:40,bossrush:0,intro:true,ending:true});
 assert.deepEqual(errors,[]);
 report.checks.push('60 illustrations décodées avec le bon texte, 30 répliques et portraits, retour au dossier, choix et progression préservés');
 await writeFile(path.join(evidence,'story-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log('VEILBREAK • '+report.sceneIds.length+' scènes • '+report.lines+' répliques • '+report.captures.length+' captures');
}finally{
 await browser.close();
}
