import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  for(const [width,height] of [[1440,900],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:width<720,hasTouch:width<720});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('https://**',r=>r.abort());
    await page.goto('http://127.0.0.1:'+server.address().port+'/modules/chronicles-v056.html',{waitUntil:'domcontentloaded'});
    await page.fill('#search','Khamsin');
    await page.click('#beginBtn');
    const expectPage=async n=>page.waitForFunction(n=>{
      const d=document.getElementById('sceneArt').dataset;
      return d.sceneKey==='core__khamsin:intro:'+n&&d.artReady==='true'&&d.portraitReady==='true';
    },n);
    await expectPage(0);
    await page.click('#nextBtn');
    await expectPage(1);
    if(process.env.CQC_CAPTURE)await page.screenshot({path:join(process.env.CQC_CAPTURE,'lecture-'+width+'.jpg'),quality:80});
    await page.click('#illustrationBtn');
    await page.waitForSelector('.art-viewer canvas[data-art-ready=true][data-portrait-ready=true]');
    await page.click('#artBackdrop');
    await page.waitForSelector('.art-viewer canvas[data-art-ready=true]');
    await page.click('#artBackdrop');
    await page.click('#artNext');
    await page.waitForSelector('.art-viewer canvas[data-scene-key="core__khamsin:intro:2"][data-art-ready=true]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#modal',{state:'hidden'});
    await expectPage(1);
    assert.deepEqual(errors,[]);
    console.log('OK',width,height);
    await page.close();
  }
}finally{await browser.close();server.close();}
