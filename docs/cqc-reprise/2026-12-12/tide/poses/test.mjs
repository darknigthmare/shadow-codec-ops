// Run from the repository root. Add --write to refresh the checks and boards,
// --pending to exercise only newly installed outfits, --quick to skip boards.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {verify} from './verify.mjs';

const root=new URL('../../../../../public/cqc/',import.meta.url);
const read=file=>readFile(new URL(file,root),'utf8');
const prefix='originals/veilbreak/';
const {fighters,stages}=JSON.parse(await read('data/veilbreak-content.json'));
const reportPath=new URL('report.json',import.meta.url);
const report=JSON.parse(await readFile(reportPath));
const {data}=report;
const checks=await verify(await read(prefix+'battle-outfit-poses.js'),data,fighters);
assert.deepEqual(report.checks,checks);
const write=process.argv.includes('--write');
const arena=new Set(process.argv.includes('--pending')?report.arena:[]);
const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';

async function contactSheets(){
  const page=await browser.newPage();
  await page.goto(base+'data/veilbreak-content.json');
  await page.addScriptTag({url:base+prefix+'battle-outfit-poses.js'});
  await page.addScriptTag({url:base+prefix+'battle-poses.js'});
  for(const entry of fighters[0].costumes.slice(1)){
    const family=entry.id.slice(fighters[0].id.length+1);
    const admitted=fighters.flatMap(f=>{
      const c=f.costumes.find(c=>c.id===f.id+'_'+family);
      return data.some(d=>d.id===c.id)?[{...c,name:f.name}]:[];
    });
    if(!admitted.length)continue;
    const rows=Math.ceil(admitted.length/2);
    await page.setViewportSize({width:1720,height:rows*265+52});
    await page.evaluate(async list=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      document.body.replaceChildren(canvas);
      document.body.style.margin=0;
      canvas.width=innerWidth;canvas.height=innerHeight;
      ctx.fillStyle='#102229';ctx.fillRect(0,0,canvas.width,canvas.height);
      const load=async path=>{const image=new Image();image.src='/'+path;await image.decode();return {image};};
      const poses=window.VeilbreakPoses,packs=await poses.load(list.map(f=>f.sprite),load);
      for(let i=0;i<2;i++){
        ctx.fillStyle='#e3c991';ctx.font='bold 15px monospace';ctx.textAlign='center';
        ['Attente','Préparation','Action','Reprise'].forEach((label,j)=>ctx.fillText(label,i*860+99+j*214,30));
      }
      for(const [i,f] of list.entries()){
        const [sx,sy,sw,sh]=f.bounds,pivot=f.pivot;
        const source=await load(f.sprite),pack=packs.get(f.sprite),h=214,w=h*sw/sh;
        const x=i%2*860,y=Math.floor(i/2)*265+297;
        ctx.fillStyle=i%2?'#203840':'#142e37';ctx.fillRect(x+4,y-251,852,261);
        ctx.fillStyle='#b9e8d9';ctx.font='bold 14px monospace';ctx.textAlign='left';ctx.fillText(f.name,x+16,y-231);
        ctx.fillStyle='#a5d6cd88';ctx.fillRect(x+4,y,852,1);
        for(let j=0;j<4;j++){
          ctx.save();
          ctx.translate(x+99+j*214-w*pivot,y-h);
          if(!j)ctx.drawImage(source.image,sx,sy,sw,sh,0,0,w,h);
          else poses.draw(ctx,pack.cells[j-1],w,h,pivot);
          ctx.restore();
        }
      }
    },admitted);
    await page.screenshot({path:join(import.meta.dirname,'poses-'+family+'.jpg'),quality:81});
  }
  await page.close();
}

