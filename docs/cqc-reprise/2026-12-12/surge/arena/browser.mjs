/* Playwright + Chromium. No live URLs, game state injection, or mutated HP.
 * Synthetic keyboard including J2 walking. The RAF clock is accelerated.
 * All panel calls are forwarded to the unmodified game implementation. */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root=path.resolve(import.meta.dirname,'../../../../../',process.env.CQC_TEST_DIST==='1'?'dist':'public');
const reduced=process.argv.includes('--reduced');
const output=process.argv.includes('--write')?import.meta.dirname:'/tmp/vb-surge/arena';
await fs.mkdir(output,{recursive:true});
const origin='http://localhost',base=origin+'/cqc/originals/veilbreak/';
const cases=[
  ['vb_boss_stilt_04','vb_stage_customs_causeway'],
  ['vb_boss_drydock_goliath','vb_stage_salvage_basin'],
  ['vb_boss_custodian_k8','vb_stage_marshalling_yard']
];
const paths=['battle-defense.js','battle-audio.js','battle-guide.js','rig-panels.js','battle.js','battle-space.js','battle.html','battle.css','battle-compact.css','../../src/cqc-pass8-combat-engine.js'];
const digests=Object.fromEntries(await Promise.all(paths.map(async name=>[name,createHash('sha256')
  .update(await fs.readFile(path.join(root,'cqc/originals/veilbreak/',name))).digest('hex')])));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
  args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
const report={browser:browser.version(),reduced,inputs:'Simulated keyboard A/D/S/I/J/K/Q and J2 walk. Accelerated RAF. No injected damage.',
  digests,sessions:[]};

