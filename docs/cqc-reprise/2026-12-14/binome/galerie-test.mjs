import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {groups} from './choix.mjs';

if(!process.argv[2])throw Error('Indiquer le chemin de Galerie.html dans le dossier décompressé.');
const path=resolve(process.argv[2]),dir=dirname(path);
const {pages}=JSON.parse(await readFile(resolve(dir,'planches.json'),'utf8'));
assert.equal(pages.length,18);
assert.equal(new Set(pages.map(p=>p.sha256)).size,18);
const root='https://cqc.invalid/',files=new Map([[root+'Galerie.html',path]]);
// Cross 999 with an explicit list of permitted files, independent of the embedded HTML.
for(const [i,p] of pages.entries()){
  const file='planches/releve-actions-'+(998+i)+'.png';
  const [actor,,,,,looks]=groups[Math.floor(i/9)];
  assert.equal(p.file,file);
  assert.equal(p.uid,i<9?'archive__ddog':'archive__snake_tts');
  assert.deepEqual([p.actor,p.costume],[actor,looks[i%9][0]]);
  const png=resolve(dir,file);
  assert.equal(createHash('sha256').update(await readFile(png)).digest('hex'),p.sha256,file);
  files.set(root+file,png);
}

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  await page.route('**/*',route=>{
    const path=files.get(route.request().url());
    return path?route.fulfill({path}):route.abort();
  });
  await page.goto(root+'Galerie.html');
  assert.deepEqual(await page.evaluate(()=>pages),pages);
  async function check(i){
    const p=pages[i],url=root+p.file;
    await page.waitForSelector('#poses button:nth-child(6) canvas');
    const view=await page.evaluate(()=>{
      const plate=document.querySelector('#plate'),link=document.querySelector('#open');
      const painted=[...document.querySelectorAll('#poses canvas')].filter(c=>
        c.getContext('2d').getImageData(0,c.height/2,c.width,1).data.some((v,i)=>i%4===3&&v>=64));
      return [document.querySelector('#title').textContent,plate.src,link.href,link.hasAttribute('download'),painted.length,
        plate.naturalWidth,plate.naturalHeight,document.documentElement.scrollWidth<=innerWidth];
    });
    assert.deepEqual(view,[p.actor+' · '+p.costume,url,url,true,6,1536,1024,true],p.file);
    assert.deepEqual(await page.locator('#poses span').allTextContents(),
      ['Pas','Garde','Flexion','Attaque','Impact','K.-O.']);
  }
  for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:890});
    assert.equal(await page.locator('#look option').count(),18);
    await page.click('#light');
    for(let i=0;i<pages.length;i++){
      await page.selectOption('#look',String(i));
      await check(i);
    }
    await page.click('#next');
    await check(0);
    await page.click('#prev');
    await check(17);
    await page.click('#poses button:nth-child(4)');
    assert.equal(await page.locator('#detail[open] #name').textContent(),pages[17].costume+' · Attaque');
    await page.keyboard.press('Escape');
    await page.click('#full');
    assert.ok(await page.isVisible('#plate'));
    await page.click('#full');
    // Keep Snake selected across all three evening outfits, then switch to D-Dog.
    for(const i of [13,14,15]){
      await page.selectOption('#filter',pages[i].costume);
      assert.equal(await page.locator('#look option').count(),i===15?2:1);
      await check(i);
    }
    await page.click('#next');
    await check(7);
    await page.selectOption('#filter','');
    await check(7);
    console.log(width,'px · 18 tenues, 108 poses, 18 liens PNG');
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
