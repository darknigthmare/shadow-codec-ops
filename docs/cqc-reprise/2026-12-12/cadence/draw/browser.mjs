/* Real local portal and combat under Chromium. The clock alone is shortened
 * at Engine.create. No health, damage, score, award, or result is injected. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'../../../../../',process.env.CQC_TEST_DIST==='1'?'dist':'public');
const origin='http://localhost';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,headless:true,
  args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
const report={browser:browser.version(),timerSeconds:1,sessions:[]};

function observe(){
  if(window===parent){
    window.verdict=[];
    addEventListener('message',e=>{
      const frame=document.getElementById('battleFrame');
      if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='vb-result')return;
      const snap=e.source.VeilbreakBattle.snapshot();
      window.verdict.push({result:e.data.result,finale:e.data.finale,actors:snap.actors.map(p=>[p.id,p.life]),
        cadence:snap.cadence,audio:snap.audio.cadence,trace:e.source.drawQA});
    });
    return;
  }
  if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
  const qa=window.drawQA={events:[],labels:[]};
  Object.defineProperty(window,'CQCCombat048Pass8',{configurable:true,set(engine){
    const create=engine.create;
    engine.create=(a,b,options)=>{
      qa.options={mode:options.mode,draws:options.veilbreakDraws,rounds:options.rounds,seconds:options.seconds};
      return create(a,b,{...options,seconds:1});
    };
    Object.defineProperty(window,'CQCCombat048Pass8',{value:engine,configurable:true});
  }});
  Object.defineProperty(window,'VeilbreakCards',{configurable:true,set(cards){
    const observer={...cards,draw(ctx,e){
      if(e.kind==='draw'&&!qa.events.some(r=>r.round===e.round))qa.events.push({round:e.round,final:e.final,winner:e.winner});
      const write=ctx.fillText;
      ctx.fillText=function(text,...args){
        if(!qa.labels.includes(text))qa.labels.push(text);
        return write.call(this,text,...args);
      };
      try{return cards.draw(ctx,e);}finally{ctx.fillText=write;}
    }};
    Object.defineProperty(window,'VeilbreakCards',{value:observer,configurable:true});
  }});
}

async function duel(duo){
  const page=await browser.newPage({viewport:{width:960,height:600},reducedMotion:duo?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(75000);
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
    if(url.origin!==origin||!file.startsWith(root+path.sep))return r.abort();
    await r.fulfill({path:file}).catch(()=>r.abort());
  });
  await page.addInitScript(observe);
  try{
    await page.goto(origin+'/cqc/originals/veilbreak/');
    await page.selectOption('#fighterSelect','vb_rookglass');
    if(duo)await page.check('#duoToggle');
    await page.click('#versusMode');
    await page.selectOption('#controlSelect','local');
    await page.selectOption('#opponentSelect','vb_lockstep');
    await page.click('#launchFree');
    await page.frameLocator('#battleFrame').locator('canvas#arena').press('ShiftRight');
    await page.locator('#resultDialog[open]').waitFor();
    const out=await page.evaluate(()=>{
      const el=id=>document.getElementById(id);
      return {messages:window.verdict,title:el('resultTitle').innerText,kicker:el('resultKicker').innerText,
        detail:el('resultText').innerText,next:!el('resultNext').hidden,replay:!el('reviewFinale').hidden};
    });
    assert.deepEqual(errors,[]);
    assert.equal(out.messages.length,1);
    const [message]=out.messages;
    assert.deepEqual(message.trace.options,{mode:'local',draws:true,rounds:2,seconds:99});
    assert.equal(message.result.winner,-1);
    assert.equal(message.result.metrics.matchEnd,1);
    assert.equal(message.result.metrics.drawnRounds,2);
    assert.equal(message.result.frames,490);
    assert.equal(message.finale,false);
    assert.equal(message.cadence.drawStreak,2);
    assert.deepEqual(message.cadence.wins,[0,0]);
    assert.deepEqual(message.trace.events,[{round:1,final:false,winner:-1},{round:2,final:true,winner:-1}]);
    assert.ok(message.trace.labels.includes('ÉGALITÉ'));
    assert.equal(message.actors.length,duo?4:2);
    assert.ok(message.actors.every(([,life])=>life===10000));
    assert.equal(out.title,'Égalité.');
    assert.equal(out.kicker,'VERSUS LOCAL');
    assert.equal(out.next,false);
    assert.equal(out.replay,false);
    await page.click('#resultBack');
    await page.locator('#resultDialog').waitFor({state:'hidden'});
    const campaign=await page.locator('#campaignCount').innerText();
    assert.match(campaign,/0\s*\/\s*40/);
    report.sessions.push({duo,...out,campaign,errors});
    console.log(duo?'2v2':'1v1',out.title,message.audio);
  }finally{await page.close();}
}
try{
  await duel(false);
  await duel(true);
  if(process.argv.includes('--write'))await fs.writeFile(path.join(import.meta.dirname,'browser.json'),JSON.stringify(report)+'\n');
}finally{await browser.close();}
