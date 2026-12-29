// Test the real Codex selection and the first active frame, one outfit at a time.
// --complet scrubs every tick of both directions at full size and samples visibility.
// Add --strict to require three visible states per facing with no edge contact.
// --cadence enables normal motion, measures exposures and revisits each phase in reverse.
// --base includes the fighters’ starting outfits. The optional interval allows the full sweep to run in several browser processes.
// --selection=file.json accepts a list of uid:costume keys to retest after a calibration.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {appendFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';
const [start=0,stop=382]=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
const mode=process.argv.includes('--native')?'native':process.argv.includes('--local')?'local':'all';
assert(start>=0&&stop<=382&&start<stop&&Number.isInteger(start)&&Number.isInteger(stop));
const complete=process.argv.includes('--complet'),baseLooks=process.argv.includes('--base');
const target=process.argv.find(a=>a.startsWith('--tenue='))?.slice(8);
const measure=process.argv.includes('--cadres');
const baseline=process.argv.includes('--brut');
const strict=process.argv.includes('--strict');
const cadence=process.argv.includes('--cadence');
const file=process.argv.find(a=>a.startsWith('--selection='))?.slice(12);
const selection=file?JSON.parse(await readFile(file,'utf8')):null;
if(file){
  assert(Array.isArray(selection)&&selection.length>0);
  assert.equal(new Set(selection).size,selection.length);
}
assert(!strict||complete&&!measure,'--strict requires --complet, without --cadres');
assert(!cadence||complete&&!measure,'--cadence requires --complet, without --cadres');
const output=process.env.CQC_CAPTURE&&join(process.env.CQC_CAPTURE,(cadence?'cadence-':measure?'cadrages-':complete?'integrales-':'variantes-')+mode+'-'+start+'-'+stop+'.jsonl');
if(output)await writeFile(output,'');
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[],issues=[];
const chunk=selection?.length<=60?382:cadence?8:16;
let outfits=0,actions=0,roster=0;
try{
 for(let base=start;base<stop;base+=chunk){
  const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:cadence?'no-preference':'reduce'});
  page.setDefaultTimeout(95000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,185));});
  await page.route(/^https:/,mode==='local'?r=>r.abort():pinned);
  if(measure||baseline)await page.route('**/src/cqc-codex-cadrages.js',r=>r.fulfill({body:'',contentType:'text/javascript'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await page.click('#tenue-open');
  const total=await page.evaluate(({mode,complete,baseLooks,target,measure,selection,cadence})=>{
    const wanted=selection&&new Set(selection),profiles=selection&&new Set(selection.map(v=>v.split(':')[0]));
    const el=id=>document.getElementById('tenue-'+id);
    const list=el('fighter'),look=el('look'),move=el('move'),canvas=el('plan');
    const capture=document.createElement('canvas');capture.width=105;capture.height=98;
    const c=capture.getContext('2d',{willReadFrequently:true});
    function change(input,key){input.value=key;input.dispatchEvent(new Event('change'));}
    function visible(){
      c.clearRect(0,0,105,98);c.drawImage(canvas,0,0,105,98);
      const data=c.getImageData(0,0,105,98).data;
      let count=0;
      for(let j=3;j<data.length;j+=4)if(data[j]>35)count++;
      return count>12;
    }
    const tick=el('tick');
    // Keep the 840 × 780 source intact. A small independent buffer is enough
    // to detect blanks, static moves and silhouettes reaching the frame edge.
    const scan=document.createElement('canvas');scan.width=84;scan.height=78;
    const probe=scan.getContext('2d',{willReadFrequently:true});
    const runtime=document.getElementById('fightFrame').contentWindow;
    if(cadence&&(!runtime.CQC_CADENCE||!runtime.CQC_COMBAT_SPRITES.strideEnabled()))throw Error('Cadence indisponible');
    function inspect(row,m){
      const def=runtime.__CQC055Versus.fighters.find(f=>f.uid===row.uid).combat.moves[m];
      const length=def.startup+def.active+def.recovery;
      if(+tick.max+1!==length||length<1){row.issues.push(m+' durée');return;}
      const sides=[];
      for(let side=0;side<2;side++){
        const distinct=new Set();
        let hits=0,edge=0,smallest=Infinity,largest=0;
        const checks=new Map(),layers=[new Set(),new Set(),new Set()];
        let last=null,held=0,longest=0,exposures=0;
        const times=Array.from({length},(_,i)=>i);
        const seek=[0,def.startup-1,def.startup,def.startup+def.active-1,def.startup+def.active];
        if(cadence){
          if(def.count>1&&def.interval)for(let n=1;n<def.count;n++){
            const at=def.startup+def.interval*n;
            if(at<length)seek.push(at);
          }
          times.push(...Array.from(new Set(seek)).sort((a,b)=>b-a));
        }
        for(const [index,t] of times.entries()){
          tick.value=t;tick.dispatchEvent(new Event('input'));
          const phase=t<def.startup?'startup':t<def.startup+def.active?'active':'recovery';
          probe.clearRect(0,0,84,78);probe.drawImage(canvas,0,0,84,78);
          const pixels=new Uint32Array(probe.getImageData(0,0,84,78).data.buffer);
          let mass=0,border=false,hash=0;
          for(let k=0;k<pixels.length;k++){
            const rgba=pixels[k];
            if(!(rgba>>>29))continue;
            mass++;hash=Math.imul(hash^rgba^k,16777619);
            if(k<84||k>=84*77||k%84===0||k%84===83)border=true;
          }
          if(mass<=10||canvas.dataset.ready!=='true'||+tick.value!==t||canvas.dataset.pose!==phase||
            canvas.dataset.uid!==row.uid||canvas.dataset.costume!==row.id){
            row.issues.push([m,side,t,phase,mass]);break;
          }
          if(cadence){
            if(index>=length){
              if(checks.get(t)!==hash)row.issues.push([m,side,t,'relecture']);
              continue;
            }
            if(seek.includes(t))checks.set(t,hash);
            layers[phase==='startup'?0:phase==='active'?1:2].add(hash);
            if(last===hash)held++;
            else{exposures++;held=1;last=hash;}
            longest=Math.max(longest,held);
          }
          if(border)edge++;
          smallest=Math.min(mass,smallest);largest=Math.max(mass,largest);
          distinct.add(hash);hits++;
        }
        sides.push({ticks:hits,views:distinct.size,edge,min:smallest,max:largest});
        if(cadence)Object.assign(sides.at(-1),{exposures,longest,phases:layers.map(l=>l.size),repeated:checks.size});
        el('face').click();
      }
      row.sweep[m]=sides;
    }
    // Union the alpha of the actual camera, including blades and articulated
    // parts, in a larger field of view. Leave the live game uninstrumented.
    function envelope(row){
      const ctx=canvas.getContext('2d'),clear=ctx.clearRect.bind(ctx);
      const actor=runtime.__CQC055Versus.fighters.find(f=>f.uid===row.uid);
      clear(0,0,840,780);
      ctx.save();
      try{
        ctx.clearRect=()=>{};
        for(let side=0;side<2;side++){
          ctx.setTransform(side?-.25:.25,0,0,.25,side?525:315,292.5);
          change(move,'idle');
          if(side)el('face').click();
          for(const node of Array.from(move.options).slice(1)){
            const key=node.value,m=actor.combat.moves[key];
            change(move,key);
            let start=0;
            for(const duration of [m.startup,m.active,m.recovery]){
              const n=Math.min(5,duration);
              for(let i=0;i<n;i++){
                tick.value=start+Math.round(i*(duration-1)/Math.max(1,n-1));
                tick.dispatchEvent(new Event('input'));
              }
              start+=duration;
            }
            if(!side)row.commands.push(key);
          }
        }
        const data=ctx.getImageData(0,0,840,780).data;
        let l=840,t=780,r=0,b=0;
        for(let i=3;i<data.length;i+=4)if(data[i]>25){
          const x=(i>>2)%840,y=Math.floor(i/3360);
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
        }
        if(l>=r||t>=b||!l||!t||r===839||b===779)row.issues.push('hors mire');
        row.extent=[(l-420)*4,(t-390)*4,(r-419)*4,(b-389)*4];
      }finally{
        delete ctx.clearRect;
        ctx.restore();
        el('face').click();
      }
    }
    window.checkVariants=async index=>{
      const uid=list.options[index].value;
      if(profiles&&!profiles.has(uid))return [];
      if(mode==='native'&&!document.getElementById('fightFrame').contentWindow.CQC_NATIVE_WARDROBE.availableFor(uid).length)return [];
      change(list,uid);
      const rows=[];
      for(const opt of Array.from(look.options)){
        if(wanted&&!wanted.has(uid+':'+opt.value))continue;
        if(!baseLooks&&opt.value==='original'||target&&opt.value!==target)continue;
        const known=document.getElementById('fightFrame').contentWindow.CQC_NATIVE_WARDROBE.known(uid,opt.value);
        if(mode==='native'&&!known||mode==='local'&&known)continue;
        move.value='idle';
        change(look,opt.value);
        const row={uid,id:opt.value,commands:[],issues:[]};
        if(complete)row.sweep={};
        rows.push(row);
        const deadline=performance.now()+95000;
        while(canvas.dataset.ready!=='true'&&el('retry').hidden&&performance.now()<deadline)
          await new Promise(resolve=>setTimeout(resolve,12));
        if(canvas.dataset.ready!=='true'||canvas.dataset.uid!==uid||canvas.dataset.costume!==row.id||!visible()){
          row.issues.push('repos');continue;
        }
        if(measure){envelope(row);continue;}
        for(const m of Array.from(move.options).slice(1)){
          change(move,m.value);
          if(cadence){
            // Normal playback opens on the wind-up. Stop it through the
            // scrubber and require the same first contact as reduced mode.
            if(canvas.dataset.pose!=='startup'||+tick.value!==0||!visible())row.issues.push([m.value,'préparation']);
            tick.value=runtime.__CQC055Versus.fighters.find(f=>f.uid===uid).combat.moves[m.value].startup;
            tick.dispatchEvent(new Event('input'));
          }
          if(canvas.dataset.ready!=='true'||canvas.dataset.pose!=='active'||!visible())row.issues.push(m.value);
          else{
            row.commands.push(m.value);
            if(complete)inspect(row,m.value);
          }
        }
        if(row.commands.length!==10&&!row.issues.length)row.issues.push('commandes');
      }
      return rows;
    };
    return list.length;
  },{mode,complete,baseLooks,target,measure,selection,cadence});
  assert.equal(total,382);
  for(let i=base;i<Math.min(stop,base+chunk);i++){
    const rows=await page.evaluate(i=>window.checkVariants(i),i);
    for(const row of rows){
      if(strict)for(const [slot,sides] of Object.entries(row.sweep)){
        for(const [side,data] of sides.entries()){
          if(data.views<3||data.edge)row.issues.push([slot,side,data.views,data.edge]);
        }
      }
      if(row.issues.length){console.log('Écart',row.uid,row.id,row.issues);issues.push([row.uid,row.id,row.issues]);}
      actions+=row.commands.length;
    }
    if(output)await appendFile(output,rows.map(row=>JSON.stringify(row)+'\n').join(''));
    outfits+=rows.length;roster++;
    if(complete||measure||roster%10===0)console.log({index:i,roster,outfits,actions,issues:issues.length});
  }
  await page.close();
 }
 console.log({roster,outfits,actions,issues:issues.length,errors:errors.length});
 assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
 assert.equal(roster,stop-start);
 assert.equal(actions,outfits*10);
 if(selection)assert.equal(outfits,selection.length);
 else if(!target&&roster===382&&mode==='all')assert.equal(outfits,baseLooks?3441:3059);
}finally{await browser.close();server.close()}
