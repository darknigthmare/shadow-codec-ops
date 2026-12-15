import {chromium} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  // The managed browser blocks file URLs. Serve only the extracted local files.
  const path=resolve(process.argv[2]);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='https://cqc.invalid'){
      if(url.pathname==='/Galerie.html')return route.fulfill({path});
      if(/^\/planches\/[a-z-]+-\d{3}\.png$/.test(url.pathname))
        return route.fulfill({path:resolve(dirname(path),url.pathname.slice(1))});
    }
    return route.abort();
  });
  await page.goto('https://cqc.invalid/Galerie.html');
  await page.waitForSelector('#poses canvas');
  const count=await page.locator('#look option').count();
  assert.ok([24,120].includes(count));
  if(process.env.CQC_PRISME_QA)await page.screenshot({path:process.env.CQC_PRISME_QA+'/galerie.jpg',fullPage:true});
  for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:890});
    await page.selectOption('#look',String(count-1));
    await page.click('#next');
    assert.equal(await page.inputValue('#look'),'0');
    await page.click('#prev');
    assert.equal(await page.inputValue('#look'),String(count-1));
    await page.click('#light');
    for(let i=0;i<count;i++){
      await page.selectOption('#look',String(i));
      await page.waitForFunction(()=>document.querySelectorAll('#poses button').length===6);
      const ok=await page.evaluate(()=>{
        const img=document.getElementById('plate');
        return img.naturalWidth===1536&&img.naturalHeight===1024&&
          document.documentElement.scrollWidth<=innerWidth&&
          document.getElementById('open').href===img.src;
      });
      assert.ok(ok,'Feuille '+i+' à '+width+' px');
    }
    await page.click('#poses button:nth-child(4)');
    await page.waitForSelector('#detail[open]');
    assert.match(await page.locator('#name').textContent(),/ · Attaque$/);
    await page.keyboard.press('Escape');
    await page.click('#full');
    assert.ok(await page.isVisible('#plate'));
    await page.click('#full');
    assert.ok(await page.isVisible('#poses'));
    await page.selectOption('#filter','Châssis');
    assert.equal(await page.locator('#look option').count(),count/6);
    await page.waitForSelector('#poses canvas');
    const before=await page.locator('#title').textContent();
    await page.selectOption('#filter','Metal Gear');
    assert.equal(await page.locator('#title').textContent(),before.replace('Châssis','Metal Gear'));
    if(count===120){
      await page.selectOption('#filter','MSF · Humain');
      assert.equal(await page.locator('#look option').count(),1);
      await page.click('#next');
      await page.waitForSelector('#poses canvas');
      assert.equal(await page.locator('#title').textContent(),'SETH · MSF · Humain');
      await page.selectOption('#filter','Rétro');
      assert.equal(await page.locator('#look option').count(),13);
    }
    await page.selectOption('#filter','');
    await page.waitForSelector('#poses canvas');
    assert.equal(await page.locator('#look option').count(),count);
    console.log(width,count,count*6);
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
