// Run from the repository root with --write to refresh the checks and boards.
// For incremental production, --pending checks only changed outfits and --quick skips JPEGs.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {verify,phases} from './verify.mjs';
import {boards} from './boards.mjs';
const root=new URL('../../../../../public/cqc/',import.meta.url),prefix='originals/veilbreak/';
const read=f=>readFile(new URL(f,root),'utf8');
const {fighters,stages}=JSON.parse(await read('data/veilbreak-content.json'));
const report=JSON.parse(await readFile(new URL('report.json',import.meta.url)));
const out=new URL('qa.json',import.meta.url);
const checks=await verify(await read(prefix+'battle-low.js'),report,fighters);
const write=process.argv.includes('--write'),pending=process.argv.includes('--pending');
const outfits=report.data;
if(!pending){
  assert.deepEqual(report.pending,[]);
  assert.deepEqual(outfits.map(d=>d.key),fighters.flatMap(f=>f.costumes.flatMap(c=>(f.id==='vb_switchback'?['low','specialDown']:['low']).map(slot=>c.id+'_'+slot))));
  assert.equal(report.files,outfits.length);
  assert.equal(report.outfits,new Set(outfits.map(d=>d.id)).size);
  assert.equal(report.poses,outfits.length*3);
}
const prev=pending?JSON.parse(await readFile(out).catch(e=>{if(e.code!=='ENOENT')throw e;return '{}';})):{};
const hashes=Object.fromEntries(outfits.map(d=>[d.key,d.sha256]));
const geometry=Object.fromEntries(outfits.map(d=>[d.key,createHash('sha256').update(JSON.stringify([d.cells,d.contact])).digest('hex')]));
const arena=new Set((prev.arena||[]).filter(id=>hashes[id]&&prev.hashes?.[id]===hashes[id]&&prev.geometry?.[id]===geometry[id]));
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
function validate(s,start,d,side,phase){
  const name=d.slot+'-'+phase;
  const actor=s.actors[side],sign=side?-1:1;
  assert.equal(actor.attack,d.slot);
  assert.equal(actor.pose,name,d.key+' · '+phase);
  const draw=s.draws.find(x=>Math.sign(x.matrix[0])===sign);
  assert.ok(draw,d.id+' · '+phase+' · dessin');
  const {path,matrix:[a,b,c,e],coords}=draw;
  const [sx,sy,sw,sh,dx,dy,dw,dh]=coords;
  const [x,y,w,h,sole,ratio,offset]=d.cells[phases.indexOf(phase)];
  const standing=start.actors[side].bounds;
  assert.equal(path,d.path);
  assert.deepEqual([sx,sy,sw,sh],[x,y,w,h]);
  assert.ok(Math.abs(dw/dh-sw/sh)<.00001);
  assert.ok(Math.abs(dh-standing.h*ratio)<.001,d.id+' · taille debout');
  assert.ok(Math.abs(dy+dh-standing.h)<.001,d.id+' · ligne de sol');
  assert.ok(Math.abs(dx+sole*dh/sh-standing.w*findPivot(d)-standing.h*offset)<.001,d.id+' · centre des appuis');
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
      const {actors,phase,errors,frame}=window.VeilbreakBattle.snapshot();
      return {actors,phase,errors,frame,draws:window.draws};
    };
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...coords){
      if(image.src?.includes('/assets/low/')){
        const {a,b,c,d}=this.getTransform();
        window.draws.push({path:new URL(image.src).pathname.slice(1),matrix:[a,b,c,d],coords});
      }
      return draw.call(this,image,...coords);
    };
  });
  const remaining=outfits.filter(d=>!arena.has(d.key));
  async function begin(pair){
    const lower=['s','ArrowDown'];
    for(const key of lower)await page.keyboard.down(key);
    for(const [side,d] of pair.entries()){
      await page.keyboard.press(d.slot==='low'?['j','Numpad1'][side]:['i','Numpad4'][side]);
    }
    const s=await page.evaluate(()=>stepMatch(1));
    for(const key of lower)await page.keyboard.up(key);
    return s;
  }
  for(let n=0;n<remaining.length;n+=2){
    const pair=[remaining[n],remaining[n+1]||outfits.find(d=>d.key!==remaining[n].key)];
    const initial=await start(page,pair);
    const first=await begin(pair);
    assert.equal(first.frame,initial.frame+1);
    const moves=pair.map(d=>fighters.find(f=>f.id===d.fighter).combat.moves[d.slot]);
    const milestones=moves.map(({startup,active,recovery})=>[1,startup,startup+active,startup+active+recovery]);
    const steps=[...new Set(milestones.flat())].sort((a,b)=>a-b);
    let elapsed=1;
    for(const tick of steps){
      const s=tick===1?first:await page.evaluate(count=>{
        while(count>6){stepMatch(6);count-=6;}
        return stepMatch(count);
      },tick-elapsed);
      elapsed=tick;
      assert.equal(s.frame,initial.frame+tick);
      for(const [side,d] of pair.entries()){
        const index=milestones[side].indexOf(tick);
        if(index<0)continue;
        if(index===3){
          assert.equal(s.actors[side].pose,null);
          assert.equal(s.actors[side].attack,null);
          const travel=moves[side].travel?moves[side].travel*moves[side].active*(side?-1:1):0;
          assert.equal(s.actors[side].x-initial.actors[side].x,travel);
          assert.equal(s.actors[side].life,initial.actors[side].life);
        }else validate(s,initial,d,side,phases[index]);
      }
    }
    pair.forEach(d=>arena.add(d.key));
    console.log(pair.map(d=>d.key).join(' / '));
  }
  // Missing low sheets retain the existing fallback while the opposite
  // player continues the gesture with reduced motion enabled.
  const a=outfits.find(d=>d.fighter==='vb_latch'&&d.slot==='low');
  const b=outfits.find(d=>d.fighter==='vb_switchback'&&d.slot==='specialDown');
  let fallback=null;
  if(a&&b){
    let damaged=false;
    await page.route(base+a.path,route=>{
      damaged=true;
      return route.fulfill({status:200,contentType:'image/png',body:''});
    });
    await page.emulateMedia({reducedMotion:'reduce'});
    const initial=await start(page,[a,b]);
    assert.ok(damaged);
    const first=await begin([a,b]);
    assert.equal(first.actors[0].pose,'crouch');
    assert.equal(first.actors[0].sprite,a.sprite);
    validate(first,initial,b,1,'anticipation');
    fallback=a.key;
  }else if(!pending)throw Error('Missing low fallback controls');
  assert.equal(arena.size,outfits.length);
  assert.deepEqual(errors,[]);
  if(write){
    if(!process.argv.includes('--quick'))await boards(browser,base,fighters,outfits);
    await writeFile(out,JSON.stringify({arena:outfits.map(o=>o.key),checks,hashes,geometry,
      fallback,reducedMotion:!!fallback,errors},null,2)+'\n');
  }
  console.log({tested:remaining.length,arena:arena.size,fallback,errors});
}finally{await browser.close();server.close();}
