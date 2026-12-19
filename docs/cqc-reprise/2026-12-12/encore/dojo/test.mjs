// From the project root: node docs/cqc-reprise/2026-12-12/encore/dojo/test.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const read=file=>readFile(new URL('../../../../../public/cqc/'+file,import.meta.url),'utf8');
const env=vm.createContext({});
for(const file of ['src/cqc-p74-tag-team.js','src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-dojo.js']){
  vm.runInContext(await read(file),env);
}
const engine=env.CQCCombat048Pass8;
const {fighters}=JSON.parse(await read('data/veilbreak-content.json'));
const history=env.VeilbreakDojo.history();
const report={checks:[],outfits:0,errors:[],views:[]};
function create(a=0,b=1,duo=false,training=true){
  return engine.create(fighters[a],fighters[b],{training,skipIntro:true,seed:1234,
    teams:duo?[[fighters[a],fighters[2]],[fighters[b],fighters[3]]]:undefined});
}
const side=(i=0)=>history.snapshot().sides[i];
function advance(s,a={},b={}){
  const pair=[a,b].map(x=>Object.freeze({...engine.empty(),...x}));
  history.beforeStep(s,pair);
  engine.step(s,pair);
  history.afterStep(s);
}
for(const [i,f] of fighters.entries()){
  for(const outfit of f.costumes){
    assert.equal(outfit.mechanicalChange,false);
    const s=create(i,(i+1)%fighters.length),d=f.combat.moves.light;
    s.a.f={...s.a.f,costume:outfit.id};
    history.reset();
    const length=d.startup+d.active+d.recovery;
    for(let n=1;n<=length;n++){
      advance(s,n===1?{slot:'light'}:{});
      const g=side().gestures[0];
      assert.equal(g.elapsed,n);
      assert.equal(g.ready,null);
      assert.equal(g.end,n===length?'complete':null);
      if(n===d.startup)assert.equal(s.events.find(e=>e.type==='activate').frame,n);
    }
    advance(s,{slot:'heavy'});
    assert.equal(side().gestures[1].ready,length+1);
    assert.equal(side().gestures[0].first,length+1);
    report.outfits++;
  }
}
report.checks.push('Début, activation, sortie et reprise à 60 Hz pour chaque tenue');
{
  const s=create();
  history.reset();
  s.a.x=500;s.b.x=557;
  advance(s,{slot:'heavy'},{slot:'light'});
  for(let n=1;n<9;n++)advance(s);
  assert.ok(s.a.hit>0);
  assert.equal(side().gestures[0].end,'cut');
  const ready=s.frame+s.a.hit;
  while(s.frame<ready-1)advance(s);
  assert.equal(side().gestures[0].ready,null);
  advance(s,{slot:'light'});
  assert.equal(side().gestures[1].ready,ready);
  assert.equal(side().gestures[0].first,ready);
  history.reset();
  const chain=create();
  chain.a.x=500;chain.b.x=557;
  advance(chain,{slot:'light'});
  while(chain.a.attack&&!chain.a.attack.confirmed)advance(chain);
  assert.ok(chain.a.attack?.confirmed);
  advance(chain,{slot:'heavy'});
  assert.equal(side().gestures[1].end,'chain');
  assert.equal(side().gestures[1].replaced,chain.frame);
  assert.equal(side().gestures[1].ready,null);
}
report.checks.push('Reprise après interruption et enchaînement sans fausse image libre');
{
  history.reset();
  const s=create(0,1,true),ref=create(0,1,true);
  for(let i=0;i<1300;i++){
    const a=i===0?{teamAction:'tag'}:i%45===0?{slot:'light'}:{guard:i%3===1};
    const b=i<10?{left:true}:{};
    advance(s,a,b);
    engine.step(ref,[{...engine.empty(),...a},{...engine.empty(),...b}]);
    if(i===9)assert.equal(side(1).commands[0].name,'Avant');
  }
  assert.equal(s.metrics.tagComplete,1);
  assert.equal(side().name,fighters[2].name);
  assert.equal(side().commands.length,32);
  assert.equal(side().gestures.length,8);
  assert.deepEqual(s,ref);
  const old=side().gestures[0];old.elapsed=-1;
  assert.ok(side().gestures[0].elapsed>0);
  history.reset();
  const cpu=create(0,1,false,false);
  advance(cpu,{slot:'light'});
  assert.equal(history.frame,0);
}
report.checks.push('1 300 images en équipe identiques avec ou sans mesure, journal borné, aucune collecte hors dojo');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/battle.html?mode=';
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)report.errors.push(r.url());});
  const snap=()=>page.evaluate(()=>window.VeilbreakBattle.snapshot());
  const press=k=>page.keyboard.press(k);
  const waitFrames=n=>page.waitForFunction(n=>window.VeilbreakBattle.snapshot().frame>=n,n);
  const shot=name=>page.screenshot({path:join(import.meta.dirname,name+'.jpg'),quality:80});
  const outfit=fighters[0].costumes.at(-1);
  await page.goto(base+'training&seed=32&duo=1&costume='+outfit.id);
  await page.waitForSelector('#fighterHUD');
  assert.equal((await snap()).actors[0].sprite,outfit.sprite);
  await page.focus('#arena');
  await page.keyboard.down('d');
  await waitFrames((await snap()).frame+12);
  await page.keyboard.up('d');
  await press('j');
  await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().metrics.start>=1);
  await waitFrames((await snap()).frame+30);
  await press('h');
  await page.waitForSelector('#dojoReview[open]');
  const paused=await snap();
  assert.ok(paused.paused&&paused.dojo.review&&!paused.dojo.menu);
  assert.equal(paused.frame,paused.dojo.sampled);
  const light=fighters[0].combat.moves.light;
  const length=light.startup+light.active+light.recovery;
  assert.deepEqual(await page.locator('#dojoSteps dt+dd').allTextContents(),[light.startup-1,light.active,light.recovery,1].map(n=>n+' / '+n));
  assert.ok((await page.textContent('#dojoReturn')).includes('+'+length+' images'));
  assert.ok((await page.textContent('#dojoCommands')).includes('Avant'));
  await shot('historique');
  await press('r');await press('p');await press('j');
  assert.equal((await snap()).frame,paused.frame);
  await press('h');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'arena');
  await press('r');
  await press('k');
  await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().dojo.cursor>=50);
  await press('h');
  assert.equal(await page.getAttribute('#dojoSide1','aria-pressed'),'true');
  assert.ok((await page.textContent('#dojoCommands')).includes('Lourd'));
  const cursor=(await snap()).dojo.cursor;
  await page.waitForTimeout(140);
  assert.equal((await snap()).dojo.cursor,cursor);
  await press('Escape');
  await page.waitForFunction(n=>window.VeilbreakBattle.snapshot().dojo.cursor>n,cursor);
  await press('r');
  const lengthSaved=(await snap()).dojo.length;
  assert.ok(lengthSaved>=cursor);
  report.checks.push('La touche H fige la simulation et la prise. Échap rend la main au jeu sans perdre une image enregistrée.');
  await page.tap('#dojoButton');
  await page.tap('#dojoHistory');
  await page.tap('#dojoSide1');
  for(const [width,height] of [[320,520],[390,844],[568,272],[844,342],[1280,800]]){
    await page.setViewportSize({width,height});
    await page.locator('#dojoReview').evaluate(dialog=>dialog.scrollTop=0);
    const view=await page.evaluate(()=>{
      const d=document.getElementById('dojoReview'),r=d.getBoundingClientRect();
      const unobscured=[...d.querySelectorAll('button,select')].every(b=>{
        const box=b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
      });
      const timing=d.querySelector('#dojoReturn').getBoundingClientRect();
      const timingVisible=timing.height>0&&timing.bottom<=r.bottom;
      return {width:innerWidth,height:innerHeight,unobscured,timingVisible,fits:r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5&&d.scrollWidth<=d.clientWidth+1};
    });
    report.views.push(view);
    assert.ok(view.unobscured&&view.fits&&view.timingVisible,JSON.stringify(view));
    if(width===390||width===568)await shot('mannequin-'+width);
  }
  await press('Escape');
  const nested=await snap();
  assert.ok(nested.paused&&nested.dojo.menu&&!nested.dojo.review);
  assert.equal(nested.dojo.length,lengthSaved);
  await page.tap('#dojoBack');
  await page.tap('#trainingReset');
  await page.waitForFunction(()=>!window.VeilbreakBattle.snapshot().loading);
  await page.tap('#dojoButton');await page.tap('#dojoHistory');
  assert.equal(await page.isDisabled('#dojoGesture'),true);
  assert.equal((await snap()).dojo.length,lengthSaved);
  await page.tap('#dojoReturnButton');
  await page.tap('#dojoBack');
  report.checks.push('Ouverture tactile dans Séquence, choix du mannequin, retour au panneau, réinitialisation indépendante de la prise');
  for(const kind of ['local','cpu']){
    await page.goto(base+kind);
    await page.waitForSelector('#fighterHUD');
    await press('h');
    const s=await snap();
    assert.equal(s.dojo,null);
    assert.equal(s.paused,false);
    assert.equal(await page.locator('#dojoReview').count(),0);
  }
  assert.deepEqual(report.errors,[]);
  report.checks.push('Aucun historique ni raccourci actif en local ou face au CPU');
  await writeFile(join(import.meta.dirname,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report);
}finally{
  await browser.close();
  server.close();
}
