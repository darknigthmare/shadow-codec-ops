const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
  const html=readFileSync(process.argv[2],'utf8'),errors=[];
  const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page=await browser.newPage({offline:true});
    page.on('pageerror',error=>errors.push(String(error)));
    page.on('request',req=>errors.push(req.url().slice(0,100)));
    await page.setContent(html);
    const targets=[[429,449,468],[429,449,468],[352,368,442]];
    for(const [width,height] of [[320,520],[390,844],[568,272],[844,390],[900,768],[1366,768]]){
      await page.setViewportSize({width,height});
      for(let boss=0;boss<3;boss++){
        await page.locator('#bosses button').nth(boss).click();
        for(let phase=0;phase<3;phase++){
          await page.locator('#phases button').nth(phase).click();
          const obs=await page.evaluate(async()=>{
            const img=document.getElementById('photo');
            await img.decode();
            return [img.naturalWidth,document.documentElement.scrollWidth,
              document.querySelectorAll('button[aria-pressed=true]').length,
              Array.from(document.querySelectorAll('button')).every(b=>b.scrollWidth<=b.clientWidth&&b.clientHeight>=44),
              document.querySelector('#bonus').textContent,Number(document.querySelector('#damage').textContent),
              [...document.querySelectorAll('kbd')].map(k=>k.textContent).join('')];
          });
          assert.deepEqual(obs,[1366,width,2,true,'+'+(10+phase*5)+' %',targets[boss][phase],boss===2?'J':'SJ']);
        }
      }
      if(process.env.GUIDE_SHOTS&&[390,1366].includes(width)){
        await page.screenshot({path:process.env.GUIDE_SHOTS+'/guide-'+width+'.jpg',fullPage:true});
      }
    }
    await page.locator('#bosses button').first().focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#counter').textContent(),'STILT-04 · Phase 3 / 3');
    assert.deepEqual(errors,[]);
    console.log('Guide hors ligne · 3 adversaires, 9 ouvertures, 6 formats, 54 vérifications et sélection clavier');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
