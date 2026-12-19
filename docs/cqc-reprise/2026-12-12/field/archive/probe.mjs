/* Replay the exact local, byte-pinned wardrobe paths. No remote asset loads. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium, server } from '../../scale/archive/local-browser.mjs';
const root=new URL('../../../../../',import.meta.url),library='public/cqc/src/cqc-pass19-native-wardrobe-library.js';
const before=process.argv.includes('--before');
const commit='750e310e93582190db0c1a6689191f3e3da47e08';
const source=before ? execFileSync('git',['show',commit+':'+library],{cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}) : await readFile(new URL(library,root));
const actors=['core__eva_mgs3','core__johnny_mgs4'];
const sessions={};
const report={baseline:before?commit:null,sourceSHA256:createHash('sha256').update(source).digest('hex'),sessions};
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for(const [mode,path] of [['versus','unified-versus-v055.html'],['core','core-v032.html']]){
    const page=await browser.newPage(),errors=[];
    const result=sessions[mode]={};
    let pause=null;
    const loads=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if(!url.startsWith(base))return r.abort();
      if(url===base+'src/cqc-pass19-native-wardrobe-library.js')return r.fulfill({contentType:'text/javascript',body:source});
      if(/combat-costumes-pass21\/core__(?:eva_mgs3|johnny_mgs4)\/retro\//.test(url)){
        loads.push(url.slice(base.length));
        if(pause&&url.includes('/core__eva_mgs3/')&&url.endsWith('.json')){
          pause.reached();await pause.gate;
        }
      }
      return r.continue();
    });
    async function boot(){
      loads.length=0;
      await page.goto(base+'modules/'+path,{waitUntil:'domcontentloaded',timeout:90000});
      await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
      await page.evaluate(([a,b])=>{
        if(window.__CQC055Versus)window.__CQC055Versus.select(a,b);
        else{
          document.querySelector('[data-player="'+a.slice(6)+'"]').click();
          const p2=document.getElementById('opponent');
          p2.value=b.slice(6);p2.dispatchEvent(new Event('change'));
        }
      },actors);
    }
    async function readState(){
      await page.waitForFunction(()=>CQC_NATIVE_WARDROBE.statistics().pendingSlots.every(s=>!s));
      return page.evaluate(actors=>actors.map((uid,slot)=>{
        const id='retro-msx',lib=CQC_NATIVE_WARDROBE;
        const {ready,published,state}=lib.state(uid,id);
        const chosen=CQC_COSTUMES_PASS17.chosen(slot,uid);
        const input=document.querySelector('#mobile-costume-p'+(slot+1)+'-pass17');
        const journal=JSON.parse(localStorage.getItem('cqc-native-wardrobe-journal-v1')).slots[slot][uid];
        const sprite=CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite;
        const views=sprite?[sprite.actions.idle.frames[0],sprite.oppositeActions.idle.frames[0]].map(frame=>frame.sha256):[];
        return {uid,slot,chosen,input:input.value,state,ready,published,journal:journal||null,views};
      }),actors);
    }
    await boot();
    const equip=await page.evaluate(actors=>Promise.all(actors.map((uid,slot)=>CQC_NATIVE_WARDROBE.select(slot,uid,'retro-msx'))),actors);
    assert.ok(equip.every(s=>s.committed));
    result.equipped=await readState();
    for(const s of result.equipped){
      assert.equal(s.chosen,'retro-msx');assert.equal(s.input,s.chosen);
      assert.equal(new Set(s.views).size,2);assert.ok(s.ready&&s.published);
    }
    await boot();result.reopened=await readState();
    result.localRequestsOnResume=[...loads].sort();
    if(before){
      assert.ok(result.reopened.every(s=>s.chosen==='original'&&s.state==='dormant'&&s.journal?.id==='retro-msx'));
    }else{
      assert.deepEqual(result.reopened,result.equipped);
      // A stale journal cannot be silently reattached to a new source.
      await page.evaluate(uid=>{
        const key='cqc-native-wardrobe-journal-v1',journal=JSON.parse(localStorage.getItem(key));
        journal.slots[0][uid].metadataSHA256='0'.repeat(64);
        localStorage.setItem(key,JSON.stringify(journal));
      },actors[0]);
      await boot();const stale=await readState();
      assert.equal(stale[0].state,'dormant');assert.equal(stale[0].chosen,'original');
      assert.deepEqual(stale[1],result.equipped[1]);
      assert.ok(!loads.some(url=>url.includes('/core__eva_mgs3/')));
      result.stalePin=stale.map(s=>s.chosen);
      // Restore the legitimate preference, then change P1 while its verified
      // source is in flight. The slower response must not undo the new choice.
      assert.ok(await page.evaluate(async uid=>(await CQC_NATIVE_WARDROBE.select(0,uid,'retro-msx')).committed,actors[0]));
      let open,release;
      const transport=new Promise(r=>open=r);
      pause={reached:open,gate:new Promise(r=>release=r)};
      await boot();
      let timeout;
      try{
        await Promise.race([transport,new Promise((_,fail)=>timeout=setTimeout(()=>fail(Error(mode+' metadata not requested')),15000))]);
        assert.equal(await page.evaluate(uid=>CQC_COSTUMES_PASS17.select(0,uid,'original'),actors[0]),true);
      }finally{clearTimeout(timeout);release();pause=null;}
      const changed=await readState();
      assert.equal(changed[0].chosen,'original');
      assert.equal(changed[0].journal,null);
      assert.deepEqual(changed[1],result.equipped[1]);
      result.newIntent=changed.map(s=>s.chosen);
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  await writeFile(new URL(before?'before.json':'after.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log(before?'Original bug reproduced in both clients':'Both slots restored in both clients. Stale pins and superseded choices rejected.');
}finally{
  await browser?.close();
  server.close();
}
