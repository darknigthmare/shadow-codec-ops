import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_CHROMIUM||'/usr/bin/chromium',
    args:['--disable-dev-shm-usage','--disk-cache-size=1048576']});
  const traces=[];
  for(const reduced of [false,true]){
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:reduced?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(()=>{
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>{
        if(cb.name!=='loop')return raf(cb);
        window.tickClient=cb;
        return 0;
      };
    });
    const query='mode=training&fighterId=vb_morrow_6&costume=vb_morrow_6_revenant&opponentId=vb_redline&opponentCostume=vb_redline_gala';
    await page.goto(base+'originals/veilbreak/battle.html?'+query);
    await page.waitForFunction(()=>{
      const s=window.VeilbreakBattle?.snapshot();
      return s?.errors.length||s?.phase==='fight'&&!s.loading&&!!window.tickClient;
    });
    const result=await page.evaluate(()=>{
      const report=()=>window.VeilbreakBattle.snapshot();
      if(report().errors.length)throw Error(report().errors.join(', '));
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1152;c.height=648;
      const t=performance.now()+10000;
      window.tickClient(t);
      const samples=[],trace=[];
      for(let i=0;i<60;i++){
        const key=i===0?'KeyW':i===42?'ShiftLeft':i===56?'KeyJ':null;
        if(key)for(const e of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(e,{code:key}));
        window.tickClient(t+(i+1)*16.67);
        const s=report(),p=s.actors[0];
        if(s.errors.length)throw Error(s.errors.join(', '));
        trace.push([s.frame,p.x,p.y,p.attack,p.box]);
        if(p.motion&&samples.at(-1)?.motion!==p.motion)samples.push({motion:p.motion,phase:p.pose});
        const cell=[9,16,35,47].indexOf(i);
        if(cell>=0)g.drawImage(document.querySelector('#arena'),cell%2*576,Math.floor(cell/2)*324,576,324);
      }
      return {trace,samples,metrics:report().metrics,webp:c.toDataURL('image/webp',.9).split(',')[1]};
    });
    assert.deepEqual(errors,[]);
    const actions=result.samples.map(s=>s.motion);
    assert.deepEqual(actions,reduced?[]:['rise','apex','fall','land','dash']);
    assert.equal(result.metrics.jump,1);
    assert.equal(result.metrics.dash,1);
    assert.equal(result.trace.at(-1)[3],'light');
    traces.push(result.trace);
    if(!reduced&&process.argv.includes('--write')){
      await writeFile(new URL('arena.webp',import.meta.url),Buffer.from(result.webp,'base64'));
    }
    await page.close();
    console.log(reduced?'Réduit':'Standard',result.samples,result.metrics);
  }
  assert.deepEqual(traces[0],traces[1]);
  console.log('60 ticks identiques avec et sans mouvement réduit.');
}finally{
  await browser?.close();
  server.close();
}
