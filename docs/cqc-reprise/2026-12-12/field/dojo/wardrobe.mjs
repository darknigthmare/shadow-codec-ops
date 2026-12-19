/* Chromium drives the public selector and the embedded dojo. drawImage is
   observed passively, with no edits to the roster, simulation or game clock. */
import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { chromium, server } from '../../scale/archive/local-browser.mjs';

const dir=import.meta.dirname, base=path.resolve(dir,'../../../../../public/cqc');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=await readFile(path.join(base,'data/veilbreak-content.json'));
const {fighters}=JSON.parse(source);
const families=['gala','chassis','retro','derive','revenant'];
const receipts=new Map(), visuals=new Set(), reached=new Set(), recorded=new Set();
for (const family of families) {
  const receipt=JSON.parse(await readFile(path.join(dir,'..',family,'admission.json'),'utf8'));
  for (const row of receipt.assets) receipts.set(row.costumeId,row);
}
assert.equal(fighters.length,10);
for (const f of fighters) {
  assert.equal(f.costumes.length,8);
  for (const [i,c] of f.costumes.slice(3).entries()) {
    assert.equal(c.id,f.id+'_'+families[i]);
    const row=receipts.get(c.id);
    assert.equal(row.actorId,f.id);
    assert.equal(row.path,c.sprite);
    assert.equal(row.sha256,sha(await readFile(path.join(base,c.sprite))));
    visuals.add(row.sha256);
    assert.deepEqual(row.metrics.alphaBounds24,c.bounds);
    assert.equal(row.metrics.pivotXInBounds,c.pivot);
    assert.equal(c.mechanicalChange,false);
  }
}
assert.equal(visuals.size,50);

// Twenty mirrors exercise the independent wardrobe of each side. The final
// five pair adjacent agents in their fifth new look, one launch per pair.
const groups=[];
for(const [i,f] of fighters.entries()) {
  for(const slot of [3,5]) groups.push([[f,slot+i%2],[f,slot+1-i%2]]);
}
for(let i=0;i<10;i+=2)groups.push([[fighters[i],7],[fighters[i+1],7]]);
const report={chromium:'',catalogueSHA256:sha(source),distinctSpriteSHA256:visuals.size,launches:[],
  maxFootErrorPx:0,maxFloorErrorPx:0,errors:[]};
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH});
report.chromium=browser.version();
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const round=n=>+n.toFixed(5);
const close=(a,b)=>assert.ok(Math.abs(a-b)<.002,'Measured '+a+' expected '+b);

