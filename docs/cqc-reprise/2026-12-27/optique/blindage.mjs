// Play an actual duel with keyboard input. Health, contacts and boss phases
// all come from the game. Only the presentation clock is accelerated.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const reduced=process.argv.includes('--reduced'),captures=process.env.CQC_CAPTURE;
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.addInitScript(()=>{
    if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
    const qa=window.hullQA={sparks:0,smoke:0,chips:0,exposed:0,frames:[],facets:0};
    Object.defineProperty(window,'CQC_OPTIQUE_BLINDAGE',{configurable:true,set(real){
      const wrapper={
        paint(ctx,a,options){
          if(!a.machine)throw Error('Painted an unarmored actor');
          const sample=!qa.coverage&&a.actor.life<=a.actor.max*.3;
          const pixels=()=>ctx.getImageData(0,0,1280,720).data;
          const before=sample&&pixels();
          let facets=0,exposed=0,fx;
          // Count displaced facets and exposed cables on the actual body.
          const transform=ctx.transform,curve=ctx.bezierCurveTo;
          ctx.transform=function(...args){facets++;return transform.apply(this,args);};
          ctx.bezierCurveTo=function(...args){exposed++;return curve.apply(this,args);};
          try{fx=real.paint(ctx,a,options);}
          finally{ctx.transform=transform;ctx.bezierCurveTo=curve;}
          const zones=real.status(a.actor);
          const count=Math.max(0,...zones.map(z=>z.level));
          qa.facets=Math.max(qa.facets,facets);
          if(sample){
            const after=pixels();
            let changed=0,alpha=0;
            for(let i=0;i<after.length;i+=4){
              if(after[i+3]!==before[i+3])alpha++;
              if(after[i]!==before[i]||after[i+1]!==before[i+1]||after[i+2]!==before[i+2])changed++;
            }
            qa.coverage={changed,alpha};
          }
          if(count>(qa.frames.at(-1)?.count||0))qa.frames.push({frame:a.state.frame,count,life:a.actor.life});
          qa.exposed=Math.max(qa.exposed,exposed);
          return fx;
        },
        emit(ctx,fx){
          if(!ctx.getTransform().isIdentity)throw Error('Applied the boss camera twice');
          qa.sparks+=!!fx.sparks;qa.smoke+=!!fx.smoke;qa.chips+=!!fx.chips;
          return real.emit(ctx,fx);
        }
      };
      Object.defineProperty(window,'CQC_OPTIQUE_BLINDAGE',{value:wrapper});
    }});
    const raf=requestAnimationFrame;
    const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,cancelable:true}));
    let stamp=0;
    window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
      const s=window.VeilbreakBattle?.snapshot();
      if(!s?.config||s.paused||s.finished)return fn(now);
      if(s.phase==='fight'){
        const [a,b]=s.actors;
        const close=b.x-a.x-b.box.w/2<43;
        key('KeyD',!close);
        if(close){key('KeyK',true);key('KeyK',false);}
      }
      stamp=Math.max(now,stamp)+134;
      fn(stamp);
      if(qa.frames.at(-1)?.count>=6||s.frame>2200){
        document.getElementById('pauseButton').click();
        qa.done=true;
      }
    });
  });
  await page.goto(base+'originals/veilbreak/index.html');
  await page.evaluate(()=>CQC_OPTIQUE_OPTIONS.set({damage:true}));
  await page.selectOption('#fighterSelect','vb_blind_ledger');
  await page.click('#versusMode');
  await page.selectOption('#controlSelect','local');
  await page.selectOption('#opponentSelect','vb_boss_drydock_goliath');
  await page.selectOption('#stageSelect','vb_stage_salvage_basin');
  await page.click('#launchFree');
  const battle=await (await page.locator('#battleFrame').elementHandle()).contentFrame();
  await battle.waitForFunction(()=>window.hullQA?.done,undefined,{timeout:240000});
  const result=await battle.evaluate(record=>{
    const arena=document.getElementById('arena');
    function shot(active){
      CQC_OPTIQUE_OPTIONS.set({damage:active});
      return arena.toDataURL('image/webp',.75).split(',')[1];
    }
    const before=JSON.stringify(VeilbreakBattle.snapshot());
    const intact=shot(false),worn=shot(true);
    return {views:record?{intact,worn}:null,different:intact!==worn,
      stable:JSON.stringify(VeilbreakBattle.snapshot())===before,qa:hullQA};
  },!!captures);
  if(captures)for(const [mode,view] of Object.entries(result.views)){
    await writeFile(join(captures,'vb-goliath-'+mode+'.webp'),Buffer.from(view,'base64'));
  }
  const {qa}=result;
  console.log('DRYDOCK GOLIATH',reduced?'reduced':'full',qa);
  assert.deepEqual(errors,[]);
  assert.ok(result.stable&&result.different);
  assert.deepEqual(qa.frames.map(v=>v.count),[1,2,3,4,5,6]);
  assert.ok(qa.frames.every((v,i)=>!i||v.life<qa.frames[i-1].life));
  assert.ok(qa.exposed>=1);
  assert.equal(qa.facets,12);
  assert.ok(qa.coverage.changed>300);
  assert.equal(qa.coverage.alpha,0);
  if(reduced)assert.equal(qa.sparks+qa.smoke+qa.chips,0);
  else assert.ok(qa.sparks&&qa.smoke&&qa.chips);
}finally{
  await browser.close();
  server.close();
}
