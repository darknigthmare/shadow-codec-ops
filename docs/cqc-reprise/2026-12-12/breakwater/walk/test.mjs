// Run from the repository root. Add --write for the evidence and boards.
// --pending tests only costumes without a matching earlier check.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {verify} from './verify.mjs';
import {boards} from './boards.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url),prefix='originals/veilbreak/';
const read=f=>readFile(new URL(f,root),'utf8');
const {fighters,stages}=JSON.parse(await read('data/veilbreak-content.json'));
const report=JSON.parse(await readFile(new URL('report.json',import.meta.url)));
const out=new URL('qa.json',import.meta.url);
const checks=await verify(await read(prefix+'battle-walk.js'),report,fighters);
const write=process.argv.includes('--write');
const outfits=report.data.filter(d=>!d.between);
if(!process.argv.includes('--pending')){
  assert.deepEqual(report.pending,[]);
  assert.deepEqual(outfits.map(d=>d.id),fighters.flatMap(f=>f.costumes.map(c=>c.id)));
  assert.equal(report.files,report.data.length);
  assert.equal(report.outfits,outfits.length);
  assert.equal(report.poses,checks.reduce((n,c)=>n+c.poses,0));
  for(const row of checks)assert.equal(row.poses,row.id.endsWith('_service')?8:4,row.id);
}
const prev=process.argv.includes('--pending')?JSON.parse(await readFile(out)):{};
const hashes=Object.fromEntries(outfits.map(d=>[d.id,report.data.filter(s=>s.id===d.id).map(a=>a.sha256).join('/')]));
const arena=new Set((prev.arena||[]).filter(id=>hashes[id]&&prev.hashes?.[id]===hashes[id]));
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';

async function start(page,[a,b]){
  const url=new URL(base+prefix+'battle.html');
  url.search=new URLSearchParams({mode:'local',stageId:stages[0].id,fighterId:a.fighter,
    opponentId:b.fighter,costume:a.id,opponentCostume:b.id});
  await page.goto(url.href);
  await page.waitForSelector('#fighterHUD');
  await page.focus('#arena');
  const start=await page.evaluate(()=>{
    for(let i=0;i<190;i++){
      const s=stepMatch();
      if(s.phase==='fight')return s;
    }
  });
  assert.ok(start);
  assert.deepEqual(start.errors,[]);
  assert.deepEqual(start.actors.map(x=>x.sprite),[a.sprite,b.sprite]);
}
async function moveBoth(page,backwards){
  const keys=backwards?['a','ArrowRight']:['d','ArrowLeft'];
  for(const key of keys)await page.keyboard.down(key);
  const result=await page.evaluate(()=>{
    walkDrawn.length=0;
    const seen=[new Set(),new Set()];
    const start=VeilbreakBattle.snapshot();
    let delta;
    for(let i=0;i<85;i++){
      const snap=stepMatch();
      delta=snap.actors.map((a,j)=>a.x-start.actors[j].x);
      snap.actors.forEach((a,j)=>{if(a.pose)seen[j].add(a.pose);});
      if(delta.every(x=>Math.abs(x)>225))break;
    }
    return {poses:seen.map(s=>[...s]),draws:walkDrawn.splice(0),delta};
  });
  for(const key of keys)await page.keyboard.up(key);
  assert.ok(await page.evaluate(()=>stepMatch().actors.every(a=>a.pose===null)));
  return result;
}
try{
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await page.addInitScript(()=>{
    let loop,time;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?(loop=fn,1):raf(fn);
    window.stepMatch=()=>{
      time=time===undefined?performance.now():time+1000/60+.001;
      loop(time);
      return window.VeilbreakBattle.snapshot();
    };
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.walkDrawn=[];
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src?.includes('/assets/walk/'))window.walkDrawn.push([new URL(image.src).pathname.slice(1),Math.sign(this.getTransform().a),...args]);
      return draw.call(this,image,...args);
    };
  });
  const remaining=outfits.filter(d=>!arena.has(d.id));
  for(let n=0;n<remaining.length;n+=2){
    const duo=[remaining[n],remaining[n+1]||outfits.find(d=>d!==remaining[n])];
    await start(page,duo);
    for(const backwards of [true,false]){
      const {poses,draws,delta}=await moveBoth(page,backwards);
      for(const [side,d] of duo.entries()){
        const sign=side?-1:1;
        assert.ok(delta[side]*sign*(backwards?-1:1)>180,d.id);
        const sheets=report.data.filter(s=>s.id===d.id);
        const expected=[];
        for(let i=0;i<4;i++)for(const sheet of sheets){
          expected.push([sheet.path,sign,...sheet.cells[i].slice(0,4)]);
        }
        const unique=new Set();
        for(const [path,s,...coords] of draws){
          if(s!==sign)continue;
          assert.equal(coords.length,8);
          const [sx,sy,sw,sh,,,dw,dh]=coords;
          assert.ok(Math.abs(sw/sh-dw/dh)<.00001,d.id+' · proportions');
          unique.add(JSON.stringify([path,s,sx,sy,sw,sh]));
        }
        assert.equal(poses[side].length,expected.length,d.id+' · cycle');
        assert.deepEqual(unique,new Set(expected.map(x=>JSON.stringify(x))),d.id+' · découpes');
        if(backwards){
          assert.equal(poses[side][0],'walk-1');
          assert.equal(poses[side][1],sheets.length===2?'walk-8':'walk-7');
        }
        arena.add(d.id);
      }
    }
    console.log(duo.map(d=>d.id).join(' / '));
  }
  const sample=[outfits[0],outfits.find(d=>d.fighter!==outfits[0].fighter)];
  // A damaged first sheet retains the exact base outfit. The other
  // side of the match must keep its own complete walk cycle.
  let damaged=false;
  await page.route(base+sample[0].path,route=>{
    damaged=true;
    return route.fulfill({status:200,contentType:'image/png',body:''});
  });
  await start(page,sample);
  assert.ok(damaged);
  const fallback=await moveBoth(page,true);
  assert.equal(fallback.poses[0].length,0);
  assert.ok(fallback.poses[1].length>=4);
  assert.ok(fallback.draws.every(([,sign])=>sign===-1));
  await page.unroute(base+sample[0].path);
  await page.emulateMedia({reducedMotion:'reduce'});
  await start(page,sample);
  const suppressed=await moveBoth(page,true);
  assert.deepEqual(suppressed.draws,[]);
  assert.equal(arena.size,outfits.length);
  assert.deepEqual(errors,[]);
  if(write){
    if(!process.argv.includes('--quick'))await boards(browser,base,fighters,outfits);
    await writeFile(out,JSON.stringify({arena:outfits.map(o=>o.id),checks,hashes,
      fallback:sample[0].id,reducedMotion:true,errors},null,2)+'\n');
  }
  console.log({tested:remaining.length,arena:arena.size,errors});
}finally{await browser.close();server.close();}
