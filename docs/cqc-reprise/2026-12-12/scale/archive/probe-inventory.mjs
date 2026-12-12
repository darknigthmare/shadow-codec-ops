import { chromium, server } from './local-browser.mjs';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const expected = new Set(['core__end:zombie','core__volgin:zombie',
  'completion__mk2_mgs4:retro-msx','completion__dwarf_gekko_mgs4:retro-msx']);
const report = {};
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for (const [scope, query] of [['standard',''],['optin','?original=parallaxe']]) {
    const source = new URL('../../../2026-12-10/cyborg20/qa-browser/final-'+scope+'-runtime.json',import.meta.url);
    const previous = JSON.parse(await readFile(source,'utf8'));
    const before = new Set(previous.variants.map(row=>row.uid+':'+row.id));
    const page = await browser.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base+'modules/unified-versus-v055.html'+query,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    const { roster, keys } = await page.evaluate(()=>{
      const roster = __CQC055Versus.fighters.map(f=>f.uid);
      const keys = new Set();
      for (const uid of roster) {
        const choices = [...CQC_COSTUMES_PASS17.optionsFor(uid), ...CQC_NATIVE_WARDROBE.availableFor(uid)];
        for(const row of choices) if(row.id!=='original')keys.add(uid+':'+row.id);
      }
      return {roster,keys:[...keys].sort()};
    });
    const after = new Set(keys);
    const added = keys.filter(k=>!before.has(k));
    const lost = [...before].filter(k=>!after.has(k));
    assert.deepEqual(roster, previous.rows.map(r=>r.uid));
    assert.deepEqual(lost, []);
    assert.deepEqual(new Set(added),expected);
    report[scope]={roster:roster.length,before:before.size,after:after.size,added,lost};
    await page.close();
  }
  console.log(JSON.stringify(report,null,2));
} finally { await browser?.close();server.close(); }
