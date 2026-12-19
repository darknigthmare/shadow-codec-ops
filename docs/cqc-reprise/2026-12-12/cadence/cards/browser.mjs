// Take one still of the real arena at initial load. Render the independent
// graphic layer on top of it with the public drawing function.
import {chromium,server} from '../../scale/archive/local-browser.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const writing=process.argv.includes('--write');
const game=resolve(import.meta.dirname,'../../../../../public/cqc');
const module=await readFile(resolve(game,'originals/veilbreak/battle-cards.js'));
const db=JSON.parse(await readFile(resolve(game,'data/veilbreak-content.json'),'utf8'));
const names=[...db.fighters,...db.enemies,...db.bosses].map(f=>f.name);
const screens=[[1440,900],[390,844],[320,520],[568,272],[844,390],[1024,768]];
const report={sha256:createHash('sha256').update(module).digest('hex'),viewports:[]};
let browser;
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const root='http://127.0.0.1:'+server.address().port+'/originals/veilbreak/';
  browser=await chromium.launch({
    ...(process.env.CQC_BROWSER_PATH?{executablePath:process.env.CQC_BROWSER_PATH}:{}),
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']
  });
  const errors=[];
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  // Leave the simulation on its first draw, without touching fighters or HP.
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  await page.goto(root+'battle.html?mode=local&fighterId=vb_morrow_6&opponentId=vb_breakwater&stageId=vb_stage_radio_roof');
  await page.waitForFunction(()=>window.VeilbreakBattle?.snapshot()?.phase==='intro',null,{polling:100});
  if(!(await page.evaluate(()=>!!window.VeilbreakCards)))await page.addScriptTag({url:root+'battle-cards.js'});
  const data=await page.evaluate(names=>{
    const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
    const arena=document.getElementById('arena');
    const overlays=canvas(1280,720),ctx=overlays.getContext('2d',{willReadFrequently:true});
    const cards=[
      {kind:'intro',progress:.26,round:1},
      {kind:'intro',progress:.70,round:1},
      {kind:'win',progress:.45,winner:0,name:'MORROW-6'},
      {kind:'draw',progress:.42,round:2},
      {kind:'outro',progress:.46,winner:1,name:'BREAKWATER',final:true},
      {kind:'taunt',progress:.45,winner:0,name:'MORROW-6'}
    ];
    const board=canvas(1280,1320),g=board.getContext('2d');
    g.fillStyle='#061117';g.fillRect(0,0,board.width,board.height);
    g.drawImage(arena,0,0);
    const render=event=>{
      ctx.clearRect(0,0,1280,720);
      VeilbreakCards.draw(ctx,event);
      return overlays;
    };
    const limits={left:1280,top:720,right:0,bottom:0};
    for(const [i,event] of cards.entries()){
      const layer=render(event);
      const rgba=ctx.getImageData(0,0,1280,720).data;
      let pixels=0;
      for(let j=3;j<rgba.length;j+=4){
        if(!rgba[j])continue;
        pixels++;
        const x=(j>>2)%1280,y=Math.floor((j>>2)/1280);
        limits.left=Math.min(limits.left,x);limits.right=Math.max(limits.right,x);
        limits.top=Math.min(limits.top,y);limits.bottom=Math.max(limits.bottom,y);
      }
      if(pixels<8500)throw Error('Missing card '+event.kind);
      if(!i){g.drawImage(layer,0,0);continue}
      const top=730+(i-1)*117;
      g.drawImage(arena,0,568,1280,108,0,top,1280,108);
      g.drawImage(layer,0,568,1280,108,0,top,1280,108);
    }
    function strip(event){
      render(event);
      return ctx.getImageData(0,581,1280,84).data;
    }
    const identical=(a,b)=>a.every((v,i)=>v===b[i]);
    for(const card of cards){
      const t=card.progress;
      const a=strip({...card,progress:t-.12,reduced:true});
      const b=strip({...card,progress:t+.12,reduced:true});
      if(!identical(a,b))throw Error('Animated in reduced mode '+card.kind);
      const reference=strip(card);
      if(!identical(reference,strip(card)))throw Error('Nondeterministic draw '+card.kind);
      if(!['intro','taunt'].includes(card.kind)&&identical(reference,strip({...card,progress:.1})))
        throw Error('Static transition '+card.kind);
    }
    // Measure the actual typeface used by this browser, including its italic
    // overhang and the horizontal squeeze of long labels on the smaller plate.
    const fillText=ctx.fillText.bind(ctx),textBounds=[];
    ctx.fillText=(label,x,y,max)=>{
      const m=ctx.measureText(label),scale=Math.min(1,max/m.width);
      const {e,f}=ctx.getTransform();
      textBounds.push({label,l:e+x-scale*m.actualBoundingBoxLeft,r:e+x+scale*m.actualBoundingBoxRight,
        t:f+y-m.actualBoundingBoxAscent,b:f+y+m.actualBoundingBoxDescent});
      fillText(label,x,y,max);
    };
    let samples=0,minGap=1280;
    for(const name of names)for(const winner of [0,1])for(const kind of ['win','outro','taunt']){
      textBounds.length=0;
      render({kind,name,winner,progress:.42});
      if(!textBounds.some(t=>t.label===name.toUpperCase()))throw Error('Missing name '+name);
      textBounds.sort((a,b)=>a.l-b.l);
      for(const [i,t] of textBounds.entries()){
        if(t.l<10||t.r>1270||t.t<585||t.b>660)throw Error('Name exceeds strip '+name);
        if(i)minGap=Math.min(minGap,t.l-textBounds[i-1].r);
      }
      if(minGap<0)throw Error('Overlapping text '+name+' '+kind+' '+JSON.stringify(textBounds));
      const strip=ctx.getImageData(0,580,1280,88).data;
      let start=1280,end=-1;
      for(let i=3;i<strip.length;i+=4){
        if(!strip[i])continue;
        const x=(i>>2)%1280;
        start=Math.min(start,x);end=Math.max(end,x);
      }
      if(start<24||end>1255||end-start<160)throw Error('Clipped or missing '+name+' '+kind);
      limits.left=Math.min(limits.left,start);limits.right=Math.max(limits.right,end);
      samples++;
    }
    return {limits,samples,minTextGap:Math.floor(minGap*10)/10,reduced:cards.length,proof:board.toDataURL('image/jpeg',.91).split(',')[1]};
  },names);
  const {proof,...results}=data;
  Object.assign(report,results);
  assert.ok(report.limits.top>568&&report.limits.bottom<=662);
  assert.equal(report.samples,names.length*6);
  for(const [width,height] of screens){
    await page.setViewportSize({width,height});
    const box=await page.evaluate(limits=>{
      const rect=document.getElementById('arena').getBoundingClientRect();
      const scale=Math.min(rect.width/1280,rect.height/720);
      const y=rect.top+(rect.height-720*scale)/2;
      const top=y+limits.top*scale,bottom=y+(limits.bottom+1)*scale;
      const hud=Math.max(...[...document.querySelectorAll('.fighter-panel,.round-panel')].map(e=>e.getBoundingClientRect().bottom));
      const caption=document.querySelector('.arena-caption').getBoundingClientRect().top;
      return {top:Math.round(top),bottom:Math.round(bottom),hud:Math.round(hud),caption:Math.round(caption),
        clear:top>hud&&bottom<caption&&bottom<=innerHeight};
    },results.limits);
    report.viewports.push({width,height,...box});
    assert.ok(box.clear,JSON.stringify({width,height,...box}));
  }
  assert.deepEqual(errors,[]);
  if(writing){
    await writeFile(resolve(import.meta.dirname,'showcase.jpg'),Buffer.from(proof,'base64'));
    await writeFile(resolve(import.meta.dirname,'report.json'),JSON.stringify(report,null,2)+'\n');
  }
  console.log(report);
}finally{await browser?.close();server.close()}
