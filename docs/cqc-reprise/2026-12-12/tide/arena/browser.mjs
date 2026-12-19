/* Playwright + Chromium. No live URLs, game state injection, or mutated HP.
 * Synthetic keyboard against an idle local J2. The RAF clock is accelerated.
 * All panel calls are forwarded to the unmodified game implementation. */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root=path.resolve(import.meta.dirname,'../../../../../',process.env.CQC_TEST_DIST==='1'?'dist':'public');
const output=process.argv.includes('--write')?import.meta.dirname:'/tmp/vb-tide/arena';
await fs.mkdir(output,{recursive:true});
const origin='http://localhost',base=origin+'/cqc/originals/veilbreak/';
const cases=[
  ['vb_boss_stilt_04','vb_stage_customs_causeway'],
  ['vb_boss_drydock_goliath','vb_stage_salvage_basin'],
  ['vb_boss_custodian_k8','vb_stage_marshalling_yard']
];
const paths=['rig-panels.js','battle.js','battle-space.js','battle-machines.js','battle-audio.js','stilt-rig.js','custodian-rig.js','goliath-rig.js'];
const digests=Object.fromEntries(await Promise.all(paths.map(async name=>[name,createHash('sha256')
  .update(await fs.readFile(path.join(root,'cqc/originals/veilbreak/',name))).digest('hex')])));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
  args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
const report={browser:browser.version(),inputs:'J1 simulated keyboard A/D/J, local J2 idle. Accelerated RAF. No injected damage.',
  digests,sessions:[]};

function observe(){
  if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
  const qa=window.panelQA={rounds:[],issues:[],advances:0,drawCalls:0,controls:0};
  const err=s=>{if(qa.issues.length<20)qa.issues.push(s);};
  const raf=requestAnimationFrame.bind(window);
  const event=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  let stamp=0,lap,measured=false,move=0;
  window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(now=>{
    const s=window.VeilbreakBattle?.snapshot();
    if(!s?.config||s.paused||s.finished)return fn(now);
    const [a,b]=s.actors;
    const dx=b.x-a.x-b.box.w/2;
    const retreat=move>0;
    event('KeyA',retreat);event('KeyD',!retreat);
    if(retreat)move--;
    if(!retreat&&dx<78){event('KeyJ',true);event('KeyJ',false);}
    qa.controls++;
    stamp=Math.max(stamp,now)+134;
    fn(stamp);
  });
  const point=(d,frame)=>({frame,x:d.x,y:d.y,angle:d.angle,clearance:d.clearance,supports:d.supports});
  const span=(r,k,x)=>{const a=r[k]??=[x,x];a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);};
  // VeilbreakPanels is frozen. Observe the global binding before its script loads.
  Object.defineProperty(window,'VeilbreakPanels',{configurable:true,set(real){
    const wrapper={...real,advance(...args){
      const [state,,packs,,still]=args;
      const result=real.advance(...args);
      const drops=real.snapshot(state,still),quiet=real.snapshot(state,true);
      if(quiet.length!==drops.length)err('wrong reduced motion count');
      qa.advances++;
      if(lap?.round!==state.round){
        lap={round:state.round,first:state.frame,firstCount:drops.length,panels:[],seen:0,drawnAir:0,drawnGround:0};
        qa.rounds.push(lap);
        move=0;measured=false;
      }
      lap.last=state.frame;lap.seen++;
      const actor=state.b;
      if(!packs.has(actor.f.id))err('missing rig '+actor.f.id);
      if(still)err('unexpected reduced motion');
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
        if(!measured){measured=true;move=10;}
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
async function run([id,stage]){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  const record={id,stage,errors:[]};
  report.sessions.push(record);
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>record.errors.push(e.message));
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
    try{await r.fulfill({path:file});}catch(e){if(!page.isClosed())record.errors.push([url.pathname,e.code]);await r.abort().catch(()=>{});}
  });
  await page.addInitScript(observe);
  let frame;
  try{
    await page.goto(base);
    await page.click('#versusMode');
    await page.selectOption('#controlSelect','local');
    await page.selectOption('#opponentSelect',id);
    await page.selectOption('#stageSelect',stage);
    await page.click('#launchFree');
    const play=page.frameLocator('#battleFrame');
    await play.locator('canvas#arena').waitFor();
    frame=await page.locator('#battleFrame').elementHandle().then(el=>el.contentFrame());
    await frame.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.dialog==='error'||window.panelQA?.rounds.some(r=>r.panels.length===2&&r.panels.every(d=>d.rest)),null,{timeout:120000});
    assert.deepEqual(await frame.evaluate(()=>VeilbreakBattle.snapshot().errors),[]);
    await page.screenshot({path:path.join(output,id+'.jpg'),quality:83});
    await play.locator('.final-scene[open]').waitFor({timeout:130000});
    const {snapshot,qa}=await frame.evaluate(()=>({snapshot:VeilbreakBattle.snapshot(),qa:panelQA}));
    record.qa=qa;
    record.final={winner:snapshot.winner,finished:snapshot.finished,frame:snapshot.frame,audio:snapshot.audio.panelCues,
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
  await fs.writeFile(path.join(output,'arena.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
