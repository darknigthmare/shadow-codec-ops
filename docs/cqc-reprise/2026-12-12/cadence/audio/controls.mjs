/* Capture independent keyboard, touch and simulated gamepad calls in the
   actual battle client with a controlled render clock and real Web Audio. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
try{
  const errors=[];
  const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    let loop,now,paused;
    window.requestAnimationFrame=fn=>fn.name==='loop'?(loop=fn,1):raf(fn);
    window.step=count=>{
      if(!now||(paused&&!VeilbreakBattle.snapshot().paused)){now=performance.now();loop(now)}
      while(count>0){
        const ticks=Math.min(count,6);
        loop(now+=ticks*1000/60+.001);count-=ticks;
      }
      const view=VeilbreakBattle.snapshot();paused=view.paused;return view;
    };
    const pad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
    window.button=pressed=>pad.buttons[8].pressed=pressed;
    Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]});
  });
  const query=new URLSearchParams({mode:'local',fighterId:'vb_pale_current',opponentId:'vb_blind_ledger',
    stageId:'vb_stage_dry_dock'});
  await page.goto(base+'battle.html?'+query);
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='intro'&&!VeilbreakBattle.snapshot().loading);
  const tick=count=>page.evaluate(n=>step(n),count);
  const start=await tick(1);
  assert.equal(start.audio.cadence.intro,0);
  await page.keyboard.press('z');
  await page.waitForFunction(()=>VeilbreakBattle.snapshot().audio.context==='running');
  const fight=await tick(115);
  assert.equal(fight.audio.cadence.intro,1);
  assert.equal(fight.phase,'fight');
  await page.keyboard.press('t');
  await page.keyboard.press('Numpad9');
  const keyboard=await tick(1);
  assert.deepEqual(keyboard.cadence.taunts,[0,0]);
  assert.equal(keyboard.audio.cadence.taunt,2);
  await page.keyboard.press('Escape');
  const paused=await tick(10);
  assert.ok(paused.paused);
  assert.equal(paused.audio.active,0);
  assert.equal(paused.frame,keyboard.frame);
  await page.keyboard.press('Escape');
  const pose=await tick(17);
  assert.ok(pose.actors.every(a=>a.pose==='taunt'),JSON.stringify({cadence:pose.cadence,poses:pose.actors.map(x=>x.pose)}));
  await tick(115);
  await page.locator('#tauntButton').tap();
  const touch=await tick(1);
  assert.deepEqual(touch.cadence.taunts,[0,null]);
  assert.equal(touch.audio.cadence.taunt,3);
  await page.evaluate(()=>button(true));
  const gamepad=await tick(1);
  assert.deepEqual(gamepad.cadence.taunts,[1,0]);
  assert.equal(gamepad.audio.cadence.taunt,4);
  const held=await tick(120);
  assert.deepEqual(held.cadence.taunts,[null,null]);
  await page.evaluate(()=>button(false));
  await page.locator('#soundButton').tap();
  await page.keyboard.press('t');
  const muted=await tick(1);
  assert.equal(muted.audio.enabled,false);
  assert.equal(muted.audio.active,0);
  assert.equal(muted.audio.cadence.taunt,4);
  assert.deepEqual(muted.cadence.taunts,[0,null]);
  assert.deepEqual(muted.errors,[]);
  assert.deepEqual(errors,[]);
  const checks=Object.fromEntries(Object.entries({start,fight,keyboard,paused,pose,touch,gamepad,held,muted})
    .map(([label,s])=>[label,{frame:s.frame,phase:s.phase,paused:s.paused,enabled:s.audio.enabled,
      voices:s.audio.cadence,taunts:s.cadence.taunts,poses:s.actors.map(p=>p.pose)}]));
  const report={chromium:browser.version(),agents:muted.actors.map(p=>p.id),checks,errors};
  if(process.argv.includes('--write'))await writeFile(new URL('controls.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log({agents:report.agents,checks:Object.keys(checks),voices:muted.audio.cadence});
}finally{await browser.close();server.close()}
