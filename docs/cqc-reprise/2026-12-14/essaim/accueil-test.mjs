import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {once} from 'node:events';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';

if(!process.argv[2])throw Error('Indiquer le chemin de Ouvrir.html dans le dossier décompressé.');
const page=resolve(process.argv[2]),dir=dirname(page);
const starts=[0,29600,58640,87680,116720,145760,174800];
// Serve only the three local resources needed by the player. Chromium can
// request individual video ranges when the user jumps between chapters.
const resourcesByPath=new Map([
  ['/Ouvrir.html',[page,'text/html; charset=utf-8']],
  ['/Selection.mp4',[join(dir,'Selection.mp4'),'video/mp4']],
  ['/tenues.jpg',[join(dir,'tenues.jpg'),'image/jpeg']]
]);
const server=createServer(async(req,res)=>{
  const asset=resourcesByPath.get(req.url);
  if(!asset)return res.writeHead(404).end();
  const [file,mime]=asset;
  const size=(await stat(file).catch(()=>null))?.size;
  if(!size)return res.writeHead(404).end();
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  const start=range?Number(range[1]):0;
  const end=range?.[2]?Math.min(Number(range[2]),size-1):size-1;
  if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
  if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
  res.writeHead(range?206:200,{'Content-Type':mime,'Accept-Ranges':'bytes','Content-Length':1+end-start});
  const stream=createReadStream(file,{start,end});
  stream.on('error',()=>res.destroy());
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
});
let browser;
try{
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
  const p=await browser.newPage();
  await p.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  p.setDefaultTimeout(22000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'Ouvrir.html');
  const resources=await p.evaluate(()=>Array.from(document.querySelectorAll('a,video')).map(n=>n.getAttribute('src')||n.getAttribute('href')));
  assert.deepEqual([...new Set(resources)].sort(),['Atelier.html','Galerie.html','Progression.html','Selection.mp4','CQC-Animations-Essaim.xlsx','Cadrage.xlsx','Suite.xlsx','tenues.jpg','commandes-essaim.csv'].sort());
  for(const file of resources)assert((await stat(join(dir,file))).size>0,file);
  const tabs=p.locator('button[data-start]');assert.equal(await tabs.count(),starts.length);
  assert.deepEqual(await tabs.evaluateAll(ts=>ts.map(x=>Math.round(Number(x.dataset.start)*1000))),starts);
  await p.waitForFunction(()=>Number.isFinite(document.querySelector('video').duration));
  assert.equal(await p.locator('video').evaluate(v=>Math.round(v.duration*1000)),177440);
  for(const width of [320,390,768,1280]){
   await p.setViewportSize({width,height:844});
   const w=await p.evaluate(()=>document.documentElement.scrollWidth);assert.equal(w,width);
   for(let n=0;n<starts.length;n++){
    const t=tabs.nth(n);
    if(width===390){await t.focus();await t.press('Enter')}
    else await t.click();
    await p.waitForFunction(n=>{
     const v=document.querySelector('video'),b=document.querySelectorAll('button')[n];
     return v.readyState>=2 && b.hasAttribute('aria-current') && Math.abs(v.currentTime-Number(b.dataset.start))<1.6 && v.videoWidth===1440 && v.videoHeight===900;
    },n);
    await p.evaluate(()=>document.querySelector('video').pause());
    assert.equal(await p.locator('[aria-current=true]').count(),1);
   }
   console.log(width,'7 chapitres');
  }
  const duel=p.locator('#duo');
  const opponents=['Metal Gear Mk. III','Mastiff','Raptor','LQ-84 Fenrir','Hammerhead','Slider'];
  assert.equal(await duel.locator('option').count(),12);
  assert.deepEqual(await duel.locator('option').evaluateAll(nodes=>nodes.map(el=>Number(el.value))),[-1,0,1,2,3,4,5,6,7,8,9,10]);
  const summary=await p.locator('.suite').innerText();
  for(const term of ['1 141','163','37','Big Boss','341','26','1 519'])assert(summary.includes(term),term);
  async function checkDuel(chapter,pair){
    const target=pair<0 ? starts[6] : 560+chapter*29040+pair*2640;
    await duel.selectOption(String(pair));
    await p.evaluate(()=>document.querySelector('video').pause());
    await p.waitForFunction(({target,pair,chapter})=>{
      const v=document.querySelector('video');
      const tab=document.querySelectorAll('button[data-start]')[chapter];
      return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target/1000)<0.55
        &&Number(document.querySelector('#duo').value)===pair
        &&tab.getAttribute('aria-current')==='true';
    },{target,pair,chapter});
  }
  for(let chapter=0;chapter<opponents.length;chapter++){
    await tabs.nth(chapter).click();
    await p.evaluate(()=>document.querySelector('video').pause());
    await p.waitForFunction(i=>document.querySelectorAll('button[data-start]')[i].hasAttribute('aria-current')&&!document.querySelector('video').seeking,chapter);
    assert.equal(await duel.locator('option[value="10"]').innerText(),'TR et '+opponents[chapter]);
    // Start with a different pair even when the chapter already shows its first duel.
    for(let pair=10;pair>=0;pair--)await checkDuel(chapter,pair);
  }
  await checkDuel(6,-1);
  await checkDuel(0,0);
  console.log('66 duels, retour aux tenues d’origine et reprise au premier duel');
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
