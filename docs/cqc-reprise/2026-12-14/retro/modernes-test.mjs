import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[];
try{
  const page=await browser.newPage();
  await page.context().setOffline(true);
  page.on('pageerror',error=>errors.push(error.message));
  await page.setContent(await readFile(resolve(process.argv[2]),'utf8'));
  assert.equal(await page.locator('#actor option').count(),23);
  const pictures=await page.evaluate(async()=>{
    let n=0;
    const actors=document.getElementById('actor');
    const buttons=document.querySelectorAll('#choices button');
    for(let i=0;i<actors.options.length;i++){
      actors.selectedIndex=i;
      actors.dispatchEvent(new Event('change'));
      for(const b of buttons){
        b.click();
        if(b.getAttribute('aria-pressed')!=='true')throw Error('Pose inactive');
        for(const img of document.images){
          await img.decode();
          if(img.naturalWidth===0||img.naturalHeight===0)throw Error(img.alt);
          n++;
        }
      }
    }
    return n;
  });
  assert.equal(pictures,322);
  for(const [width,height] of [[1440,900],[821,1100],[390,844],[320,640]]){
    await page.setViewportSize({width,height});
    for(const [kind,count] of [['nextgen',12],['retro',11],['',23]]){
      await page.selectOption('#scope',kind);
      assert.equal(await page.locator('#actor option').count(),count);
      await page.click('#prev');
      assert.equal(await page.innerText('#pos'),count+' / '+count);
      await page.click('#next');
      assert.equal(await page.innerText('#pos'),'1 / '+count);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await page.locator('#choices button').first().click();
    await page.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
    if(process.argv[3])await page.screenshot({path:resolve(process.argv[3],width+'-styles.jpg'),fullPage:true,quality:84});
  }
  assert.deepEqual(errors,[]);
  console.log(pictures,'vues contrôlées hors ligne sur 23 profils et commandes testées sur quatre formats');
}finally{await browser.close()}
