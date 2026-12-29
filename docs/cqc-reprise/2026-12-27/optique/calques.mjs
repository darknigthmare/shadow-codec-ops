// Inspect the real wardrobe, with its own sound graph and shot layer.
// Use a controlled game-frame clock for the archive only.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const dir=process.env.CQC_CAPTURE;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:1250,height:840},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(155000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.addInitScript(()=>{
    if(window===top){
      const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
      let cursor,serial=0,now=1000;
      const native=performance.now.bind(performance);
      Object.defineProperty(performance,'now',{value:()=>cursor?now:native(),configurable:true});
      window.requestAnimationFrame=fn=>{
        if(fn.name!=='advance')return raf(fn);
        if(!cursor)now=native();
        cursor=fn;return --serial;
      };
      window.cancelAnimationFrame=id=>{
        if(id===serial){cursor=null;return;}
        cancel(id);
      };
      window.stepCodex=(count,dt=1000/60+.001)=>{
        for(let i=0;i<count&&cursor;i++){
          const frame=cursor;
          frame(now+=dt);
        }
      };
    }else{
      const ctxs=[],notes=[],active=new Set(),graph=new WeakMap();
      const Native=AudioContext;
      window.AudioContext=class extends Native{
        constructor(...args){super(...args);ctxs.push(this);}
      };
      const a=AudioBufferSourceNode.prototype,wire=AudioNode.prototype.connect;
      const go=a.start,cut=a.stop;
      AudioNode.prototype.connect=function(node,...args){graph.set(this,node);return wire.call(this,node,...args)};
      a.start=function(at){
        const pan=graph.get(this),bus=graph.get(pan),gain=graph.get(bus);
        const release=()=>active.delete(this);
        active.add(this);this.addEventListener('ended',release,{once:true});
        const data=this.buffer.getChannelData(0);
        let code=0;
        for(let i=0;i<data.length;i+=7)code=Math.imul(code^Math.round(data[i]*32767),16777619)>>>0;
        notes.push({tick:+parent.document.getElementById('tenue-tick')?.value,
          code,at,clock:this.context.currentTime,rate:this.playbackRate.value,
          pan:pan?.pan?.value,gain:gain?.gain?.value,ctx:ctxs.indexOf(this.context)});
        window.takeSound?.(this.buffer,notes.at(-1));
        return go.call(this,at);
      };
      a.stop=function(...args){active.delete(this);return cut.call(this,...args)};
      window.report=()=>({devices:ctxs.map(d=>d.state),notes,active:active.size});
    }
  });
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.bringToFront();
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const el=id=>page.locator('#tenue-'+id),tap=id=>el(id).tap();
  const report=()=>page.evaluate(()=>document.getElementById('fightFrame').contentWindow.report());
  const step=(n,dt)=>page.evaluate(([n,dt])=>window.stepCodex(n,dt),[n,dt]);
  const ready=uid=>page.waitForFunction(uid=>{
    const a=document.getElementById('tenue-plan');
    return a.dataset.ready==='true'&&(!uid||a.dataset.uid===uid)
  },uid);
  await tap('open');await ready();
  await el('speed').selectOption('1');
  const uid='core__meryl_mgs1';
  await el('fighter').selectOption(uid);
  await ready(uid);
  const scene=()=>page.evaluate(()=>{
    const d=id=>document.getElementById('tenue-'+id),t=d('tick');
    const data=canvas=>{
      const c=document.createElement('canvas');c.width=420;c.height=390;
      const scan=c.getContext('2d',{willReadFrequently:true});
      scan.drawImage(canvas,0,0,420,390);
      const px=new Uint32Array(scan.getImageData(0,0,420,390).data.buffer);
      let hash=0,samples=0;
      for(let j=0;j<px.length;j++)if(px[j]>>>24){
        hash=Math.imul(hash^j^px[j],16777619)>>>0;samples++;
      }
      return {hash,samples};
    };
    const plan=d('plan'),veil=d('overlay'),a=plan.getBoundingClientRect(),b=veil.getBoundingClientRect();
    const images=data(plan),layer=data(veil);
    return {tick:+t.value,playing:d('play').textContent==='Pause',images,layer,visible:!veil.hidden,
      alignment:Math.max(...['x','y','width','height'].map(k=>Math.abs(a[k]-b[k])))};
  });
  const scrub=t=>page.evaluate(t=>{
    const track=document.getElementById('tenue-tick');track.value=t;track.dispatchEvent(new Event('input'));
  },t);
  async function toggle(){
    await tap('effects');
    await page.waitForFunction(()=>!document.getElementById('tenue-effects').hasAttribute('aria-busy'));
  }
  await el('move').selectOption('super');
  await step(35);
  await scrub(35);
  const original=await scene();
  assert.ok(original.images.samples>500&&original.layer.samples===0&&!original.visible);
  assert.deepEqual((await report()).notes,[]);
  await page.evaluate(()=>document.getElementById('tenue-ecoute').click());
  assert.equal(await el('ecoute').getAttribute('aria-pressed'),'false');
  // Hold a real load longer than a short local paint. There must be no
  // partial shell on a paused frame, even when the network is very slow.
  await page.evaluate(()=>{
    const w=document.getElementById('fightFrame').contentWindow,v=w.CQC_CODEX_VISEE;
    const gate=new Promise(r=>window.releaseOverlay=r);
    w.CQC_CODEX_VISEE={...v,prepare:async fighter=>{
      const loaded=await v.prepare(fighter);
      await gate;
      return loaded;
    }};
  });
  await tap('effects');
  await page.waitForTimeout(600);
  assert.equal(await el('effects').getAttribute('aria-busy'),'true');
  assert.equal((await scene()).layer.samples,0);
  await scrub(41);assert.equal((await scene()).tick,41);
  await scrub(35);
  await page.evaluate(()=>window.releaseOverlay());
  await page.waitForFunction(()=>!document.getElementById('tenue-effects').hasAttribute('aria-busy'));
  const current=await scene();
  assert.ok(current.visible&&current.layer.samples>0&&current.alignment===0,JSON.stringify(current));
  assert.deepEqual(original.images,current.images);
  await tap('ecoute');
  assert.equal(await el('ecoute').getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>document.getElementById('fightFrame').contentWindow.report().devices.includes('running'));
  for(const [w,h] of [[1250,840],[844,390],[320,568],[480,320]]){
    await page.setViewportSize({width:w,height:h});
    await scrub(35);const shot=await scene();
    assert.deepEqual(shot.images,original.images);
    assert.deepEqual(shot.layer,current.layer);
    assert.ok(shot.alignment===0,JSON.stringify(shot));
    await tap('focus');assert.equal((await scene()).alignment,0);
    await tap('focus');
    await scrub(0);assert.equal((await scene()).layer.samples,0);
    rows.push({w,h,shot});
  }
  await page.setViewportSize({width:1250,height:840});
  assert.equal((await report()).notes.length,0);
  await tap('play');
  await step(65);
  const shots=await report();
  assert.deepEqual(shots.notes.map(n=>n.tick),[0,35,41,47,53,59,65]);
  const live=await scene();
  assert.ok(live.playing&&live.tick===65,JSON.stringify(live));
  assert.ok(live.layer.samples>0);
  await tap('play');
  await step(45);
  assert.equal((await report()).active,0);
  assert.equal((await report()).notes.length,7);
  for(const t of [59,53,47,41,35,0,35]){
    await scrub(t);
    const frame=await scene();
    assert.equal(frame.layer.samples>0,t!==0);
    assert.equal(frame.tick,t);
    if(t===35)assert.deepEqual(frame.layer,current.layer);
  }
  await tap('face');
  const opposite=await scene();
  assert.ok(opposite.layer.samples>0&&opposite.layer.hash!==current.layer.hash);
  assert.equal((await report()).notes.length,7);
  await toggle();
  const masked=await scene();
  assert.equal(masked.layer.samples,0);
  assert.deepEqual(masked.images,opposite.images);
  await toggle();assert.deepEqual((await scene()).layer,opposite.layer);
  await tap('jump');await scrub(17);
  assert.equal((await scene()).layer.samples,0);
  await tap('jump');assert.deepEqual((await scene()).layer,opposite.layer);
  await toggle();await tap('ecoute');
  assert.equal(await el('ecoute').getAttribute('aria-pressed'),'false');
  assert.ok((await report()).devices.every(s=>s==='closed'));
  await tap('close');await tap('open');await ready();
  assert.equal(await el('effects').getAttribute('aria-pressed'),'false');
  assert.equal(await el('ecoute').getAttribute('aria-pressed'),'false');
  assert.equal((await scene()).layer.samples,0);
  await tap('close');
  console.log('Effets et écoute',JSON.stringify({shots:shots.notes.map(n=>[n.tick,n.code]),current,dimensions:rows.length}));
  assert.deepEqual(errors,[]);
}finally{
  if(dir)await writeFile(dir+'/calques.json',JSON.stringify({rows,errors}));
  await browser.close();server.close();
}
