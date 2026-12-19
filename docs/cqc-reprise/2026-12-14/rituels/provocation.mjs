// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/provocation.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // The harness steps the actual local mode explicitly, independently of RAF jitter.
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  const capture=async name=>{
    if(process.env.CQC_MATCH_PHOTOS)await page.screenshot({path:process.env.CQC_MATCH_PHOTOS+'/'+name+'.jpg',quality:88});
  };
  const load=async suffix=>{
    await page.goto(base+suffix,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>window.__CQC055Versus?.fighters && window.CQC_RITUELS_MATCH &&
      window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:90000});
  };
  await load('');
  await page.evaluate(async()=>{
    const v=window.__CQC055Versus;
    document.querySelector('#rounds').value='1';
    v.setFinisherMode('off');
    await v.start('archive__paz','archive__raiden_vr',0,'local');
    const s=v.getState();
    if(!s||s.b.ai)throw Error('Local duel unavailable');
    window.tick=n=>{for(let i=0;i<n;i++)v.advance(1000/60);v.draw()};
    window.ages=()=>[v.getState().a,v.getState().b].map(p=>window.CQC_PROVOCATION.age(v.getState(),p));
    window.seen=[];
    const c=document.querySelector('#game').getContext('2d'),draw=c.fillText.bind(c);
    c.fillText=(line,...args)=>{
      if([s.a,s.b].some(p=>window.CQC_REPLIQUES[p.f.uid]===line))window.seen.push(line);
      draw(line,...args);
    };
    window.tick(s.phaseT);
  });
  const tick=frames=>page.evaluate(n=>{window.tick(n);return window.ages()},frames);
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Digit2');
  assert.deepEqual(await tick(10),[9,9]);
  assert.equal(await page.evaluate(()=>new Set(window.seen).size),2);
  await capture('provocation');
  await page.evaluate(()=>window.__CQC055Versus.pause(true));
  assert.deepEqual(await tick(20),[9,9]);
  await page.evaluate(()=>window.__CQC055Versus.pause(false));
  await page.keyboard.down('ArrowRight');
  assert.deepEqual(await tick(1),[null,10]);
  await page.keyboard.up('ArrowRight');
  assert.deepEqual(await tick(62),[null,null]);
  await tick(100);
  // Gamepad 2, Select held. Only one gesture may start.
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,{connected:true,buttons:{8:{pressed:true}}}]});
  });
  assert.deepEqual(await tick(2),[null,1]);
  assert.deepEqual(await tick(154),[null,null]);
  await page.evaluate(()=>{delete navigator.getGamepads});
  await page.setViewportSize({width:668,height:360});
  await page.locator('#tauntBtn').tap();
  assert.deepEqual(await tick(3),[2,null]);
  await capture('provocation-mobile');
  await page.setViewportSize({width:375,height:750});
  await page.evaluate(()=>window.__CQC055Versus.draw());
  await capture('provocation-portrait');
  await page.keyboard.press('KeyJ');
  assert.deepEqual(await tick(1),[null,null]);
  const replay=await page.evaluate(()=>{
    const v=window.__CQC055Versus,s=v.getState();
    s.b.life=0;window.tick(1);window.tick(s.phaseT);
    return v.getLastReplay();
  });
  assert.ok(replay?.frames.length);
  await page.evaluate(async rep=>{
    const v=window.__CQC055Versus;
    await v.startReplay(rep);
    window.tick(v.getState().phaseT);
  },replay);
  assert.deepEqual(await tick(10),[9,9]);
  assert.deepEqual(await tick(1),[null,10]);
  assert.deepEqual(await tick(164),[null,1]);
  assert.deepEqual(await tick(157),[2,null]);
  assert.deepEqual(errors,[]);
  console.log('Two simultaneous lines, pause, interruption, gamepad edge, small-screen button and replay match.');
}finally{
  await browser?.close();
  server.close();
}
