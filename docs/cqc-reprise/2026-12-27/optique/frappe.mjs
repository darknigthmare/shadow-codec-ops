// Compare the active frames of short-range techniques, first with the effects
// hidden and then on a separate canvas. Seeks visit the last frame first.
// --selection=path.json accepts a subset of the fighter UIDs.
// --debut and --fin split the archive by registered fighter. --court keeps one side and every active cell.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
const dir=process.env.CQC_CAPTURE;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
const errors=[],rows=[];
try{
  const page=await browser.newPage({viewport:{width:1250,height:840},reducedMotion:'no-preference',hasTouch:true});
  page.setDefaultTimeout(155000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route(/^https:/,pinned);
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.click('#tenue-open');
  const actors=await page.evaluate(()=>{
    const el=id=>document.getElementById('tenue-'+id),runtime=document.getElementById('fightFrame').contentWindow;
    const refs=runtime.CQC_FRAPPE,cv=el('plan'),ink=el('overlay'),tick=el('tick');
    const copy=document.createElement('canvas'),sw=210,sh=195;
    copy.width=sw;copy.height=sh;
    const c=copy.getContext('2d',{willReadFrequently:true});
    function change(target,val){
      const o=el(target);
      o.value=val;o.dispatchEvent(new Event(target==='tick'?'input':'change'));
    }
    function hash(q){
      c.clearRect(0,0,sw,sh);
      c.drawImage(q,0,0,sw,sh);
      const data=new Uint32Array(c.getImageData(0,0,sw,sh).data.buffer);
      let h=0,n=0,margin=999,left=sw,right=0,top=sh,bottom=0;
      for(let j=0;j<data.length;j++)if(data[j]>>>24>12){
        n++;h=Math.imul(h^data[j]^j,16777619)>>>0;
        const x=j%sw,y=(j/sw)|0;
        margin=Math.min(margin,x,y,sw-1-x,sh-1-y);left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      }
      return {n,h,margin,bounds:[left,top,right,bottom]};
    }
    let count=0,method='',sampled='';
    runtime.CQC_FRAPPE={...refs,
     draw(...args){const result=refs.draw(...args);if(result)count++;return result;},
     reader(...args){
       const read=refs.reader(...args);
       if(read){
         sampled=args[0].sha256.slice(0,7);
         method='cell';
       }
       return read;
     }};
    const select=m=>m.kind==='melee'&&m.level!=='throw'&&!['blade','knife','machete','spear','zandatsu'].includes(m.tag);
    const later=()=>new Promise(resolve=>setTimeout(resolve,17));
    async function wait(fn){
      const end=performance.now()+145000;
      while(!fn()){if(performance.now()>end)throw Error('délai '+cv.dataset.uid+' '+el('move').value);await later();}
    }
    const fighters=runtime.__CQC055Versus.fighters;
    const active=fighters.filter(f=>Object.values(f.combat.moves).some(select));
    window.measure=async ([uid,short])=>{
      const actor=active.find(f=>f.uid===uid),refs=actor.combat.moves;
      if(el('effects').getAttribute('aria-pressed')==='true')el('effects').click();
      change('fighter',uid);
      const out=[];
      const choices=Array.from(el('look').options,x=>x.value).filter(costume=>Object.entries(refs).some(([s,m])=>select(m)&&runtime.CQC_FRAPPE.material({uid,costume},s,m.tag,1)));
      for(const costume of choices){
        if(el('look').value!==costume)change('look',costume);
        await wait(()=>cv.dataset.uid===uid&&cv.dataset.costume===costume&&cv.dataset.ready==='true');
        const frame=at=>{
          count=0;method='';sampled='';
          change('tick',at);
          return {count,method,sampled,image:hash(cv),effect:hash(ink)};
        };
        for(const [slot,m] of Object.entries(refs)){
          const model={uid,costume};
          if(!select(m)||!runtime.CQC_FRAPPE.material(model,slot,m.tag,1))continue;
          change('move',slot);
          const first=m.startup,last=first+m.active-1;
          const shots={};
          if(!short)
          for(const d of [1,-1]){
            shots[d]=Array.from({length:m.active},(_,i)=>frame(first+i).image.h);
            if(!short)el('face').click();
          }
          el('effects').click();
          await wait(()=>el('effects').getAttribute('aria-pressed')==='true'&&!el('effects').hasAttribute('aria-busy'));
          for(const face of short?[1]:[1,-1]){
            const row={uid,costume,slot,face,active:m.active,group:runtime.CQC_FRAPPE.material(model,slot,m.tag,face),edge:0,count:0,shift:0,blank:0,diff:0,stable:0,terminal:0,min:10000};
            const checks=[];
            for(let t=first;t<=last;t++){
              const item=frame(t),fx=item.effect;
              row.method=item.method;
              row.sheet=item.sampled;
              row.edge+=+(fx.margin<1);
              row.count+=item.count;
              row.blank+=+(fx.n===0);
              if(fx.margin<row.min)row.bounds=fx.bounds;row.min=Math.min(fx.margin,row.min);
              if(!short)row.shift+=+(item.image.h!==shots[face][t-first]);
              checks.push(fx.h);
            }
            row.diff=new Set(checks).size;
            for(const t of short?[first]:[last,first,Math.floor((last+first)/2)])row.stable+=+(frame(t).effect.h===checks[t-first]);
            if(first>0)row.terminal+=frame(first-1).count;
            if(m.recovery)row.terminal+=frame(last+1).count;
            out.push(row);
            el('face').click();
          }
          el('effects').click();
        }
      }
      return out;
    };
    return active.map(e=>e.uid);
  });
  const file=process.argv.find(a=>a.startsWith('--selection='))?.slice(12);
  const start=Number(process.argv.find(a=>a.startsWith('--debut='))?.slice(8)||0);
  const end=Number(process.argv.find(a=>a.startsWith('--fin='))?.slice(6)||actors.length);
  const selected=file?JSON.parse(await readFile(file,'utf8')):actors.slice(start,end);
  assert.ok(selected.length>0&&selected.every(id=>actors.includes(id)));
  const short=process.argv.includes('--court');
  for(const uid of selected){
    const records=await page.evaluate(item=>window.measure(item),[uid,short]);
    rows.push(...records);
    const fail=records.filter(r=>r.count!==r.active||r.terminal||r.blank||r.shift||r.edge||r.stable!==(short?1:3));
    if(dir)await writeFile(dir+'/'+uid+'.json',JSON.stringify(records));
    console.log(uid,records.length,fail.length,fail.slice(0,1));
  }
  assert.deepEqual(errors,[]);
  const sum=f=>rows.reduce((n,r)=>n+r[f],0);
  assert.equal(new Set(rows.map(r=>r.uid)).size,selected.length);
  assert.equal(rows.length,(short?1:2)*new Set(rows.map(r=>r.uid+'/'+r.costume+'/'+r.slot)).size);
  assert.equal(sum('active'),sum('count'));
  assert.equal(sum('shift')+sum('edge')+sum('blank')+sum('terminal'),0);
  assert.equal(sum('stable'),(short?1:3)*rows.length);
  assert.ok(rows.every(r=>r.method&&r.active===r.count&&(r.active===1||r.diff>1)));
  if(!file&&!start&&end===actors.length){
    assert.equal(selected.length,381);
    assert.equal(rows.length,short?13239:26478);
    assert.equal(sum('active'),short?61370:122740);
    assert.equal(new Set(rows.map(r=>r.uid+':'+r.costume)).size,3404);
  }
  console.log({actors:selected.length,views:rows.length,ticks:sum('active'),
    attached:sum('count'),seeks:sum('stable'),margin:Math.min(...rows.map(r=>r.min))});
}finally{await browser.close();server.close()}
