import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const cap=process.env.CQC_CAPTURE,screens=process.env.CQC_LAYOUTS;
const sizes=[[1920,1080],[1366,768],[1024,768],[768,1024],[640,480],[430,932],
  [390,844],[375,667],[360,640],[320,568],[932,430],[844,390],[740,360],[640,360],[568,320]];
const results=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  for(const [mod,slug,api,list] of [
    ['acid31','acid-machines-v031','CQC_ACID_MACHINES_V031',['kodoque','chaioth']],
    ['mgr32','revengeance-machines-v032','CQC_MGR_MACHINES_V032',['ray','grad','excelsus']]
  ]){
    const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
    const acid=mod==='acid31',errors=[];
    const sel=(name)=>'#'+mod+'-'+name;
    const card=(id)=>'[data-'+mod+'-boss="'+id+'"]';
    const action=code=>'.console [data-action="'+code+'"]';
    const shot=async label=>{if(screens)await p.screenshot({path:join(screens,mod+'-'+label+'.jpg'),quality:83});};
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
    await p.route(/^https:/,route=>route.abort());
    await p.addInitScript(()=>{
      let loop,time,token=0;
      const raf=window.requestAnimationFrame.bind(window),clear=window.cancelAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>{
        if(fn.name!=='loop')return raf(fn);
        loop=fn;return --token;
      };
      window.cancelAnimationFrame=id=>{
        if(id===token)loop=null;
        if(id>=0)clear(id);
      };
      window.advance=ticks=>{
        for(let i=0;i<ticks;i++){
          if(!loop)throw Error('Missing loop');
          const fn=loop;
          loop=null;
          fn(time=Math.max(time||0,performance.now())+1000/60);
        }
      };
      window.loopReady=()=>!!loop;
    });
    const data=()=>p.evaluate(api=>window[api].getState(),api);
    const step=ticks=>p.evaluate(n=>advance(n),ticks);
    const tap=key=>p.tap(action(key));
    await p.goto('http://127.0.0.1:'+server.address().port+'/modules/'+slug+'.html',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>CQC_PASS27_ARSENAL_NATIVE_SCENES.diagnostics().backgrounds>0);
    await p.tap(sel('optique'));
    await p.tap('[data-optique-preset=next]');
    await p.tap('#optiqueDialog [type=submit]');
    assert.equal(await p.evaluate(()=>CQC_OPTIQUE_OPTIONS.profile()),'next');
    for(const id of list)await p.tap(card(id));
    await p.tap(card(list[0]));
    await p.tap('[data-'+mod+'-mode=chronicle]');
    await p.tap('[data-'+mod+'-mode=boss]');
    await p.selectOption(sel('difficulty'),'hard');
    await p.selectOption(sel('difficulty'),'normal');
    await p.waitForFunction(id=>CQC_PASS27_ARSENAL_NATIVE_SCENES.diagnostics().last?.machineID===id,acid?'kodoque':'ray_mgR');
    for(const [width,height]of sizes){
      await p.setViewportSize({width,height});
      const menu=await p.evaluate(()=>{
        const launch=document.querySelector('.selection>.primary');
        const title=document.querySelector('.sheet h2').getBoundingClientRect();
        const section=document.querySelector('.frame').getBoundingClientRect();
        return {overflow:document.documentElement.scrollWidth>innerWidth,
          clipped:title.top<section.top||title.bottom>section.bottom,
          unavailable:launch.getBoundingClientRect().width<100};
      });
      assert.ok(!Object.values(menu).some(Boolean),JSON.stringify({mod,menu,width,height}));
      if([1366,390,844,320].includes(width))await shot('menu-'+width);
    }
    await p.setViewportSize({width:390,height:844});
    await p.tap(sel('start'));
    await p.waitForFunction(()=>loopReady(),null,{timeout:45000});
    for(const [width,height]of sizes){
      await p.setViewportSize({width,height});await step(1);
      const layout=await p.evaluate(()=>{
        const buttons=Array.from(document.querySelectorAll('.console button'));
        const box=e=>e.getBoundingClientRect();
        const c=box(document.querySelector('canvas'));
        const inside=b=>b.left>=-.01&&b.top>=-.01&&b.right<=innerWidth+.01&&b.bottom<=innerHeight+.01;
        const issues=[];
        if(!inside(c)||Math.abs(c.width-c.height*16/9)>2)issues.push('arena');
        for(const b of buttons){
          const a=box(b),id=b.dataset.action;
          if(!inside(a))issues.push(id+' clipped');
          if(a.width<39||a.height<39)issues.push(id+' small');
          if(a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top)issues.push(id+' overlap');
          if(b.scrollWidth>b.clientWidth+1)issues.push(id+' text');
          if(!b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))issues.push(id+' covered');
        }
        if(buttons.length!==11)issues.push('buttons');
        return {width:innerWidth,height:innerHeight,w:Math.round(c.width),h:Math.round(c.height),issues};
      });
      results.push({mod,...layout});
      if(layout.issues.length)console.log(mod,layout);
      if([1366,390,844,320,568,640].includes(width))await shot('duel-'+width);
    }
    // A very short physical tap must survive until the next simulated tick.
    await tap('ArrowUp');await step(1);
    assert.ok((await data()).player.y<590,'tap jump');
    await step(60);
    assert.equal((await data()).player.y,590);
    if(acid){
      await p.keyboard.down('ArrowDown');await step(2);
      await p.keyboard.up('ArrowDown');
      assert.equal((await data()).player.crouch,true);
      await tap('KeyJ');await step(21);
      assert.equal((await data()).player.sub,1);
    }
    const mobile=await p.context().newCDPSession(p);
    const touches=[];
    for(const code of ['ArrowLeft','ShiftLeft']){
      const box=await p.locator(action(code)).boundingBox();
      touches.push({id:touches.length+1,x:box.x+box.width/2,y:box.y+box.height/2});
      await mobile.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches});
    }
    const before=(await data()).player.x;
    await step(6);
    assert.ok(before-(await data()).player.x>30,'run with two fingers');
    await mobile.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    const cancelled=(await data()).player.x;
    await step(3);assert.equal((await data()).player.x,cancelled);
    await tap(acid?'KeyK':'KeyR');assert.equal((await data()).target,1);
    await tap('KeyI');
    const hit=await data();
    assert.equal(hit.shots??hit.stats.shots,1);
    await tap('Escape');assert.ok(await p.isVisible(sel('pause')));
    assert.equal(await p.evaluate(()=>loopReady()),false);
    assert.deepEqual(await data(),hit);
    await p.tap(sel('resume'));await step(30);
    if(acid){
      await tap('KeyR');await step(2);
      assert.equal((await data()).player.ammo,7);
      const poses=await p.evaluate(()=>CQC_PASS27_ARSENAL_NATIVE_PLAYER.status().metrics.byAction);
      for(const action of ['walk','jump','shoot','reload','crouch','deploy']){
        assert.ok(poses[action]>0,action);
      }
    }else{
      await tap('KeyJ');assert.ok((await data()).player.parryT>0);
    }
    await p.keyboard.down('ArrowLeft');
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.ok(await p.isVisible(sel('pause')));
    await p.keyboard.up('ArrowLeft');
    await p.tap(sel('pause-menu'));
    assert.equal(await data(),null);
    await p.tap(card(list[1]));
    await p.tap(sel('start'));await p.waitForFunction(()=>loopReady(),null,{timeout:45000});
    await step(3);
    const next=await data();
    assert.equal(next.boss,list[1]);
    assert.equal(next.player.x,acid?170:190);
    assert.equal(next.target,0);
    // Let the stage arrive after a different target is selected. Neither
    // the deferred match nor the previous selection may reappear.
    const url=acid?'**/saintlogic/ground.png*':'**/mgr-world-marshal-esplanade/planes-v1.png*';
    const gate=Promise.withResolvers(),seen=Promise.withResolvers();
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>CQC_PASS27_ARSENAL_NATIVE_SCENES.diagnostics().backgrounds>0);
    await p.route(url,async route=>{
      seen.resolve();
      await gate.promise;await route.continue();
    });
    await p.tap(card(list[1]));
    await p.tap(sel('start'));
    try{
      await Promise.race([seen.promise,p.waitForFunction(()=>false,null,{timeout:10000})]);
      assert.equal(await data(),null);
      assert.ok(await p.isVisible('#arsenalNativeSceneStatus'));
      await p.tap(card(list[0]));
    }finally{gate.resolve();}
    await p.waitForFunction(id=>CQC_PASS27_ARSENAL_NATIVE_SCENES.ready({id}),list[1]);
    assert.equal(await p.evaluate(()=>loopReady()),false);
    assert.equal(await p.evaluate(()=>CQC_PASS27_ARSENAL_NATIVE_SCENES.diagnostics().last.machineID),acid?'kodoque':'ray_mgR');
    assert.equal(await data(),null);
    await p.unroute(url);
    // Simulate an interrupted request, then retry through the same launch button.
    await p.reload({waitUntil:'domcontentloaded'});
    await p.route(url,route=>route.abort('failed'));
    await p.tap(card(list[1]));
    await p.tap(sel('start'));
    await p.waitForFunction(()=>document.querySelector('#arsenalNativeSceneStatus')?.textContent.includes('indisponible'));
    assert.equal(await data(),null);
    await p.unroute(url);
    await p.tap(sel('start'));await p.waitForFunction(()=>loopReady(),null,{timeout:45000});
    assert.equal((await data()).boss,list[1]);
    assert.equal(await p.evaluate(()=>CQC_PASS27_ARSENAL_NATIVE_SCENES.diagnostics().loading),0);
    assert.deepEqual(errors,[]);
    console.log(mod,'Verified jump, simultaneous sprint, cancel, target, attack, pause, resume, secondary action, focus loss and next encounter.');
    await p.close();
  }
  if(cap)await writeFile(join(cap,'navigation-defis.json'),JSON.stringify(results,null,2)+'\n');
  assert.ok(results.every(row=>!row.issues.length),'invalid layout');
  console.log(results.length,'combat layouts and menus verified');
}finally{await browser.close();server.close()}
