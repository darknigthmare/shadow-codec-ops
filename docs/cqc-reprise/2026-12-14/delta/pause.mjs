import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  await page.evaluate(()=>{
    const prototype=CanvasRenderingContext2D.prototype,draw=prototype.drawImage;
    window.pauseFrames=new WeakMap();
    prototype.drawImage=function(image,...args){
      if(this.canvas.width===280&&this.canvas.height===240&&args.length===8&&image.src){
        pauseFrames.set(this.canvas,{file:new URL(image.src).pathname.slice(1),
          rect:args.slice(0,4).join(),sign:Math.sign(this.getTransform().a)});
      }
      return draw.call(this,image,...args);
    };
  });
  for(const [catalog,i,j,output] of [
    ['CQC_ARC_ACTIONS',0,10],
    ['CQC_DELTA_ACTIONS',15,55],
    ['CQC_DELTA_ACTIONS',50,40,process.env.CQC_DELTA_QA],
    ['CQC_ONDE_ACTIONS',0,37],
    ['CQC_ONDE_ACTIONS',69,14],
    ['CQC_ONDE_ACTIONS',3,74,process.env.CQC_ONDE_QA]
  ]){
    const expectedActors=await page.evaluate(async([catalog,i,j])=>{
      const rows=window[catalog],a=rows[i],b=rows[j];
      if(!CQC_COSTUMES_PASS17.select(0,a.uid,a.id)||!CQC_COSTUMES_PASS17.select(1,b.uid,b.id))
        throw Error('Sélection');
      if(!await __CQC055Versus.start(a.uid,b.uid,0,'local'))throw Error('Match');
      return [[a.uid,a.id],[b.uid,b.id]];
    },[catalog,i,j]);
    await page.keyboard.press('F1');
    const header=await page.evaluate(()=>{
      const state=__CQC055Versus.getState();
      return {frame:state.frame,actors:[state.a,state.b].map(p=>[p.f.uid,p.f.costume,p.face]),
        sides:[...document.querySelectorAll('.pass17-pause-side')].map(n=>n.querySelectorAll('.pass17-sequence-button').length)};
    });
    console.log(header);
    assert.deepEqual(header.actors.map(([uid,id])=>[uid,id]),expectedActors);
    assert.doesNotMatch(await page.locator('#pause43').textContent(),/CONTENU 0\.22/);
    // The two Gray Fox outfits in the Onde fixtures also have light and heavy poses.
    const counts=expectedActors.map(([uid])=>uid==='core__fox'?7:5);
    assert.deepEqual(header.sides,counts);
    assert.equal(await page.locator('.pass17-sequence canvas').count(),0);
    for(const button of await page.locator('.pass17-sequence-button').all())await button.click();
    await page.evaluate(()=>{
      const buttons=[...document.querySelectorAll('.pass17-sequence-button')];
      const labels=new Set(buttons.map(b=>b.getAttribute('aria-label')));
      if(labels.size!==buttons.length||labels.has(null))throw Error('Nom accessible');
      buttons[0].focus();
      window.dispatchEvent(new Event('blur'));
      if(!buttons[0].isConnected||document.activeElement!==buttons[0]||
          buttons.some(b=>b.getAttribute('aria-expanded')!=='true'))throw Error('Focus et panneaux');
    });
    const stats=await page.evaluate(()=>{
      const state=__CQC055Versus.getState(),players=[state.a,state.b];
      const strips=[...document.querySelectorAll('.pass17-sequence')];
      let total=0;
      for(const strip of strips){
        const [,slot,move]=strip.id.split('-'),p=players[slot],f=p.f;
        const def=f.combat.moves[move],entry=CQC_COMBAT_SPRITES.getPlayableEntry(f.uid,f);
        const sources=new Set();
        for(const [i,canvas] of [...strip.querySelectorAll('canvas')].entries()){
          const phase=['startup','active','recovery'][i];
          const ranges=[[1,def.startup-1],[def.startup,def.startup+def.active-1],
            [def.startup+def.active,def.startup+def.active+def.recovery-1]];
          const [start,end]=ranges[i];
          if(canvas.nextSibling.querySelector('span').textContent!==(start===end?'Image '+start:'Images '+start+'–'+end))
            throw Error('Durée '+move);
          const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let visible=0;
          for(let k=3;k<pixels.length;k+=4){
            if(pixels[k]<64)continue;
            const x=(k>>2)%canvas.width,y=Math.floor((k>>2)/canvas.width);
            if(!x||!y||x===canvas.width-1||y===canvas.height-1)throw Error('Cadrage '+move);
            visible++;
          }
          if(visible<200)throw Error('Silhouette '+move);
          const cut={light:{startup:'guard',recovery:'walk'},heavy:{startup:'crouch',recovery:'guard'}};
          const expected=phase==='active'?entry.actionMap[move]:(cut[move]||entry.versusBeats[move])[phase];
          sources.add(expected);
          const drawn=pauseFrames.get(canvas);
          const opposite=p.face!==entry.facing&&entry.oppositeActions;
          const technique=phase==='active'&&f.uid==='core__fox'&&move!=='specialForward';
          const source=technique?entry.techniqueFrames[move]:(opposite||entry.actions)[expected].frames[0];
          const sign=technique?p.face:p.face!==entry.facing&&(!opposite||source.reflected)?-1:1;
          if(!drawn||source.file!==drawn.file||source.rect.join()!==drawn.rect||drawn.sign!==sign)
            throw Error('Dessin '+f.uid+' '+move+' '+phase);
          total++;
        }
        if(sources.size!==3)throw Error('Phases '+move);
      }
      return {frame:state.frame,total};
    });
    assert.equal(stats.frame,header.frame);
    assert.equal(stats.total,3*(counts[0]+counts[1]));
    for(const [width,height] of [[1280,850],[844,390],[390,844],[320,698]]){
      await page.setViewportSize({width,height});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.pass17-pause-side, #pause43')].map(n=>n.scrollWidth-n.clientWidth));
      assert.ok(overflow.every(n=>n<=1),width+' px '+overflow);
      if(output){
        await page.evaluate(()=>{
          const sides=[...document.querySelectorAll('.pass17-pause-side')];
          const top=el=>el.getBoundingClientRect().top;
          const toggle=side=>side.querySelector('.pass17-sequence-button');
          if(innerWidth<=650){
            // Both columns share one scroll area on narrow screens.
            const dialog=document.querySelector('#pause43');
            dialog.scrollTop+=Math.min(...sides.map(side=>top(toggle(side))))-top(dialog)-8;
          }else{
            for(const side of sides){
              const button=toggle(side);
              const target=innerHeight<=560?button:button.closest('article');
              side.scrollTop+=top(target)-top(side)-side.querySelector('header').offsetHeight-12;
            }
          }
        });
        await page.screenshot({path:output+'/pause-'+width+'.jpg',quality:85});
      }
    }
    const first=page.locator('.pass17-sequence-button').first();
    await first.click();
    assert.equal(await first.getAttribute('aria-expanded'),'false');
    assert.equal(await page.evaluate(()=>__CQC055Versus.getState().frame),header.frame);
    await page.keyboard.press('F2');
    assert.equal(await page.locator('.pass17-sequence').count(),0);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'finishFight46');
    // A failed canvas allocation must disable just this preview.
    await page.keyboard.press('F1');
    await page.evaluate(()=>{
      const proto=HTMLCanvasElement.prototype,normal=proto.getContext;
      const [first,second]=document.querySelectorAll('.pass17-sequence-button');
      try{
        proto.getContext=function(...args){
          return this.width===280&&this.height===240?null:normal.apply(this,args);
        };
        first.click();
      }finally{proto.getContext=normal;}
      if(!first.disabled||!first.getAttribute('aria-label').startsWith('Aperçu indisponible')||
          first.nextElementSibling.childElementCount)throw Error('Aperçu indisponible');
      second.click();
      if(second.nextElementSibling.querySelectorAll('canvas').length!==3)throw Error('Autre aperçu');
    });
    await page.click('#resume43');
    await page.waitForFunction(n=>__CQC055Versus.getState().frame>n,header.frame);
    await page.setViewportSize({width:1280,height:850});
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