try {
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',err=>report.errors.push(err.message));
  page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+new URL(r.url()).pathname);});
  await page.addInitScript(()=>{
    if(!location.pathname.endsWith('/veilbreak/battle.html'))return;
    const native=CanvasRenderingContext2D.prototype.drawImage;
    const frames=window.observedCostumes={};
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      const result=native.call(this,image,...args);
      if(this.canvas.id==='arena' && args.length===8 && image.currentSrc &&
        /\/assets\/(costumes|fighters)\//.test(image.currentSrc)){
        const key=new URL(image.currentSrc).pathname.slice(1);
        const {a,b,c,d,e,f}=this.getTransform();
        frames[key]={args,a,b,c,d,e,f,count:(frames[key]?.count||0)+1};
      }
      return result;
    };
  });
  await page.goto(origin+'/originals/veilbreak/index.html');
  const waitGame=expr=>page.waitForFunction(expr,null,{timeout:20000});
  const battle=page.frameLocator('#battleFrame');
  const read=()=>battle.locator('#arena').evaluate(()=>window.VeilbreakBattle.snapshot());
  for(const [index,pair] of groups.entries()){
    const picks=pair.map(([f,i])=>f.costumes[i]);
    await page.click('[data-pick="'+pair[0][0].id+'"]');
    await page.click('#trainingMode');
    await page.selectOption('#opponentSelect',pair[1][0].id);
    for(const [side,sel] of ['#matchLeadOutfit','#matchRivalOutfit'].entries()){
      assert.equal(await page.locator(sel+' option').count(),8);
      assert.notEqual(await page.inputValue(sel),picks[side].id);
      await page.selectOption(sel,picks[side].id);
    }
    await page.waitForFunction(expected=>['previewLead','previewRival'].every((id,i)=>{
      const img=document.getElementById(id);
      return img.complete && img.naturalWidth>0 && img.currentSrc.endsWith('/'+expected[i]);
    }),picks.map(c=>c.sprite));
    await page.click('#launchFree');
    await page.locator('#battleLoading').waitFor({state:'hidden'});
    await waitGame(()=>document.getElementById('battleFrame').contentWindow.VeilbreakBattle?.snapshot().frame>=3);
    const {snapshot:s,frames}=await battle.locator('#arena').evaluate(()=>({
      snapshot:window.VeilbreakBattle.snapshot(),frames:window.observedCostumes
    }));
    assert.equal(s.config.mode,'training');
    assert.equal(s.dojo.mode,'idle');
    assert.deepEqual(s.errors,[]);
    assert.deepEqual(Object.keys(frames).sort(),picks.map(c=>c.sprite).sort(),'No base sprite flash in combat');
    const result={j1:picks[0].id,j2:picks[1].id};
    for (const [side,c] of picks.entries()) {
      const actor=s.actors[side], b=actor.bounds, zoom=s.camera.zoom;
      const seen=frames[c.sprite];
      assert.equal(actor.id,pair[side][0].id);
      assert.equal(actor.sprite,c.sprite);
      assert.equal(s.config.outfits[side?'opponentId':'fighterId'],c.id);
      assert.ok(seen.count>0);
      assert.deepEqual(seen.args.slice(0,4),c.bounds);
      const [x,y,w,h]=seen.args.slice(4);
      close(x,0); close(y,0); close(w,b.w); close(h,b.h);
      close(h,230*actor.meters/1.78); close(w/h,c.bounds[2]/c.bounds[3]);
      close(seen.a,side?-zoom:zoom); close(seen.b,0); close(seen.c,0); close(seen.d,zoom);
      close(Math.min(seen.e,seen.e+seen.a*w),b.x*zoom);
      const [l,r]=receipts.get(c.id).metrics.feetCenterPixelsX;
      const centre=((l+r)/2-c.bounds[0])/c.bounds[2];
      const foot=seen.e+seen.a*w*centre, floor=seen.f+seen.d*h;
      close(foot,actor.x*zoom); close(floor,568);
      report.maxFootErrorPx=Math.max(report.maxFootErrorPx,Math.abs(foot-actor.x*zoom));
      report.maxFloorErrorPx=Math.max(report.maxFloorErrorPx,Math.abs(floor-568));
      reached.add(c.id);
    }
    const family=families[pair[1][1]-3];
    if(!recorded.has(family)){
      const arena=battle.locator('#arena');
      await arena.press('r');
      await arena.press('j');
      await waitGame(()=>{
        const s=document.getElementById('battleFrame').contentWindow.VeilbreakBattle.snapshot();
        return s.dojo.mode==='recording' && s.metrics.start>0;
      });
      await arena.press('r');
      const saved=await read();
      assert.equal(saved.dojo.last,'Léger');
      assert.ok(saved.dojo.length>0 && !saved.actors[0].attack);
      await page.waitForFunction(n=>document.getElementById('battleFrame').contentWindow.VeilbreakBattle.snapshot().frame>n+68,saved.frame);
      await arena.press('p');
      await waitGame(()=>{
        const s=document.getElementById('battleFrame').contentWindow.VeilbreakBattle.snapshot();
        return s.dojo.loops===1 && s.metrics.start>=2;
      });
      const replay=await read();
      assert.equal(replay.actors[1].sprite,picks[1].sprite);
      result.replayed={ticks:saved.dojo.length,starts:replay.metrics.start};
      recorded.add(family);
    }
    await battle.locator('#exitButton').click();
    await page.locator('#battleOverlay').waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.getElementById('battleFrame').src==='about:blank');
    report.launches.push(result);
    console.log(index+1,result.j1,result.j2);
  }
  assert.equal(report.launches.length,25);
  assert.equal(reached.size,50);
  assert.equal(recorded.size,5);
  assert.deepEqual(report.errors,[]);
  report.verifiedPoses=reached.size;
  report.replayFamilies=[...recorded].sort();
  report.maxFootErrorPx=round(report.maxFootErrorPx);
  report.maxFloorErrorPx=round(report.maxFloorErrorPx);
  await writeFile(path.join(dir,'wardrobe.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report.verifiedPoses,report.maxFootErrorPx,report.maxFloorErrorPx);
} finally {
  await browser.close();
  server.close();
}
