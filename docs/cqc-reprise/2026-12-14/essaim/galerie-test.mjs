import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {groups} from './choix.mjs';

if(!process.argv[2])throw Error('Indiquer le chemin de Galerie.html dans le dossier décompressé.');
const path=resolve(process.argv[2]),dir=dirname(path);
const {pages}=JSON.parse(await readFile(resolve(dir,'planches.json'),'utf8'));
assert.equal(pages.length,126);
assert.equal(new Set(pages.map(p=>p.sha256)).size,126);
const root='https://cqc.invalid/',files=new Map([[root+'Galerie.html',path]]);
// Validate the explicit list of permitted files, independent of the embedded HTML.
for(const [i,p] of pages.entries()){
  const file='planches/releve-actions-'+(1064+i)+'.png';
  const [actor,,,,,looks]=groups[Math.floor(i/6)];
  assert.equal(p.file,file);
  assert.equal(p.uid,['pass19__gekko_mgr', 'pass19__gekko_missile_mgs4', 'pass19__gekko_suicide_mgs4', 'pass19__dwarf_gekko_trenchcoat_mgs4', 'completion__mk3_mgs4', 'pass19__mastiff_mgr', 'pass19__raptor_mgr', 'pass19__fenrir_mgr', 'pass19__hammerhead_mgr', 'pass19__slider_mgr', 'core__khamsin', 'npc53__arthropod_pod_pw', 'npc53__avian_pod_pw', 'npc53__mammal_pod_pw', 'npc53__reptile_pod_pw', 'npc53__al_ai_mgs4', 'npc53__gw_ai_mgs4', 'npc53__jd_ai_mgs4', 'npc53__tj_ai_mgs4', 'npc53__tr_ai_mgs4', 'pass40__raiden_r00'][Math.floor(i/6)]);
  assert.deepEqual([p.actor,p.costume],[actor,looks[i%6][0]]);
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
    assert.equal(await page.locator('#look option').count(),126);
    await page.click('#light');
    for(let i=0;i<pages.length;i++){
      await page.selectOption('#look',String(i));
      await check(i);
    }
    await page.click('#next');
    await check(0);
    await page.click('#prev');
    await check(pages.length-1);
    await page.click('#poses button:nth-child(4)');
    assert.equal(await page.locator('#detail[open] #name').textContent(),pages.at(-1).costume+' · Attaque');
    await page.keyboard.press('Escape');
    await page.click('#full');
    assert.ok(await page.isVisible('#plate'));
    await page.click('#full');
    for(const i of [120,121,122,123,124,125]){
      await page.selectOption('#filter',pages[i].costume);
      assert.equal(await page.locator('#look option').count(),21);
      await check(i);
    }
    await page.click('#next');
    await check(4);
    await page.selectOption('#filter','');
    await check(4);
    console.log(width,'px · 126 tenues, 756 poses, 126 liens PNG');
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
