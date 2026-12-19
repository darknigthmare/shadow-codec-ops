// Replay the two support bands nearest to an arena wall on opposite sides.
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const {data}=JSON.parse(await readFile(new URL('report.json',import.meta.url)));
const {stages}=JSON.parse(await readFile(new URL('../../../../../public/cqc/data/veilbreak-content.json',import.meta.url)));
const rows=data.flatMap(d=>d.cells.map((cell,index)=>{
  const [,,,h,sole,ratio,offset]=cell;
  const rear=d.sheet.parts[index].feet[0];
  return {d,index,rear,left:230*(offset+(rear-sole)*ratio/h)};
})).sort((a,b)=>a.left-b.left).slice(0,2);
assert.ok(rows.every(o=>o.index===2&&o.d.slot==='low'));
const [a,b]=rows.map(o=>o.d);
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const url=new URL('http://127.0.0.1:'+server.address().port+'/originals/veilbreak/battle.html');
  url.search=new URLSearchParams({mode:'local',stageId:stages[0].id,fighterId:a.fighter,
    opponentId:b.fighter,costume:a.id,opponentCostume:b.id});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.addInitScript(()=>{
    let loop,time;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?(loop=fn,1):raf(fn);
    window.advance=amount=>{
      while(amount>0){
        const n=Math.min(6,amount);
        time=time===undefined?performance.now():time+n*1000/60+.001;
        window.lowDraws=[];
        loop(time);
        amount-=n;
      }
      const {actors,phase,errors}=VeilbreakBattle.snapshot();
      return {actors,phase,errors,draws:window.lowDraws};
    };
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...coords){
      if(image.src?.includes('/assets/low/')){
        const {a,e}=this.getTransform();
        window.lowDraws.push({path:new URL(image.src).pathname.slice(1),coords,a,e});
      }
      return draw.call(this,image,...coords);
    };
  });
  await page.goto(url.href);
  await page.waitForSelector('#fighterHUD');
  await page.focus('#arena');
  await page.evaluate(()=>advance(140));
  for(const key of ['a','ArrowRight'])await page.keyboard.down(key);
  const position=await page.evaluate(()=>advance(106));
  assert.deepEqual(position.actors.map(p=>p.x),[112,1168]);
  for(const key of ['a','ArrowRight'])await page.keyboard.up(key);
  for(const key of ['s','ArrowDown'])await page.keyboard.down(key);
  for(const key of ['j','Numpad1'])await page.keyboard.press(key);
  const state=await page.evaluate(()=>advance(24));
  assert.deepEqual(state.errors,[]);
  assert.deepEqual(state.actors.map(p=>p.pose),['low-recovery','low-recovery']);
  const checks=rows.map(({d,left,rear},side)=>{
    const draw=state.draws.find(x=>x.path===d.path);
    assert.ok(draw);
    const [,,width,,x,,w]=draw.coords;
    const heelX=draw.e+draw.a*(x+rear*w/width);
    const margin=side?1280-heelX:heelX;
    assert.ok(margin>0&&Math.abs(112+left-margin)<.01);
    return {key:d.key,margin:Math.round(margin*100)/100};
  });
  if(process.argv.includes('--write')){
    await page.locator('#arena').screenshot({path:join(import.meta.dirname,'boundary.jpg'),quality:87});
    await writeFile(new URL('boundary.json',import.meta.url),JSON.stringify(checks,null,2)+'\n');
  }
  console.log(checks);
}finally{await browser.close();server.close();}
