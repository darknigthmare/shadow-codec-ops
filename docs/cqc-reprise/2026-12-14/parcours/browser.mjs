// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/parcours/browser.mjs
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const unit='archive__xof_hospital_1984';
const baseUnit='completion44__xof_trooper_44';
const hammer='pass19__hammerhead_mgr';
const modes=['battle-operations-v053','arcade-chronicles-v055','chronicles-v056','combat-academy-v053','finisher-archive-v053','support-network-v053'];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/modules/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const errors=[];
  let reference;
  for(const mode of modes){
    console.log('Chargement',mode);
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(90000);
    page.on('pageerror',e=>errors.push(mode+' '+e.message));
    await page.goto(base+mode+'.html',{waitUntil:'domcontentloaded'});
    const ids=await page.evaluate(()=>{
      const api=window.__CQC053Operations||window.__CQC053Arcade||window.__CQC053Academy||
        window.CQC56||window.__CQC053Finishers||window.__CQC053Support;
      return (api.fighters||api.profiles||api.data.fighters).map(f=>f.uid);
    });
    assert.equal(ids.length,381);
    assert.equal(new Set(ids).size,381);
    assert.ok(ids.includes(unit)&&ids.includes(baseUnit));
    if(reference)assert.deepEqual([...ids].sort(),reference);
    if(mode.startsWith('battle')){
      await page.evaluate(uid=>{__CQC053Operations.startRun('survival',uid);document.querySelector('#runFight').click();},unit);
    }else if(mode.startsWith('arcade')){
      const path=await page.evaluate(({unit,hammer})=>{
        const A=__CQC053Arcade;
        A.startRoute(hammer);
        document.querySelector('#storyFight').click();
        return [A.data.profiles[unit],A.data.profiles[hammer]];
      },{unit,hammer});
      for(const p of path)assert.equal(p.matches.length,8);
      assert.equal(new Set(path[0].matches.map(m=>m.opponent)).size,8);
    }else if(mode.startsWith('chronicles')){
      const path=await page.evaluate(uid=>{
        CQC56.select(uid);CQC56.begin(uid);CQC56.advance();CQC56.advance();
        return CQC56.data.stories[uid];
      },unit);
      assert.equal(path.game,'tpp');
      assert.deepEqual([path.intro[0].visual.set,path.outro[0].visual.set],['desert','endings-desert58']);
      // A cold embedded engine can exceed the game's initial 12-second
      // handshake on a loaded QA host. Exercise the normal saved retry path.
      await page.waitForFunction(()=>CQC56.snapshot().ready||document.querySelector('#modal').open);
      if(await page.locator('#modal[open]').count()){
        const status=await page.evaluate(()=>CQC56.snapshot());
        assert.equal(status.profile.active.uid,unit);
        assert.equal(status.profile.active.phase,'pre');
        assert.equal(status.diagnostics.timeouts,1);
        console.log('Chargement initial lent, reprise au même duel');
        await page.waitForFunction(()=>document.querySelector('#engine').contentWindow?.__CQC055Versus?.fighters.length===381);
        await page.click('#modalActions button');
        await page.evaluate(()=>CQC56.advance());
      }
      assert.equal(path.edition,'simulation');
      assert.equal(new Set(path.route.map(f=>f.opponent)).size,8);
    }else if(mode.startsWith('combat')){
      await page.waitForFunction(uid=>window.__CQC053Academy.currentProfile(uid)?.trials.length===8,unit);
      await page.evaluate(uid=>{
        const A=__CQC053Academy,p=A.currentProfile(uid);A.launchTrial(p,p.trials[0]);
      },unit);
    }else if(mode.startsWith('finisher')){
      const finisherIDs=await page.evaluate(uid=>{
        const archive=__CQC053Finishers;archive.select(uid);
        return archive.data.profiles[uid].finishers.map(f=>f.id);
      },unit);
      assert.deepEqual(finisherIDs,[1,2,3,4].map(i=>unit+'::finisher'+i));
    }else{
      await page.evaluate(()=>document.querySelector('#opGrid .op-card').click());
      assert.equal(await page.locator('#leadSelect option[value="'+unit+'"]').count(),1);
      await page.selectOption('#leadSelect',unit);
      await page.click('#briefStart');
      await page.waitForFunction(uid=>window.__CQC053Support.getState()?.lead.uid===uid&&
        window.CQC_SUPPORT_NATIVE_ACTORS.diagnostics().lastLead?.uid===uid,unit);
    }
    if(modes.indexOf(mode)<4){
      const uid=mode.startsWith('arcade')?hammer:unit;
      await page.waitForFunction(uid=>{
        const v=document.querySelector('#engine,#fightFrame')?.contentWindow?.__CQC055Versus;
        return v?.getState()?.a.f.uid===uid;
      },uid);
      const actual=await page.evaluate(()=>{
        const w=document.querySelector('#engine,#fightFrame').contentWindow,v=w.__CQC055Versus;
        const uid=v.getState().a.f.uid;
        return {ids:v.fighters.map(f=>f.uid),uid,art:w.CQC_COMBAT_SPRITES.getEntry(uid)?.actions.idle.frames[0].file,
          machine:w.CQC_PASS18_MACHINES.has(uid)};
      });
      reference=actual.ids.sort();
      assert.deepEqual([...ids].sort(),reference);
      if(uid===unit)assert.equal(actual.art,'assets/combat-sprites-xof-1984/right.png');
      else assert.ok(actual.machine);
      // Each missing Operations entry must cross the menu/engine boundary.
      const extras=mode.startsWith('battle')?[hammer,'pass19__raptor_mgr','pass19__fenrir_mgr','pass40__raiden_r00']:
        mode.startsWith('arcade')?[unit]:[];
      for(const uid of extras){
        console.log(mode,uid);
        await page.evaluate(uid=>{
          if(window.__CQC053Operations){
            __CQC053Operations.startRun('survival',uid);
            document.querySelector('#runFight').click();
          }else{
            __CQC053Arcade.startRoute(uid);
            document.querySelector('#storyFight').click();
          }
        },uid);
        await page.waitForFunction(uid=>{
          const w=document.querySelector('#fightFrame').contentWindow;
          const fighter=w.__CQC055Versus.getState()?.a.f;
          return fighter?.uid===uid&&(w.CQC_PASS18_MACHINES.has(uid)||w.CQC_COMBAT_SPRITES.getEntry(uid)?.uid===uid);
        },uid);
      }
    }
    console.log(mode,ids.length,'OK');
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();server.close();
}
