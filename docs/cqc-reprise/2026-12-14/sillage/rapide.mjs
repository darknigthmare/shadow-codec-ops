// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sillage/rapide.mjs
// Real roster clicks, in particular the overlap between both players' choices.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const meryl='core__meryl_mgs1',olga='core__olga_ninja',snake='core__snake_mgs2';
const eva='core__eva_mgs3',ocelot='core__ocelot_mgs2',retro='retro-msx';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CQC_BROWSER_PATH||process.env.CHROMIUM_PATH||
      (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.evaluate(async ({meryl,olga,snake,eva,ocelot,retro})=>{
    const api=CQC_COMBAT_SPRITES,draw=api.drawFitted;
    window.portraitDraws=new WeakMap();
    api.drawFitted=function(ctx,f,box,face){
      const ok=draw.apply(this,arguments);
      if(ok&&/^p[12]Portrait$/.test(ctx.canvas.id))portraitDraws.set(ctx.canvas,[f.uid,f.costume||'original',face]);
      return ok;
    };
    for(const uid of [meryl,olga,snake,eva,ocelot]){
      for(const face of [1,-1])if(!await api.whenReady(uid,{face}))throw Error(uid);
    }
    if(!await api.whenReady(meryl,{face:1,costume:retro}))throw Error(retro);
    __CQC055Versus.select(meryl,olga);
  },{meryl,olga,snake,eva,ocelot,retro});
  // JS layers and native keyframes must advance on the same clock on slow CI.
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate',{playbackRate:0});
  await page.clock.install({time:new Date('2026-12-15T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-15T12:00:02Z'));
  await page.evaluate(()=>{
    const origins=new WeakMap();
    window.syncAnimations=()=>{
      const now=performance.now();
      for(const animation of document.getAnimations()){
        if(!origins.has(animation))origins.set(animation,now);
        animation.currentTime=now-origins.get(animation);
      }
    };
    // Sample the actual painted canvases. A visible element alone may be a
    // smooth background, a faded previous model or a still empty next layer.
    window.ink=side=>{
      const host=document.getElementById('p'+side+'Portrait').parentElement;
      let edges=0;
      for(const c of host.querySelectorAll('canvas')){
        const css=getComputedStyle(c);
        if(!c.offsetWidth||css.visibility!=='visible'||+css.opacity<.08)continue;
        const {width:w,height:h}=c,data=c.getContext('2d').getImageData(0,0,w,h).data;
        for(let y=0;y<h;y+=2)for(let x=1;x<w;x+=2){
          const i=4*(y*w+x);
          if(data[i+3]>20&&Math.abs(data[i]-data[i-4])+Math.abs(data[i+1]-data[i-3])+
              Math.abs(data[i+2]-data[i-2])>56)edges++;
        }
      }
      return edges;
    };
  });
  async function advance(ms){
    if(ms)await page.clock.runFor(ms);
    await page.evaluate(()=>syncAnimations());
  }
  const click=async selector=>{
    const target=page.locator(selector);
    await target.scrollIntoViewIfNeeded();
    const point=await target.evaluate(button=>{
      const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return button.contains(document.elementFromPoint(x,y))?[x,y]:null;
    });
    assert.ok(point,'Bouton inaccessible '+selector);
    await page.mouse.click(...point);
    await advance(0);
  };
  const pick=uid=>click('#roster button[data-uid="'+uid+'"]');
  const rest=async (a,b,costume='original')=>{
    const actual=await page.evaluate(()=>{
      if(document.querySelector('.cqc-transition,.cqc-selection-cue'))throw Error('Calque résiduel');
      return [1,2].map(i=>{
        const c=document.getElementById('p'+i+'Portrait'),box=c.getBoundingClientRect();
        if(box.width<1||box.height<1||box.right>innerWidth+1||box.left< -1||
          box.bottom>innerHeight+1||box.top< -1||c.dataset.artState!=='ready'||!ink(i))
          throw Error('Portrait J'+i+' '+innerWidth+' '+JSON.stringify(box));
        return portraitDraws.get(c);
      });
    });
    assert.deepEqual(actual,[[a,costume,1],[b,'original',-1]]);
  };
  for(const [width,height] of [[1280,720],[390,844],[320,640],[844,390],[900,768],[901,768]]){
    const mobile=width<=900;
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width,height});
    await page.evaluate(([a,b])=>{
      CQC_COSTUMES_PASS17.select(0,a,'original');
      __CQC055Versus.select(a,b);
    },[meryl,olga]);
    await advance(120);await rest(meryl,olga);
    const controls=await page.evaluate(()=>[1,2].map(side=>{
      const id='costume-p'+side+'-pass17';
      return [id,'mobile-'+id].filter(key=>document.getElementById(key)?.offsetWidth);
    }));
    assert.deepEqual(controls,[1,2].map(i=>[(mobile?'mobile-':'')+'costume-p'+i+'-pass17']),
      width+' · un seul sélecteur visible par joueur');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await advance(32);
    const side=i=>click((mobile?'#mobileP':'#slotP')+i);
    await side(1);await pick(snake);await advance(290);
    await page.evaluate(uid=>{
      window.firstExit=document.querySelector('.cqc-depart[data-player="1"]');
      window.firstEffects=document.querySelector('#roster [data-uid="'+uid+'"] canvas').getAnimations();
    },snake);
    await side(2);await pick(eva);await advance(16);
    assert.ok(await page.evaluate(()=>firstExit?.isConnected&&firstEffects.every(a=>a.effect.target.isConnected)&&
      document.querySelector('.cqc-depart[data-player="2"]')!==null),width+' · départ J1 interrompu par J2');
    await advance(250);
    await page.evaluate(()=>{window.secondExit=document.querySelector('.cqc-depart[data-player="2"]')});
    await pick(eva);await advance(16);
    assert.ok(await page.evaluate(()=>secondExit?.isConnected),width+' · même choix redémarré');
    await advance(960);
    assert.deepEqual(await page.evaluate(()=>[1,2].map(i=>
      document.querySelector('.cqc-entree[data-player="'+i+'"]')?.dataset.uid)),[snake,eva]);
    await advance(1950);await rest(snake,eva);
    // Previously 14 clicks kept the same invisible exit alive for >1 s.
    let longest=0,gap=0;
    if(width===1280||width===390){
      await side(1);
      for(let i=0;i<14;i++){
        await pick([meryl,snake,olga,ocelot][i%4]);await advance(96);
        const [left,right]=await page.evaluate(()=>[ink(1),ink(2)]);
        assert.ok(right>0,'Effacement de J2');
        gap=left?0:gap+96;
        longest=Math.max(longest,gap);
      }
      assert.ok(longest<480,width+' · portrait vide pendant '+longest+' ms');
      await advance(3100);await rest(snake,eva);
    }
    // The compact UI used to animate the unchanged roster image instead
    // of the equipped artwork. A mirror match must keep both looks distinct.
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(uid=>__CQC055Versus.select(uid,uid),meryl);
    await advance(64);await rest(meryl,meryl);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.selectOption('#'+(mobile?'mobile-':'')+'costume-p1-pass17',retro);
    await advance(1450);await rest(meryl,meryl,retro);
    console.log(width+'×'+height+' · J1/J2 à 290 ms, double clic, duel miroir, tenue Rétro',
      width===1280||width===390?' · rafale, interruption maximale '+longest+' ms':'');
  }
  // A third choice with a cold sheet must retain the exact visible
  // outgoing pixels, never the second choice hidden under that exit.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(([a,b])=>{
    CQC_COSTUMES_PASS17.select(0,a,'original');
    __CQC055Versus.select(a,b);
  },[meryl,olga]);
  await advance(100);await rest(meryl,olga);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const pending='archive__raiden_vr';
  const file=await page.evaluate(uid=>CQC_COMBAT_SPRITES.getEntry(uid).actions.idle.frames[0].file,pending);
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route('**/'+file,async route=>{await gate;await route.continue()});
  try{
    await click('#slotP1');await pick(snake);await advance(96);
    await page.evaluate(()=>{
      const previous=document.querySelector('.cqc-depart[data-player="1"]');
      window.previousPixels=previous.toDataURL();
      if(previousPixels===document.getElementById('p1Portrait').toDataURL())throw Error('Sortie absente');
    });
    await page.evaluate(([a,b])=>__CQC055Versus.select(a,b),[pending,olga]);
    await advance(950);
    assert.ok(await page.evaluate(()=>document.getElementById('p1Portrait').dataset.artState==='loading'&&
      document.querySelector('.cqc-depart[data-hold]')?.toDataURL()===previousPixels));
  }finally{release()}
  assert.ok(await page.evaluate(uid=>CQC_COMBAT_SPRITES.whenReady(uid,{face:1,action:'idle'}),pending));
  await advance(2400);await rest(pending,olga);
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
