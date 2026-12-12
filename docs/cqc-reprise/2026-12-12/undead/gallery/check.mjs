import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const work=mkdtempSync(join(tmpdir(),'vestiaire-'));
const report={layouts:[],requests:0,errors:[],views:0};
let browser;
try{
  execFileSync('unzip',['-q',process.argv[2],'-d',work]);
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-component-update','--disk-cache-size=1000000']});
  const p=await browser.newPage({viewport:{width:1440,height:870}});
  p.on('pageerror',e=>report.errors.push(e.message));
  // Read only the unpacked files and reject every network request.
  await p.route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith('http://localhost/'))return route.abort();
    const rel=new URL(url).pathname.slice(1);
    if(!/^[a-zA-Z0-9._/-]+$/.test(rel)||rel.includes('..'))return route.abort();
    report.requests++;
    return route.fulfill({path:join(work,rel)});
  });
  const ready=()=>p.waitForFunction(()=>document.querySelectorAll('#wall canvas[data-uid]').length===Math.min(list.length-page*take(),take()));
  await p.goto('http://localhost/index.html');await ready();
  assert.equal(await p.locator('#total').innerText().then(s=>s.toLowerCase()),'344 tenues');
  await p.screenshot({path:new URL('vestiaire.jpg',import.meta.url).pathname,quality:91});
  for(const [width,height] of [[1440,870],[1024,768],[320,568],[390,844],[844,390],[1366,768]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(170);await ready();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    await p.locator('.card').first().click();await p.waitForSelector('#large canvas[data-uid]');
    await p.click('#flip');await p.waitForSelector('#large canvas[data-facing=left]');
    await p.keyboard.press('ArrowRight');await p.waitForSelector('#large canvas[data-uid="core__ed_mgs4"]');
    await p.keyboard.press('Escape');await ready();
    if(width===390)await p.screenshot({path:new URL('mobile.jpg',import.meta.url).pathname,quality:90,fullPage:true});
    report.layouts.push([width,height]);
  }
  for(const [key,n] of [['versus',333],['core',69],['extra',11],['all',344]]){
    await p.selectOption('#scope',key);await ready();assert.equal(await p.evaluate(()=>list.length),n);
  }
  await p.fill('#search','meryl');await ready();
  assert.ok(await p.evaluate(()=>['core__meryl_mgs1','core__meryl_mgs4'].every(id=>list.some(row=>row.uid===id))));
  await p.fill('#search','__AUCUNE CORRESPONDANCE__');await p.click('#clear');await ready();
  // Draw all 688 actual gallery orientations with the same renderer as the controls.
  const checks=await p.evaluate(async()=>{
    let n=0;const failures=[],host=pick('wall');host.replaceChildren();
    for(const r of [...all].sort((a,b)=>a.file.localeCompare(b.file))){
      for(const left of [false,true]){
        const card=document.createElement('button');card.className='card';host.append(card);
        await sprite(card,r,left,false);
        const c=card.querySelector('canvas'),ctx=c?.getContext('2d');
        if(!ctx||c.dataset.uid!==r.uid||!ctx.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>128))failures.push(r.uid);
        else n++;
        card.remove();
      }
    }
    return {n,failures};
  });
  assert.deepEqual(checks.failures,[]);assert.equal(checks.n,688);
  assert.deepEqual(report.errors,[]);report.views=checks.n;
  writeFileSync(new URL('checks.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log(report);
}finally{await browser?.close();rmSync(work,{force:true,recursive:true})}
