/* Read the playable roster with the optional original fighter enabled. */
import { chromium, server } from '../../../2026-12-12/scale/archive/local-browser.mjs';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    headless:true,args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage();
  const url='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html?original=parallaxe';
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters?.every(f=>f.combat?.signature?.name));
  const data=await page.evaluate(()=>window.__CQC055Versus.fighters.map(({uid,name,ep,role,archetype,combat})=>
      ({uid,name,ep,role,archetype,combat})));
  process.stdout.write(JSON.stringify(data));
} finally {
  await browser?.close();
  server.close();
}
