import { chromium, server } from '../../scale/archive/local-browser.mjs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/battle.html?mode=';
const report={chromium:browser.version(),training:[],other:[],errors:[]};
async function training(touch) {
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(15000);
  page.on('pageerror',err=>report.errors.push(err.message));
  const click=sel=>touch?page.tap(sel):page.click(sel);
  const snap=()=>page.evaluate(()=>window.VeilbreakBattle.snapshot());
  const mode=which=>page.waitForFunction(which=>window.VeilbreakBattle.snapshot().dojo?.mode===which,which);
  const shot=name=>page.screenshot({path:join(import.meta.dirname,name+'.jpg'),quality:83});
  await page.goto(base+'training&seed=37');
  await page.locator('#fighterHUD').waitFor();
  await mode('idle');
  const start=await snap(),views=[];
  if (touch) {
    for(const [width,height] of [[568,320],[667,375],[844,390],[320,520],[390,844]]){
      await page.setViewportSize({width,height});
      const result=await page.evaluate(()=>{
        const issues=[];
        for(const b of document.querySelectorAll('#arena,#trainingTools button,#trainingTools label,.touch-body button')){
          if(b.closest('[hidden]'))continue;
          const r=b.getBoundingClientRect();
          if(r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1||r.height<24||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(b.id||b.textContent);
        }
        return {width:innerWidth,height:innerHeight,issues};
      });
      views.push(result);
      assert.deepEqual(result.issues,[],JSON.stringify(result));
    }
    await click('#dojoButton');
    await click('#dojoRecord');
  } else await page.keyboard.press('r');
  await mode('armed');
  await page.waitForTimeout(100);
  assert.equal((await snap()).dojo.cursor,0);
  if(touch) await click('[data-input=heavy]');
  else {
    await page.keyboard.down('a');
    await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().dojo.cursor>=8);
    await page.keyboard.up('a');
    await page.keyboard.press('j');
  }
  await mode('recording');
  await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().dojo.cursor>14);
  const run=await snap();
  assert.equal(run.actors[0].x,start.actors[0].x);
  assert.equal(run.actors[0].attack,null);
  assert.ok(run.metrics.start>0);
  if(!touch)assert.ok(run.actors[1].x<start.actors[1].x);
  await click('#pauseButton');
  const frozen=await snap();
  await page.waitForTimeout(145);
  assert.equal((await snap()).dojo.cursor,frozen.dojo.cursor);
  await click('#resumeButton');
  await page.waitForFunction(n=>window.VeilbreakBattle.snapshot().dojo.cursor>n,frozen.dojo.cursor);
  if(touch)await shot('prise');
  await click('#dojoButton');
  const saved=await snap();
  assert.ok(saved.paused && saved.dojo.menu && saved.dojo.length>0);
  const log=await page.locator('#dojoLog li').allTextContents();
  assert.ok(log.some(s=>s.includes(touch?'Lourd':'Léger')));
  await page.selectOption('#dojoPlayMode','loop');
  await page.selectOption('#dojoDelay','15');
  await page.waitForTimeout(425);
  await shot(touch?'mobile':'bureau');
  await click('#dojoBack');
  await click('#trainingReset');
  await page.waitForFunction(()=>{const s=window.VeilbreakBattle.snapshot();return !s.loading && s.dojo?.length && !s.paused;});
  assert.equal((await snap()).dojo.length,saved.dojo.length);
  if(touch) {await click('#dojoButton');await click('#dojoPlay');}
  else await page.keyboard.press('p');
  await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().dojo.loops>=1);
  const played=await snap();
  assert.equal(played.dojo.playback,'loop');
  assert.equal(played.dojo.delay,15);
  assert.ok(played.metrics.start>0);
  if(!touch)assert.ok(played.actors[1].x<start.actors[1].x);
  await click('#dojoButton');
  if(!touch){
    await page.selectOption('#dojoPlayMode','reply');
    await page.selectOption('#dojoDelay','0');
    await click('#dojoPlay');
    await mode('waiting');
    await page.keyboard.down('d');
    await page.waitForFunction(()=>{const a=window.VeilbreakBattle.snapshot().actors;return a[1].x-a[0].x<99;});
    await page.keyboard.up('d');
    await page.keyboard.press('j');
    await page.waitForFunction(()=>window.VeilbreakBattle.snapshot().dojo.loops>0);
    const reply=await snap();
    assert.ok(reply.metrics.start>played.metrics.start);
    report.reply={loops:reply.dojo.loops,metrics:reply.metrics};
    await click('#dojoButton');
  }
  await click('#dojoErase');
  assert.equal((await snap()).dojo.length,0);
  assert.ok(await page.isDisabled('#dojoPlay'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!window.VeilbreakBattle.snapshot().paused);
  if(touch)await shot('dojo');
  report.training.push({touch,views,recorded:saved.dojo,pausedAt:frozen.dojo.cursor,log,playback:played.dojo,starts:played.metrics.start,cleared:true});
  await page.close();
}
async function other(mode){
  const page=await browser.newPage();
  page.on('pageerror',err=>report.errors.push(err.message));
  await page.goto(base+mode);
  await page.locator('#fighterHUD').waitFor({timeout:15000});
  for(const key of ['m','p','r'])await page.keyboard.press(key);
  const s=await page.evaluate(()=>window.VeilbreakBattle.snapshot());
  assert.equal(s.dojo,null);
  assert.equal(s.paused,false);
  assert.ok(await page.isHidden('#dojoButton'));
  report.other.push(mode);
  await page.close();
}
try{
  await training(false);
  await training(true);
  await other('local');
  await other('cpu');
  assert.deepEqual(report.errors,[]);
  await writeFile(join(import.meta.dirname,'probe.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report.training.map(x=>[x.touch,x.recorded.length,x.starts]),report.other);
} finally { await browser.close(); server.close(); }
