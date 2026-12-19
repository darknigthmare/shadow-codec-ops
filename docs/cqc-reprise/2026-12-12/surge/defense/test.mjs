// Run from the repository root with --write to refresh the checks and boards.
// For incremental production, --pending checks only changed outfits and --quick skips JPEGs.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {verify,phases} from './verify.mjs';
import {boards} from './boards.mjs';
const root=new URL('../../../../../public/cqc/',import.meta.url),prefix='originals/veilbreak/';
const read=f=>readFile(new URL(f,root),'utf8');
const {fighters,stages}=JSON.parse(await read('data/veilbreak-content.json'));
const report=JSON.parse(await readFile(new URL('report.json',import.meta.url)));
const out=new URL('qa.json',import.meta.url);
const checks=await verify(await read(prefix+'battle-defense.js'),report,fighters);
const write=process.argv.includes('--write'),pending=process.argv.includes('--pending');
const outfits=report.data;
if(!pending){
  assert.deepEqual(report.pending,[]);
  assert.deepEqual(outfits.map(d=>d.id),fighters.flatMap(f=>f.costumes.map(c=>c.id)));
  assert.equal(report.files,outfits.length);
  assert.equal(report.outfits,outfits.length);
  assert.equal(report.poses,outfits.length*4);
}
const prev=pending?JSON.parse(await readFile(out).catch(e=>{if(e.code!=='ENOENT')throw e;return '{}';})):{};
const hashes=Object.fromEntries(outfits.map(d=>[d.id,d.sha256]));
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
    for(let i=0;i<30;i++){
      const s=stepMatch(6);
      if(s.phase==='fight')return s;
    }
  });
  assert.ok(start);
  assert.deepEqual(start.errors,[]);
  assert.deepEqual(start.actors.map(x=>x.sprite),[a.sprite,b.sprite]);
  return start;
}
async function press(page,down=[],up=[]){
  for(const key of up)await page.keyboard.up(key);
  for(const key of down)await page.keyboard.down(key);
  return page.evaluate(()=>stepMatch(1));
}

function validate(s,start,d,side,phase){
  const actor=s.actors[side],sign=side?-1:1;
  assert.equal(actor.pose,phase,d.id+' · '+phase);
  const draw=s.draws.find(x=>Math.sign(x.matrix[0])===sign);
  assert.ok(draw,d.id+' · '+phase+' · dessin');
  const {path,matrix:[a,b,c,e],coords}=draw;
  const [sx,sy,sw,sh,dx,dy,dw,dh]=coords;
  const [x,y,w,h,sole,ratio]=d.cells[phases.indexOf(phase)];
  const standing=start.actors[side].bounds;
  assert.equal(path,d.path);
  assert.deepEqual([sx,sy,sw,sh],[x,y,w,h]);
  assert.ok(Math.abs(dw/dh-sw/sh)<.00001);
  assert.ok(Math.abs(dh-standing.h*ratio)<.001,d.id+' · taille debout');
  assert.ok(Math.abs(dy+dh-standing.h)<.001,d.id+' · ligne de sol');
  assert.ok(Math.abs(dx+sole*dh/sh-standing.w*findPivot(d))<.001,d.id+' · centre des appuis');
  assert.equal(Math.abs(b),0);
  assert.equal(Math.abs(c),0);
  assert.ok(Math.abs(Math.abs(a)-e)<.001);
  assert.deepEqual(s.errors,[]);
}
function findPivot(d){
  return fighters.find(f=>f.id===d.fighter).costumes.find(c=>c.id===d.id).pivot;
}