function observe(reduced){
  if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
  const qa=window.panelQA={rounds:[],issues:[],advances:0,drawCalls:0,controls:0};
  const err=s=>{if(qa.issues.length<20)qa.issues.push(s);};
  const raf=requestAnimationFrame.bind(window);
  const event=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  let stamp=0,lap,group;
  let previousX=null,previousLife=null,previousCondition=null;
  function measureHUD(s){
    const find=key=>document.querySelector(key),panel=find('#hud1 .hull-status');
    const {wear,broken,bonus,penalty}=s.opponentPanels;
    if(!find('#hud0 .hull-status')?.hidden||panel.hidden||panel.children.length!==2)err('incorrect HUD ownership');
    return [...panel.children].map((e,i)=>{
      const value=e.querySelector('strong').textContent;
      const integrity=Number(e.dataset.integrity);
      const lost=e.classList.contains('lost'),aria=e.getAttribute('aria-label');
      const width=e.querySelector('i').style.width;
      const remaining=Math.ceil((1-wear[i])*100);
      const expected=broken[i]?(i?'−'+penalty+'%':'+'+bonus+'%'):remaining+'%';
      if(integrity!==remaining||lost!==broken[i]||width!==remaining+'%'||value!==expected||!aria?.includes(expected))err('HUD mismatch '+i);
      return {label:e.querySelector('span').textContent,value,integrity,lost,aria,width};
    });
  }
  // The fragment can change course, but cannot alter any of these fighter values.
  const body=actor=>({
    actorId:actor.actorId??String(actor.slot),side:actor.slot,x:actor.x,y:actor.y,vx:actor.vx,vy:actor.vy,
    life:actor.life,guard:actor.guard,block:actor.block,hit:actor.hit,blockstun:actor.blockstun,
    state:actor.state,cool:actor.cool,attack:actor.attack?.name??null,elapsed:actor.attack?.t??null
  });
  const comparable=x=>JSON.stringify(x);
  let visual=[],physical=[];
  const settled=ds=>ds.every(d=>d.contact&&d.resting&&d.supports>=2);
  function activePause(s){
    const pause=qa.pause;
    if(!pause||pause.resumed)return false;
    if(!s.paused||s.frame!==pause.frame||comparable(s.debris)!==comparable(pause.plates)
        ||qa.advances!==pause.advances)err('flight advanced while paused');
    pause.checks++;
    if(pause.checks>=12){
      event('Escape',true);event('Escape',false);
      pause.resumed=!window.VeilbreakBattle.snapshot().paused;
      if(!pause.resumed)err('did not resume');
    }
    return true;
  }
  function strategy(s){
    // J2 walks with the same button on a clear path before and after each drop.
    // Back away while the impact resolves. Start the new probe out of combo.
    if(!group||s.phase!=='fight')return;
    if(group.start===null)group.start=s.frame;
    const age=s.frame-group.start;
    const [a,b]=s.actors;
    const dx=b.x-a.x-b.box.w/2;
    const hold=group.count>0&&age<45;
    const retreat=age>=45&&age<120&&group.count>0;
    const walking=group.count?age>=125&&age<160:age<32;
    const spacing=group.count?age<170:age<34;
    const attack=!spacing&&dx<40;
    event('KeyA',retreat);
    event('ArrowLeft',walking);
    event('KeyD',hold||!spacing&&!attack);
    event('KeyQ',hold&&lap.round===1);
    const high=lap.round===1;
    const opener=group.count===0;
    const hitCount=group.impacts.length;
    const last=group.impacts.at(-1)?.frame;
    // A light final contact leaves enough recovery time to raise the
    // guard before the incoming fragment reaches the front player.
    const probe=lap.round===1&&group.count<2&&s.opponentPanels.wear[group.count]>.83;
    const low=!probe&&(opener?!high:(hitCount===1||hitCount>1&&high));
    const wait=!opener&&hitCount===1&&s.frame-last<80;
    event('KeyS',attack&&!wait&&low);
    if(attack&&!wait){
      const code=probe||low?'KeyJ':hitCount===0?'KeyI':'KeyK';
      event(code,true);event(code,false);
    }
    group.walking=walking;
  }
  window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
    const s=window.VeilbreakBattle?.snapshot();
    if(!s?.config||s.finished)return fn(now);
    if(activePause(s)||s.paused)return fn(now);
    if(qa.layoutHold)return fn(stamp);
    strategy(s);
    qa.controls++;
    stamp=Math.max(stamp,now)+134;
    fn(stamp);
    if(!group||!previousCondition)return;
    const updated=window.VeilbreakBattle.snapshot();
    if(updated.playerPanels!==null||JSON.stringify(updated.opponentPanels)!==JSON.stringify(previousCondition))err('snapshot mismatch');
    if(comparable(updated.debris)!==comparable(visual))err('debris snapshot mismatch');
    if(reduced&&!settled(updated.debris))err('reduced preference rendered motion');
    if(!qa.pause&&physical.some(p=>p.touches.length&&!p.contact)){
      if(!reduced&&updated.actors[1].id==='vb_boss_stilt_04'){
        window.guardImage=document.getElementById('arena').toDataURL('image/jpeg',.84);
      }
      qa.pause={frame:updated.frame,plates:updated.debris,advances:qa.advances,checks:0,resumed:false};
      event('Escape',true);event('Escape',false);
    }
    group.publicSamples=(group.publicSamples||0)+1;
    const hud=measureHUD(updated);
    if(updated.phase==='fight')group.hud??=hud;
  });
  const point=(d,frame)=>({frame,x:d.x,y:d.y,angle:d.angle,clearance:d.clearance,supports:d.supports});
  const span=(r,k,x)=>{const a=r[k]??=[x,x];a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);};
  // VeilbreakPanels is frozen. Observe the global binding before its script loads.
  Object.defineProperty(window,'VeilbreakPanels',{configurable:true,set(real){
    const wrapper={...real,advance(...args){
      const [state,actors,packs,sound,still,,,boxOf]=args;
      const before=actors.map(body),cuesBefore=sound.snapshot().debrisCues;
      const result=real.advance(...args);
      if(comparable(before)!==comparable(actors.map(body)))err('side effect on fighter state');
      const drops=real.snapshot(state,false),quiet=real.snapshot(state,true);
      physical=drops;visual=still?quiet:drops;
      if(quiet.some((q,i)=>comparable(q.touches)!==comparable(drops[i].touches)))err('missing reduced touches');
      if(quiet.length!==drops.length)err('wrong reduced motion count');
      qa.advances++;
      if(lap?.round!==state.round){
        lap={round:state.round,first:state.frame,firstCount:drops.length,panels:[],seen:0,drawnAir:0,drawnGround:0,groups:[]};
        qa.rounds.push(lap);
        group=null;previousX=null;previousLife=state.b.max;previousCondition=null;
      }
      const actor=state.b;
      lap.last=state.frame;lap.seen++;
      const hit=state.events.slice(-10).find(e=>e.frame===state.frame&&e.target===1&&e.type==='damage');
      if(hit&&group){
        const {slot,amount,frame,blocked}=hit;
        const level=state.a.f.combat.moves[slot]?.level;
        const lost=previousLife-actor.life;
        const record={frame,slot,level,amount,lost,combo:actor.comboHits,hp:actor.life};
        if(blocked)err('unexpected guard');
        if(amount!==lost)err('event differs from HP loss');
        group.impacts.push(record);
      }
      if(!group||group.count!==drops.length){
        group={count:drops.length,start:null,impacts:[],walk:[],walking:false};
        lap.groups.push(group);
      }
      if(group.walking&&state.phase==='fight'&&actor.state==='walk'&&previousX!==null){
        group.walk.push(Math.round((previousX-actor.x)*1e9)/1e9);
      }
      previousX=actor.x;
      previousLife=actor.life;
      const condition=real.condition(actor);
      if(!condition||real.condition(state.a)!==null)err('wrong panel owner');
      if(condition.wear.some((value,i)=>!Number.isFinite(value)||value<0||value>1||
          (value===1)!==condition.broken[i]||condition.broken[i]!==drops.some(d=>d.index===i)))err('wrong panel wear');
      if(previousCondition&&condition.wear.some((n,i)=>n<previousCondition.wear[i]))err('wear reversed within round');
      group.first??=condition;
      group.latest=condition;
      if(hit&&group){
        const outcome=lap.groups.find(g=>g.impacts.at(-1)?.frame===state.frame)?.impacts.at(-1);
        if(outcome){
          outcome.exposure=previousCondition.exposure;
          outcome.wear=condition.wear;
        }
      }
      previousCondition=condition;
      if(!packs.has(actor.f.id))err('missing rig '+actor.f.id);
      if(still!==reduced)err('motion preference not applied');
      const view=VeilbreakSpace.view(state);
      span(lap,'zoom',view.zoom);
      const scores=[state.a.wins,state.b.wins];
      if(state.finished)qa.finished={winner:state.winner,frame:state.frame,scores};
      if(drops.length!==new Set(drops.map(d=>d.index)).size||drops.length<lap.panels.length)err('missing or duplicate panel');
      for(const d of drops){
        if(![d.x,d.y,d.angle,d.clearance].every(Number.isFinite))err('nonfinite coordinate');
        if(d.id!==actor.f.id)err('wrong id');
        let p=lap.panels.find(p=>p.index===d.index);
        if(!p){
          p={id:d.id,index:d.index,release:point(d,state.frame),lifeAtRelease:actor.life,
            maxHealth:actor.max,airFrames:0,restFrames:0,maxDrift:0,minClearance:d.clearance};
          lap.panels.push(p);
        }
        const q=quiet.find(v=>v.index===d.index);
        if(!q?.resting||!q.contact||q.supports<2||Math.abs(q.clearance)>1e-8)err('unsettled reduced motion');
        p.reduced??=point(q,state.frame);
        p.reducedDrift=Math.max(p.reducedDrift||0,Math.abs(p.reduced.x-q.x),Math.abs(p.reduced.y-q.y),Math.abs(p.reduced.angle-q.angle));
        p.minClearance=Math.min(p.minClearance,d.clearance);
        if(!Array.isArray(d.touches)||d.touches.length>1)err('unexpected touch count');
        p.touches??=[];
        if(d.touches.length===1&&!p.touches.length){
          const t=d.touches[0];
          const target=actors.find(a=>t.side===a.slot&&(a.actorId??String(a.slot))===t.actorId);
          if(!target)err('touch recipient missing');
          const box=boxOf(target);
          const live=window.VeilbreakBattle.snapshot();
          const response={...t,body:body(target),box,firstPoint:point(d,state.frame),
            pose:live.actors.find(a=>a.side===target.slot)?.pose??null,
            sounds:sound.snapshot().debrisCues-cuesBefore};
          const prior=p.before;
          response.previousPoint=prior;
          if(t.frame!==state.frame||t.frame<=p.release.frame||d.contact||target.life<=0||target.slot===actor.slot)err('invalid contact time or target');
          if(t.guarded!==!!(target.block||target.blockstun>0))err('wrong guard state');
          p.touches.push(response);
        }
        if(p.touches.length!==d.touches.length)err('lost contact');
        if(!d.contact&&!d.touches.length)p.before=point(d,state.frame);
        if(d.touches.length&&!p.after&&d.touches[0].frame<state.frame)p.after=point(d,state.frame);
        if(!d.contact)p.airFrames++;
        if(d.contact&&!p.contact)p.contact=point(d,state.frame);
        if(d.resting){
          if(d.supports<2)err('fewer than two stationary supports');
          p.rest??=point(d,state.frame);
          p.restFrames++;
          p.maxDrift=Math.max(p.maxDrift,Math.abs(p.rest.x-d.x),Math.abs(p.rest.y-d.y),Math.abs(p.rest.angle-d.angle));
        }else if(p.rest)err('rest interrupted');
      }
      if(drops.length===2&&drops.every(d=>d.resting)&&state.phase==='fight'){
        span(lap,'j1AfterLanding',state.a.x);

      }
      return result;
    },debris(ctx,state,still,behind){
      const drops=real.snapshot(state,still).filter(d=>d.contact===behind);
      if(!drops.length)return real.debris(ctx,state,still,behind);
      const transform=ctx.getTransform(),draw=ctx.drawImage;
      let drawn=0;
      ctx.drawImage=function(...args){
        // The clipped region is centered exactly on the simulated drop.
        const d=drops[drawn++],matrix=ctx.getTransform();
        if(!d||args.length!==9)err('unexpected draw');
        else{
          const [,x,y,w,h]=args;
          const actual=matrix.transformPoint({x:x+w*.5,y:y+h*.5});
          const target=transform.transformPoint(d);
          const delta=Math.hypot(actual.x-target.x,actual.y-target.y);
          lap.renderError=Math.max(lap.renderError||0,delta);
          if(d.resting){
            const r=lap.panels.find(p=>p.index===d.index);
            if(r){
              span(r,'restScreenX',actual.x);span(r,'restScreenY',actual.y);
              if(actual.x<0||actual.x>1280||actual.y<0||actual.y>720)err('off screen');
            }
          }
        }
        return draw.apply(this,args);
      };
      try{return real.debris(ctx,state,still,behind);}
      finally{
        ctx.drawImage=draw;
        if(drawn!==drops.length)err('wrong layer count');
        if(lap)lap[behind?'drawnGround':'drawnAir']+=drawn;
        qa.drawCalls+=drawn;
      }
    }};
    Object.defineProperty(window,'VeilbreakPanels',{value:Object.freeze(wrapper),configurable:true});
  }});
}
async function layouts(frame,page,record,round,count){
  // Zero elapsed time for layout queries only. No game state is written.
  await frame.evaluate(()=>{window.panelQA.layoutHold=true;});
  try{
    for(const [width,height] of [[320,520],[568,272]]){
      await page.setViewportSize({width,height});
      const result=await frame.evaluate(async()=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const fields=[...document.querySelectorAll('#hud1 .hull-status>div')];
        return fields.map(e=>{
          const rect=n=>n.getBoundingClientRect();
          const outer=rect(e),label=rect(e.querySelector('span')),value=rect(e.querySelector('strong'));
          const visible=r=>r.width>0&&r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5;
          return {value:e.querySelector('strong').textContent,font:parseFloat(getComputedStyle(e).fontSize),
            over:e.scrollWidth-e.clientWidth,gap:value.left-label.right,inside:visible(outer)&&visible(label)&&visible(value)&&
              value.right<=outer.right+.5&&label.left>=outer.left-.5};
        });
      });
      record.layouts.push({round,count,width,height,fields:result});

    }
  }finally{
    await page.setViewportSize({width:1366,height:768});
    await frame.evaluate(()=>{window.panelQA.layoutHold=false;});
  }
}
async function run([id,stage]){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const record={id,stage,errors:[],guides:[],layouts:[]};
  report.sessions.push(record);
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>record.errors.push(e.message));
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
    try{await r.fulfill({path:file});}catch(e){if(!page.isClosed())record.errors.push([url.pathname,e.code]);await r.abort().catch(()=>{});}
  });
  await page.addInitScript(observe,reduced);
  let frame;
  try{
    await page.goto(base);
    await page.selectOption('#fighterSelect','vb_blind_ledger');
    await page.click('#versusMode');
    await page.selectOption('#controlSelect','local');
    await page.selectOption('#opponentSelect',id);
    await page.selectOption('#stageSelect',stage);
    await page.click('#launchFree');
    const play=page.frameLocator('#battleFrame');
    await play.locator('canvas#arena').waitFor();
    frame=await page.locator('#battleFrame').elementHandle().then(el=>el.contentFrame());
    for(const [round,count] of [[1,1],[1,2],[2,0],[2,1],[2,2]]){
      await frame.waitForFunction(([round,count])=>{
        const current=window.panelQA?.rounds.at(-1);
        return window.VeilbreakBattle?.snapshot()?.dialog==='error'||
          current?.round===round&&current.groups[count]?.hud&&current.panels.every(p=>p.rest);
      },[round,count],{timeout:120000});
      assert.deepEqual(await frame.evaluate(()=>VeilbreakBattle.snapshot().errors),[]);
      if(!reduced&&round===1&&count===2)await page.screenshot({path:path.join(output,id+'.jpg'),quality:82});
      await layouts(frame,page,record,round,count);
      if(count===1){
        await play.locator('#pauseButton').click();
        await play.locator('#techniquesButton').click();
        const guide=play.locator('.guide-hull');
        await guide.waitFor();
        record.guides.push({round,text:await guide.innerText()});
        await play.locator('#resumeButton').click();
        await play.locator('#dialogBackdrop').waitFor({state:'hidden'});
      }
    }
    await play.locator('.final-scene[open]').waitFor({timeout:130000});
    const {snapshot,qa}=await frame.evaluate(()=>({snapshot:VeilbreakBattle.snapshot(),qa:panelQA}));
    record.qa=qa;
    if(!reduced&&id==='vb_boss_stilt_04'){
      const view=await frame.evaluate(()=>window.guardImage);
      assert.ok(view?.startsWith('data:image/jpeg;base64,'));
      await fs.writeFile(path.join(output,'stilt-contact.jpg'),Buffer.from(view.split(',')[1],'base64'));
    }
    record.final={winner:snapshot.winner,finished:snapshot.finished,frame:snapshot.frame,audio:snapshot.audio.panelCues,debrisCues:snapshot.audio.debrisCues,
      finale:snapshot.finale.id,damage:snapshot.metrics.damage,boss:snapshot.actors[1].id};
    await play.locator('.final-next').click();
    await page.locator('#resultDialog[open]').waitFor();
    record.result={title:await page.locator('#resultTitle').innerText(),detail:await page.locator('#resultText').innerText()};
    await page.click('#resultBack');
    record.progress=await page.locator('#campaignCount').innerText();
    console.log(id,record.final,record.result,qa.issues.slice(0,3));
  }catch(e){
    record.failure=e.message;
    if(frame)record.debug=await frame.evaluate(()=>({qa:window.panelQA,snapshot:window.VeilbreakBattle?.snapshot()})).catch(()=>null);
    throw e;
  }finally{await page.close();}
}
try{
  const statuses=await Promise.allSettled(cases.map(run));
  for(const s of statuses)if(s.status==='rejected')throw s.reason;
}finally{
  if(output)await fs.writeFile(path.join(output,reduced?'collisions.json':'arena.json'),JSON.stringify(report)+'\n');
  await browser.close();
}
