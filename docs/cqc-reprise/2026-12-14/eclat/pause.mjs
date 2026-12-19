// Check the actual images painted in the paused duel, including the left-facing
// fighter with a separately drawn rest pose and a reflected active frame.
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const output=process.env.CQC_ECLAT_QA;
const fixtures=[[444,497],[445,501],[446,498],[447,499],[448,500],[449,450]];
const slots=['light','heavy','special','specialDown','super','specialBack'];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
    args:['--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready',null,{timeout:120000});
  await page.evaluate(()=>{
    const proto=CanvasRenderingContext2D.prototype,paint=proto.drawImage;
    window.pauseFrames=new WeakMap();
    proto.drawImage=function(image,...args){
      if(this.canvas.width===280&&this.canvas.height===240&&args.length===8&&image.src){
        pauseFrames.set(this.canvas,{file:new URL(image.src).pathname.slice(1),
          rect:args.slice(0,4).join(),sign:Math.sign(this.getTransform().a)});
      }
      return paint.call(this,image,...args);
    };
  });
  const total={matches:0,phases:0,active:0,compared:0,rests:0};
  const distinct=new Set();
  for(const pair of fixtures.flatMap(([a,b])=>[[a,b],[b,a]])){
    await page.evaluate(async pair=>{
      const players=pair.map(n=>n<497?CQC_ONDE_ACTIONS[n-376]:CQC_FLUX_ACTIONS[n-482]);
      for(const [side,{uid,id}] of players.entries()){
        if(!CQC_COSTUMES_PASS17.select(side,uid,id))throw Error('Tenue '+id);
      }
      if(!await __CQC055Versus.start(players[0].uid,players[1].uid,0,'local'))throw Error('Match');
      const {a,b}=__CQC055Versus.getState();
      for(const [i,p] of [a,b].entries()){
        if(p.f.uid!==players[i].uid||p.f.costume!==players[i].id||p.face!==(i?-1:1))throw Error('Camp '+pair[i]);
      }
    },pair);
    await page.keyboard.press('F1');
    const report=await page.evaluate(({pair,slots})=>{
      const game=__CQC055Versus.getState(),frame=game.frame;
      const actors=[game.a,game.b],entries=actors.map(({f})=>CQC_COMBAT_SPRITES.getPlayableEntry(f.uid,f));
      let phases=0,active=0,compared=0,rests=0;
      const drawings=[];
      const cut={light:{startup:'guard',recovery:'walk'},heavy:{startup:'crouch',recovery:'guard'}};
      function check(canvas,i,slot,phase){
        const entry=entries[i],face=actors[i].face;
        const opposite=face!==entry.facing&&entry.oppositeActions;
        const action=phase==='idle'?'idle':phase==='active'?entry.actionMap[slot]:(cut[slot]||entry.versusBeats[slot])[phase];
        const unique=phase==='active'&&slots.includes(slot);
        const source=unique?entry.techniqueFrames[slot]:(opposite||entry.actions)[action].frames[0];
        const sign=unique?face:face!==entry.facing&&(!opposite||source.reflected)?-1:1;
        const drawn=pauseFrames.get(canvas),label=[pair[i],slot,phase].join(' ');
        if(!drawn||source.file!==drawn.file||source.rect.join()!==drawn.rect||drawn.sign!==sign)
          throw Error('Dessin '+label+' '+JSON.stringify(drawn));
        if(unique){
          const file='assets/wardrobe-archive/techniques-'+pair[i]+'.png';
          const [x,y,w,h]=source.rect;
          const cell=3*Math.floor((y+h/2)/512)+Math.floor((x+w/2)/512);
          if(drawn.file!==file||cell!==slots.indexOf(slot)||action!==(slot==='specialBack'?'guard':'attack'))
            throw Error('Geste '+label);
          drawings.push(file+' '+drawn.rect+' '+drawn.sign);
        }
      }
      for(const i of entries.keys()){
        for(const slot of [...slots,'specialForward']){
          const strip=document.getElementById('move-'+i+'-'+slot);
          strip.previousElementSibling.click();
          const canvases=strip.querySelectorAll('canvas');
          if(canvases.length!==3)throw Error('Aperçu '+pair[i]+' '+slot);
          for(const [j,canvas] of [...canvases].entries()){
            check(canvas,i,slot,['startup','active','recovery'][j]);
            const {width,height}=canvas,pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
            let ink=0;
            for(let k=3;k<pixels.length;k+=4){
              if(pixels[k]<64)continue;
              const x=(k>>2)%width,y=Math.floor((k>>2)/width);
              if(!x||!y||x===width-1||y===height-1)throw Error('Cadrage '+pair[i]+' '+slot+' '+j);
              ink++;
            }
            if(ink<200)throw Error('Silhouette '+pair[i]+' '+slot);
            phases++;
            if(j===1&&slots.includes(slot))active++;
          }
        }
      }
      document.getElementById('comparePass17').click();
      const panel=document.getElementById('duelPass17'),input=panel.querySelector('input');
      const choices=panel.querySelectorAll('select'),canvases=panel.querySelectorAll('canvas');
      function choose(a,b){
        for(const [i,key] of [a,b].entries()){
          choices[i].value=key;
          choices[i].dispatchEvent(new Event('change'));
        }
        if(canvases.length!==2||!canvases[0].getClientRects().length)throw Error('Comparaison '+pair+' '+a+' '+b);
      }
      function seek(tick){
        input.value=tick;input.dispatchEvent(new Event('input'));
        for(const [i,p] of actors.entries()){
          const slot=choices[i].value,m=p.f.combat.moves[slot],end=m.startup+m.active+m.recovery;
          const phase=tick<m.startup?'startup':tick<m.startup+m.active?'active':tick<end?'recovery':'idle';
          check(canvases[i],i,slot,phase);compared++;
          if(phase==='idle')rests++;
        }
      }
      for(const [index,a] of slots.entries()){
        const b=slots[(index+1)%slots.length];
        choose(a,b);
        const ticks=new Set([1,+input.max]);
        for(const [i,p] of actors.entries()){
          const move=p.f.combat.moves[choices[i].value];
          ticks.add(move.startup);ticks.add(move.startup+move.active);
        }
        for(const tick of ticks)seek(tick);
      }
      // Both techniques must actually be active in the screenshot.
      const focus=pair[0]===448?['special','specialBack']:pair[0]===444?['heavy','specialDown']:['light','light'];
      choose(...focus);
      const tick=Math.max(...actors.map((p,i)=>p.f.combat.moves[focus[i]].startup));
      seek(tick);
      if([...panel.querySelectorAll('.pass17-track span')].some(el=>el.textContent!=='Action'))throw Error('Simultanéité');
      window.dispatchEvent(new Event('blur'));
      if(input.valueAsNumber!==tick||game.frame!==frame)throw Error('Pause');
      return {phases,active,compared,rests,drawings};
    },{pair,slots});
    total.matches++;
    for(const key of ['phases','active','compared','rests'])total[key]+=report[key];
    for(const drawing of report.drawings)distinct.add(drawing);
    if(output&&[444,448].includes(pair[0])){
      for(const width of [1280,390]){
        await page.setViewportSize({width,height:850});
        await page.locator('#pause43').evaluate(el=>{
          el.scrollTop=0;
          if(innerWidth<=650)return;
          const choices=el.querySelectorAll('#duelPass17 select');
          for(const [i,side] of [...el.querySelectorAll('.pass17-pause-side')].entries()){
            const article=document.getElementById('move-'+i+'-'+choices[i].value).closest('article');
            side.scrollTop+=article.getBoundingClientRect().top-side.getBoundingClientRect().top-
              side.querySelector('header').offsetHeight-12;
          }
        });
        assert.ok(await page.locator('#duelPass17').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().right<=innerWidth));
        await page.screenshot({path:output+'/pause-'+pair[0]+'-'+width+'.jpg',quality:92});
      }
      await page.setViewportSize({width:1280,height:850});
    }
    await page.keyboard.press('F2');
    assert.equal(await page.locator('#duelPass17 canvas').count(),0);
    await page.keyboard.press('Escape');
  }
  console.log({...total,directional:distinct.size});
  assert.equal(total.matches,12);assert.equal(total.phases,504);
  assert.equal(total.active,144);assert.equal(distinct.size,144);
  assert.ok(total.rests>0);assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
