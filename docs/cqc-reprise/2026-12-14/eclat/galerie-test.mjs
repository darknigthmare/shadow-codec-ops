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
  if(process.env.CQC_ECLAT_QA)await page.screenshot({path:process.env.CQC_ECLAT_QA+'/galerie.jpg',fullPage:true});
  for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:890});
    await page.selectOption('#look','31');
    await page.click('#next');
    assert.equal(await page.inputValue('#look'),'0');
    await page.click('#prev');
    assert.equal(await page.inputValue('#look'),'31');
    await page.click('#light');
    for(let i=0;i<32;i++){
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
    assert.equal(await page.locator('#name').textContent(),'Zombie · Spéciale basse');
    await page.keyboard.press('Escape');
    await page.click('#full');
    assert.ok(await page.isVisible('#plate'));
    await page.click('#full');
    assert.ok(await page.isVisible('#poses'));
    console.log(width,32,192);
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
