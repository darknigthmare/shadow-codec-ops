/* Short-clock Pass8 matches in Chromium with the live audio graph. Inputs
   and timer expiry alone decide every round. No synthetic combat events. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const files=['src/cqc-pass8-combat-engine.js','originals/veilbreak/battle-cadence.js',
             'originals/veilbreak/battle-audio.js'];
const digests=Object.fromEntries(await Promise.all(files.map(async file=>
  [file,createHash('sha256').update(await readFile(new URL(file,root))).digest('hex')])));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const matches=[];
  for(const mode of ['local','cpu']){
    await page.goto(base+'data/veilbreak-content.json');
    for(const file of files)await page.addScriptTag({url:base+file});
    await page.evaluate(async mode=>{
      const E=CQCCombat048Pass8;
      const {fighters}=await (await fetch('/data/veilbreak-content.json')).json();
      const p=fighters.find(f=>f.id==='vb_blind_ledger');
      const s=E.create(p,p,{mode,seconds:5,rounds:2,veilbreakDraws:true});
      const api=VeilbreakAudio.create(),visual=VeilbreakCadence.create(api);
      const events=[];
      const original=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        events.push({round:s.round,frame:s.frame,phase:s.phase,remaining:s.phaseT,
          durationMs:Math.round(this.buffer.duration*1000),rate:this.buffer.sampleRate});
        return original.apply(this,args);
      };
      function step(a={},b={}){
        const inputs=[{...E.empty(),...a},{...E.empty(),...b}];
        E.step(s,inputs);
        api.tick(s);
        visual.advance(s,inputs);
      }
      window.simulation={s,api,step,events};
      step();
    },mode);
    await page.keyboard.press('z');
    await page.waitForFunction(()=>simulation.api.snapshot().context==='running');
    const result=await page.evaluate(async mode=>{
      const {s,api,step,events}=simulation;
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const rounds=[];
      for(let round=1;round<=3;round++){
        const draw=round===1;
        while(s.phase==='intro')step();
        if(s.phase!=='fight'||s.round!==round)throw Error('Missing round');
        const both=mode==='local'?{taunt:true}:{};
        step({taunt:true},both);
        for(let i=0;i<70;i++)step();
        let attacked=false;
        while(s.phase==='fight'&&s.frame<1600){
          if(draw||attacked)step();
          else{
            const close=s.b.x-s.a.x<96;
            const input=close?{slot:'light'}:mode==='local'?{right:true}:{left:true};
            if(mode==='local')step(input);else step({},input);
            attacked=close;
          }
        }
        if(s.phase!=='roundEnd')throw Error('Clock');
        const from=s.phaseT,life=[s.a.life,s.b.life];
        const before=api.snapshot().cadence;
        // Let the live mix drain before accelerating the next round.
        await wait(920);
        while(!s.finished&&s.phase==='roundEnd')step();
        rounds.push({round,from,life,draw,attacked,before,after:api.snapshot().cadence});
      }
      return {mode,winner:s.winner,finished:s.finished,rounds,events:events.filter(e=>e.rate===24000),
              cadence:api.snapshot().cadence};
    },mode);
    assert.ok(result.finished);
    assert.equal(result.winner,mode==='local'?0:1);
    assert.deepEqual(result.cadence,{intro:3,taunt:mode==='local'?6:3,win:2,draw:1,outro:1});
    assert.equal(result.rounds[0].before.draw,1);
    assert.equal(result.rounds[1].before.win,1);
    assert.equal(result.rounds[1].before.outro,0);
    assert.equal(result.events.length,Object.values(result.cadence).reduce((a,b)=>a+b,0));
    const verdicts=result.events.filter(e=>e.phase==='roundEnd');
    assert.deepEqual(verdicts.map(e=>e.remaining),[90,90,90,35]);
    assert.deepEqual(verdicts.map(e=>e.durationMs),[670,753,753,494]);
    matches.push(result);
  }
  assert.deepEqual(errors,[]);
  const report={chromium:browser.version(),digests,matches,errors};
  if(process.argv.includes('--write'))await writeFile(new URL('duels.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log(matches.map(({mode,winner,cadence})=>({mode,winner,cadence})));
}finally{await browser.close();server.close()}
