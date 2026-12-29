// Inspect the real wardrobe, with its own sound graph and shot layer.
// Use a controlled game-frame clock for the archive only.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import assert from 'node:assert/strict';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
const errors=[];
const uids=['quiet','raiden_mgs2','venus','ocelot','eva_mgs3','raikov_mgs3'];
const stats={views:0,steps:0,cells:0,poses:0,rewinds:0,maxDrift:0};
const span=values=>Math.max(...values)-Math.min(...values);
try{
  const page=await browser.newPage({viewport:{width:1250,height:840},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(155000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.addInitScript(()=>{
    if(window===top){
      const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
      let cursor,serial=0,now=1000;
      const native=performance.now.bind(performance);
      Object.defineProperty(performance,'now',{value:()=>cursor?now:native(),configurable:true});
      window.requestAnimationFrame=fn=>{
        if(fn.name!=='advance')return raf(fn);
        if(!cursor)now=native();
        cursor=fn;return --serial;
      };
      window.cancelAnimationFrame=id=>{
        if(id===serial){cursor=null;return;}
        cancel(id);
      };
      window.stepCodex=(count,dt=1000/60+.001)=>{
        for(let i=0;i<count&&cursor;i++){
          const frame=cursor;
          frame(now+=dt);
        }
      };
    }else{
      const start=AudioBufferSourceNode.prototype.start;
      window.notes=[];
      AudioBufferSourceNode.prototype.start=function(...args){
        window.notes.push(+parent.document.getElementById('tenue-tick')?.value);
        return start.apply(this,args);
      };
    }
  });
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.bringToFront();
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const el=id=>page.locator('#tenue-'+id),tap=id=>el(id).tap();
  const ready=uid=>page.waitForFunction(uid=>{
    const a=document.getElementById('tenue-plan');
    return a.dataset.ready==='true'&&(!uid||a.dataset.uid===uid)
  },uid);
  await tap('open');await ready();
  await el('speed').selectOption('1');

  await page.evaluate(()=>{
    const view=document.getElementById('fightFrame').contentWindow;
    const native=view.CQC_TALON;
    view.CQC_TALON={...native,select(...args){
      const ret=native.select(...args);
      if(ret?.heel||ret?.heelStance){
        const {rect,sha256}=ret.frame;
        view.toe=[sha256,...rect];
      }
      return ret;
    }};
  });
  for(let i=0;i<2*uids.length;i++){
    const uid='core__'+uids[i>>1],look='original',slot='heavy';
    await el('fighter').selectOption(uid);
    await ready(uid);
    if(await el('look').inputValue()!==look)await el('look').selectOption(look);
    await page.waitForFunction(([u,l])=>{
      const a=document.getElementById('tenue-plan');
      return a.dataset.ready==='true'&&a.dataset.uid===u&&a.dataset.costume===l;
    },[uid,look]);
    await el('move').selectOption(slot);
    if(i>0)await tap('face');
    await page.evaluate(()=>{
      const track=document.getElementById('tenue-tick');track.value=0;track.dispatchEvent(new Event('input'));
    });
    if(await el('effects').getAttribute('aria-pressed')!=='true')await tap('effects');
    await page.waitForFunction(()=>!document.getElementById('tenue-effects').hasAttribute('aria-busy'));
    if(await el('ecoute').getAttribute('aria-pressed')!=='true')await tap('ecoute');
    const record=await page.evaluate(mirror=>{
      const el=id=>document.getElementById('tenue-'+id);
      // Read the body before the FX overlay, ignoring weapon trails.
      const canvas=document.createElement('canvas'),out=canvas.getContext('2d',{willReadFrequently:true});
      const main=el('plan'),tick=el('tick');
      canvas.width=840;canvas.height=780;
      tick.value=0;tick.dispatchEvent(new Event('input'));
      const actors=document.getElementById('fightFrame').contentWindow;
      actors.notes.length=0;
      window.readBody=(t,seek)=>{
        if(seek||t>0){
          actors.toe=null;
          if(seek){
            tick.value=t;tick.dispatchEvent(new Event('input'));
          }else window.stepCodex(1);
        }
        if(t!==+tick.value)throw Error('Timing '+t+' '+tick.value);
        out.clearRect(0,0,840,780);
        out.drawImage(main,0,0);
        const data=out.getImageData(0,0,840,780).data;
        let x1=840,y1=780,x2=-1,y2=-1;
        for(let j=3;j<data.length;j+=4){
          if(data[j]<64)continue;
          const n=j>>2,x=n%840,y=Math.floor(n/840);
          x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2);
        }
        // Find the rear shoe by column support in the last 54 px.
        // Holes of 9 px or less in the silhouette belong to the same shoe.
        function solid(x,y){
          return data[(y*840+(mirror?839-x:x))*4+3]>110;
        }
        let floor=y2;
        for(;floor>y1;floor--){
          let ok=false;
          for(let x=x1;x<=x2&&!ok;x++)ok=data[(floor*840+x)*4+3]>110;
          if(ok)break;
        }
        let start=-1,last=-1,parts=[];
        for(let x=0;x<840;x++){
          let n=0;
          for(let y=floor-54;y<floor;y++)if(solid(x,y))n++;
          if(n<=6)continue;
          if(x-last>9||start<0){
            if(last-start>=8)parts.push([start,last]);
            start=x;
          }
          last=x;
        }
        if(last-start>=8)parts.push([start,last]);
        const sole=parts.length?(parts[0][0]+parts[0][1])/2:null;
        const stop=parts.length>1?(parts[0][1]+parts[1][0])>>1:840;
        let boot=floor;
        for(;boot>y1;boot--){
          let ok=false;
          for(let x=0;x<stop&&!ok;x++)ok=solid(x,boot);
          if(ok)break;
        }
        let h=0x811c9dc5;
        const words=new Uint32Array(data.buffer);
        for(let i=0;i<words.length;i++)h=Math.imul(h^words[i],16777619)>>>0;
        return {body:h,cell:actors.toe,sole,boot,bounds:[x1,y1,x2,y2]};
      };
      return {duration:+tick.max+1,points:Array.from(el('cues').children,b=>+b.dataset.tick)};
    },i%2===1);
    assert.deepEqual(record,{duration:43,points:[0,14,19]},uid);
    await tap('play');
    const frames=await page.evaluate(n=>Array.from({length:n},(_,t)=>window.readBody(t)),record.duration);
    await tap('play');
    const notes=await page.evaluate(()=>document.getElementById('fightFrame').contentWindow.notes);
    assert.deepEqual(notes,[14],uid);
    for(const [t,f] of frames.entries()){
      const [x,y,r,b]=f.bounds;
      assert.ok(x>0&&y>0&&x<r&&y<b&&r<839&&b<779,uid+' '+t);
      assert.equal(f.cell?.length,5,uid+' '+t);
      assert.ok(Number.isFinite(f.sole),uid+' '+t);
    }
    const cells=new Set(frames.map(f=>JSON.stringify(f.cell))).size;
    const poses=new Set(frames.map(f=>f.body)).size;
    const support=frames.slice(4,33);
    const drift=span(support.map(f=>f.sole));
    assert.equal(span(support.map(f=>f.boot)),0,uid);
    assert.ok(drift<=1.5,uid);
    assert.ok(Math.abs(frames[41].sole-frames[39].sole)<32,uid);
    assert.ok(cells>=11&&poses>=19,uid);
    for(const t of [14,18,16,32,4,0,42,19]){
      const at=await page.evaluate(t=>window.readBody(t,true),t);
      assert.deepEqual(at,frames[t],uid+' '+t);
      stats.rewinds++;
    }
    stats.views++;stats.steps+=frames.length;
    stats.cells+=cells;stats.poses+=poses;
    stats.maxDrift=Math.max(stats.maxDrift,drift);
    console.log({uid,side:i%2?'left':'right',cells,poses,drift,notes});
  }
  assert.deepEqual(errors,[]);
  console.log(stats);
}finally{await browser.close();server.close()}