try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  // Use the standalone arena and drive its own animation callback one
  // simulation tick at a time. Both sides can choose the same fighter.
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
    window.posesDrawn=[];
    window.baseDrawn=new Set();
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src?.includes('/assets/outfit-poses/'))window.posesDrawn.push([image.src.split('/').pop(),this.getTransform().a,...args.slice(0,4)]);
      if(image.src?.includes('/assets/costumes/'))window.baseDrawn.add(new URL(image.src).pathname.slice(1));
      return draw.call(this,image,...args);
    };
  });
  const remaining=data.filter(d=>!arena.has(d.id));
  for(let n=0;n<remaining.length;n+=2){
    const first=remaining[n],second=remaining[n+1]||data.find(d=>d!==first)||first;
    const url=new URL(base+prefix+'battle.html');
    url.search=new URLSearchParams({mode:'training',stageId:stages[0].id,
      fighterId:first.fighter,opponentId:second.fighter,costume:first.id,opponentCostume:second.id});
    await page.goto(url.href);
    await page.waitForSelector('#fighterHUD');
    await page.focus('#arena');
    const start=await page.evaluate(()=>{
      for(let i=0;i<190;i++){
        const snap=stepMatch();
        if(snap.phase==='fight')return snap;
      }
    });
    assert.ok(start);
    assert.deepEqual(start.errors,[]);
    const duo=[first,second];
    for(const [i,d] of duo.entries()){
      assert.equal(start.actors[i].sprite,d.sprite);
      if(i)await page.keyboard.press('r');
      await page.keyboard.press('j');
      const observed=await page.evaluate(i=>{
        const seen=new Set();
        for(let n=0;n<45;n++){
          const phase=stepMatch().actors[i].pose;
          if(phase)seen.add(phase);
          else if(seen.size)break;
        }
        return [...seen];
      },i);
      assert.deepEqual(observed,['anticipation','active','recovery'],d.id);
      const actual=await page.evaluate(()=>window.posesDrawn.splice(0));
      const unique=new Map(actual.map(([file,a,...args])=>[JSON.stringify(args),{file,a,args}]));
      assert.equal(unique.size,3);
      for(const [j,draw] of [...unique.values()].entries()){
        assert.equal(draw.file,d.id+'.png');
        assert.equal(Math.sign(draw.a),i?-1:1);
        assert.deepEqual(draw.args,d.sheet.parts[j].bounds);
      }
      arena.add(d.id);
    }
    console.log(duo.map(d=>d.id).join(' / '));
  }
  // Damage a response in this browser session only. The optional sheet
  // must never replace a missing animation with a different costume.
  const missing=data[0];
  if(missing){
    let intercepted=false;
    await page.route(base+missing.path,route=>{
      intercepted=true;
      return route.fulfill({status:200,contentType:'image/png',body:''});
    });
    const url=new URL(base+prefix+'battle.html');
    url.search=new URLSearchParams({mode:'training',fighterId:missing.fighter,costume:missing.id});
    await page.goto(url.href);
    await page.waitForSelector('#fighterHUD');
    await page.focus('#arena');
    assert.ok(intercepted);
    assert.ok(await page.evaluate(()=>{
      for(let i=0;i<190;i++)if(stepMatch().phase==='fight')return true;
    }));
    await page.keyboard.press('j');
    const fallback=await page.evaluate(sprite=>{
      let light=0;
      for(let n=0;n<45;n++){
        baseDrawn.clear();
        const s=stepMatch(),a=s.actors[0];
        if(s.errors.length||a.pose||a.sprite!==sprite||!baseDrawn.has(sprite))return false;
        if(a.attack==='light')light++;
      }
      return light>0&&!posesDrawn.length;
    },missing.sprite);
    assert.ok(fallback,missing.id+' · fallback');
  }
  assert.deepEqual(errors,[]);
  assert.equal(arena.size,data.length);
  if(write){
    if(!process.argv.includes('--quick'))await contactSheets();
    // Admission may have advanced during the browser run. Only record a
    // case if the installed sheet is still byte-for-byte identical.
    const latest=JSON.parse(await readFile(reportPath));
    const passed=new Set(latest.arena);
    for(const row of latest.data){
      if(arena.has(row.id)&&data.some(d=>d.id===row.id&&d.sha256===row.sha256))passed.add(row.id);
    }
    latest.arena=latest.data.map(d=>d.id).filter(id=>passed.has(id));
    latest.fallback=missing?.id;
    await writeFile(reportPath,JSON.stringify(latest,null,2)+'\n');
  }
  console.log({tested:remaining.length,arena:arena.size,errors});
}finally{
  await browser.close();
  server.close();
}