try{
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await page.addInitScript(()=>{
    let loop,time;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?(loop=fn,1):raf(fn);
    window.stepMatch=(frames=1)=>{
      time=time===undefined?performance.now():time+frames*1000/60+.001;
      window.draws=[];
      loop(time);
      const {actors,phase,errors}=window.VeilbreakBattle.snapshot();
      return {actors,phase,errors,draws:window.draws};
    };
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...coords){
      if(image.src?.includes('/assets/defense/')){
        const {a,b,c,d}=this.getTransform();
        window.draws.push({path:new URL(image.src).pathname.slice(1),matrix:[a,b,c,d],coords});
      }
      return draw.call(this,image,...coords);
    };
  });
  const remaining=outfits.filter(d=>!arena.has(d.id));
  const guard=['q','Numpad0'],down=['s','ArrowDown'],inward=['d','ArrowLeft'];
  for(let n=0;n<remaining.length;n+=2){
    const duo=[remaining[n],remaining[n+1]||outfits.find(d=>d!==remaining[n])];
    const startState=await start(page,duo);
    const high=await press(page,guard);
    const low=await press(page,down,guard);
    const lowGuard=await press(page,guard);
    for(const [i,state] of [high,low,lowGuard].entries()){
      duo.forEach((d,j)=>validate(state,startState,d,j,phases[i]));
    }
    const idle=await press(page,[],[...guard,...down]);
    assert.deepEqual(idle.actors.map(a=>a.pose),[null,null]);
    // Close the distance using real controls. Each actor receives a light
    // contact from its opponent and must draw the fourth native silhouette.
    for(const side of [0,1]){
      await press(page,inward);
      await page.evaluate(()=>{
        for(let i=0;i<16;i++){
          const [a,b]=stepMatch(6).actors;
          if(b.x-a.x<90)break;
        }
      });
      await press(page,[],inward);
      await page.keyboard.press(side?'j':'Numpad1');
      const stagger=await page.evaluate(side=>{
        for(let i=0;i<25;i++){
          const s=stepMatch(1);
          if(s.actors[side].pose==='stagger')return s;
        }
      },side);
      assert.ok(stagger,duo[side].id+' · recul');
      validate(stagger,startState,duo[side],side,'stagger');
      await page.evaluate(()=>{for(let i=0;i<8;i++)stepMatch(6);});
    }
    duo.forEach(d=>arena.add(d.id));
    console.log(duo.map(d=>d.id).join(' / '));
  }
  // The Riptide atlas takes over these four actions. Force the optional
  // sheets to fail here so the illustrated crouch fallback remains covered.
  const failedSheets='**/assets/low/*.png';
  await page.route(failedSheets,r=>r.fulfill({status:200,contentType:'image/png',body:''}));
  const transitions=[];
  for(const f of fighters)for(const [name,move] of Object.entries(f.combat.moves)){
    if(!move.lowProfile)continue;
    const a=outfits.find(d=>d.fighter===f.id),b=outfits.find(d=>d.fighter!==f.id);
    if(!a||!b)continue;
    const startState=await start(page,[a,b]);
    await page.keyboard.down('s');
    await page.keyboard.press(name==='specialDown'?'i':'j');
    const transition=await page.evaluate(()=>stepMatch(2));
    await page.keyboard.up('s');
    assert.equal(transition.actors[0].attack,name);
    validate(transition,startState,a,0,'crouch');
    transitions.push({id:f.id,move:name});
  }
  await page.unroute(failedSheets);
  const sample=[outfits[0],outfits.find(d=>d.fighter!==outfits[0].fighter)];
  // A damaged first sheet retains the exact base outfit. The opposite
  // player keeps their own posture, including with reduced motion.
  let damaged=false;
  await page.route(base+sample[0].path,route=>{
    damaged=true;
    return route.fulfill({status:200,contentType:'image/png',body:''});
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  const startState=await start(page,sample);
  assert.ok(damaged);
  const fallback=await press(page,[...down,...guard]);
  assert.equal(fallback.actors[0].pose,null);
  assert.equal(fallback.actors[0].sprite,sample[0].sprite);
  validate(fallback,startState,sample[1],1,'low-guard');
  assert.equal(arena.size,outfits.length);
  assert.deepEqual(errors,[]);
  if(write){
    if(!process.argv.includes('--quick'))await boards(browser,base,fighters,outfits);
    await writeFile(out,JSON.stringify({arena:outfits.map(o=>o.id),checks,transitions,hashes,
      fallback:sample[0].id,reducedMotion:true,errors},null,2)+'\n');
  }
  console.log({tested:remaining.length,arena:arena.size,transitions,errors});
}finally{await browser.close();server.close();}
