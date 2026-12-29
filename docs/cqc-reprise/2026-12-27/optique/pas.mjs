// Exercise the player-facing walk control, both directions, including
// the exact tick to which a suspended technique must return.
// Refresh the browser context after 96 local looks or 20 lazy imports.
// A .partial.json file records completed batches for a long local run.
// --selection=file.json accepts an array of uid:costume keys.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {pinned} from './sources.mjs';
import {writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',args:['--disable-gpu']});
const errors=[],dir=process.env.CQC_CAPTURE,measure=process.argv.includes('--cadres');
const native=process.argv.includes('--natifs');
const selection=process.argv.find(v=>v.startsWith('--selection='))?.slice(12);
const subset=selection&&new Set(JSON.parse(await readFile(selection,'utf8')));
if(native&&process.argv.includes('--ecran'))throw Error('Use --natifs separately from --ecran');
if(subset)assert(subset.size>0);
const results=[],batchSize=native?20:96;
const stem=(measure?'cadrages-pas':'cycles')+(native?'-natifs':'');
try{
 for(let start=0;;start+=batchSize){
  const p=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(95000);
  await p.route(/^https:/,native?pinned:r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  await p.click('#tenue-open');
  const {keys,missing,additional}=await p.evaluate(native=>{
    const r=document.querySelector('#fightFrame').contentWindow;
    const keys=[];
    if(native){
      for(const {uid,id} of r.CQC_NATIVE_WARDROBE_INDEX.entries)keys.push({uid,costume:id,native:true});
    }else for(const f of r.__CQC055Versus.fighters){
      for(const costume of new Set(['original',...r.CQC_COSTUMES_PASS17.optionsFor(f.uid).map(o=>o.id)])){
        const assembly=costume==='original'?r.CQC_PASS18_MACHINES.hasComposite(f.uid):
          r.CQC_PASS21_MACHINE_COSTUME_RUNTIME?.has({uid:f.uid,costume});
        if(assembly){keys.push({uid:f.uid,costume,machine:true});continue;}
        if(r.CQC_NATIVE_WARDROBE.known(f.uid,costume))continue;
        const actor={...f,costume},s=r.CQC_COMBAT_SPRITES;
        const clip=s.getPlayableEntry(f.uid,actor)?.actions?.walk;
        if(!clip?.frames.length)continue;
        const rig=s.hasStride(actor,clip.frames[0]);
        if(rig||clip.loop&&clip.fps>0&&clip.frames.length>1)keys.push({uid:f.uid,costume,rig,frames:clip.frames.length});
      }
    }
    const names=new Set(keys.map(k=>k.uid+':'+k.costume));
    const missing=native?[]:r.CQC_OPTIQUE_ACCESSOIRES.catalogue.filter(v=>!v.key.startsWith('oc__vb_')&&!names.has(v.key)).map(v=>v.key);
    const el=s=>document.getElementById('tenue-'+s),plan=el('plan'),t=el('tick');
    const pick=(select,key)=>{select.value=key;select.dispatchEvent(new Event('change'));};
    const c=document.createElement('canvas');c.width=168;c.height=156;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    function read(){
      ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(plan,0,0,c.width,c.height);
      const d=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer);
      let h=0,mass=0,border=false;
      for(let i=0;i<d.length;i++){
        if(!(d[i]>>>29))continue;
        h=Math.imul(h^d[i]^i,16777619);mass++;
        if(i<168||i>=168*155||i%168===0||i%168===167)border=true;
      }
      return {h,border,mass};
    }
    window.examine=async({uid,costume,machine},measure)=>{
      const a=el('fighter'),b=el('look'),m=el('move'),button=el('walk');
      // Some shipped outfits already have a catalogue entry when their
      // decoded library record is still dormant. Loading it discovers that
      // entry. It must neither add a choice nor replace an existing one.
      const option=()=>r.CQC_PASS19_COSTUMES.optionFor(uid,costume);
      const previous=native&&option();
      if(a.value!==uid)pick(a,uid);
      if(b.value!==costume)pick(b,costume);
      const until=performance.now()+(native?90000:24000);
      while(plan.dataset.ready!=='true'){
        if(!el('retry').hidden||performance.now()>until)return {error:'load'};
        await new Promise(resolve=>setTimeout(resolve,16));
      }
      if(button.hidden||plan.dataset.uid!==uid||plan.dataset.costume!==costume)return {error:'control'};
      const state=()=>r.CQC_NATIVE_WARDROBE.state(uid,costume);
      const info={label:button.textContent};
      if(native){
        const clip=r.CQC_COMBAT_SPRITES.getPlayableEntry(uid,{uid,costume})?.actions?.walk;
        if(!clip?.loop||clip.fps<=0||clip.frames.length<2)return {error:'cycle'};
        info.frames=clip.frames.length;
        info.fps=clip.fps;
        info.published=state().published;
        if(option()!==previous||info.published!==!!previous)return {error:'publish'};
      }
      const step=n=>{t.value=n;t.dispatchEvent(new Event('input'));};
      pick(m,'special');step(4);
      const at=t.value,last=t.max,hash=read().h;
      button.click();
      if(button.textContent!=='Retour au geste'||!button.hasAttribute('data-active')||
        !el('phase').textContent.startsWith(info.label+' '))return {error:'movement label'};
      const ticks=+t.max+1,unique=[];
      // Reconstruct the union on the right, independently of any
      // already-installed camera. Keep both far ends of the step.
      if(measure){
        const c=plan.getContext('2d');
        c.clearRect(0,0,840,780);
        c.save();
        try{
          c.clearRect=()=>{};
          for(let side=0;side<2;side++){
            c.setTransform(side?-.25:.25,0,0,.25,side?525:315,292.5);
            for(let i=0;i<ticks;i++)step(i);
            el('face').click();
          }
          const pixels=c.getImageData(0,0,840,780).data;
          let l=840,t=780,r=0,b=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>25){
            const x=(i>>2)%840,y=Math.floor(i/3360);
            l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
          }
          if(l>=r||t>=b||!l||!t||r===839||b===779)throw Error('Walk outside measurement area');
          return {ticks,extent:[(l-420)*4,(t-390)*4,(r-419)*4,(b-389)*4]};
        }finally{
          delete c.clearRect;
          c.restore();
          button.click();
        }
      }
      let blank=0,edges=0;
      for(let side=0;side<2;side++){
        const views=new Set();
        for(let i=0;i<ticks;i++){
          step(i);
          const {h,border,mass}=read();
          if(mass<40||plan.dataset.pose!=='walk'||t.value!==String(i))blank++;
          if(border)edges++;
          views.add(h);
        }
        unique.push(views.size);el('face').click();
      }
      button.click();
      if(t.value!==at||t.max!==last||hash!==read().h||plan.dataset.pose==='walk'||m.value!=='special'||
        button.textContent!==info.label||button.hasAttribute('data-active'))
        return {error:'restore'};
      if(native&&(option()!==previous||state().published!==info.published||ticks!==Math.ceil(60*info.frames/info.fps)))return {error:'native'};
      if(machine&&unique.some(count=>count!==ticks))return {error:'duplicate',ticks,unique};
      return {ticks,unique,blank,edges,...info};
    };
    return {keys,missing,additional:r.CQC_APPUIS?.size||0};
  },native);
  if(!start)console.log('Cycles',keys.length,'articulated',keys.filter(k=>k.rig).length,'missing',missing.length,missing.slice(0,12));
  const ready='#tenue-plan[data-ready=true]';
  const picks=await p.evaluate(()=>__CQC053Roster.getPicks());
  if(!native&&!start){
    await p.selectOption('#tenue-fighter','oc__parallaxe');
    await p.selectOption('#tenue-look','survive');
    await p.waitForSelector(ready+'[data-costume=survive]');
    await p.selectOption('#tenue-move','special');
    await p.evaluate(()=>{
      const tick=document.getElementById('tenue-tick');tick.value=5;tick.dispatchEvent(new Event('input'));
    });
    const button=p.locator('#tenue-walk');
    await button.focus();await p.keyboard.press('Enter');
    await p.waitForSelector(ready+'[data-pose=walk]');
    assert.equal(await p.locator('#tenue-tick').getAttribute('max'),'29');
    await p.waitForFunction(()=>Number(document.getElementById('tenue-tick').value)>2);
    await p.click('#tenue-play');
    await p.click('#tenue-prev');
    await p.click('#tenue-face');
    for(const [width,height]of [[1366,800],[390,844],[320,640],[844,390]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>document.getElementById('tenues').scrollTop=0);
      const ok=await p.evaluate(()=>{
        const d=document.getElementById('tenues'),box=k=>document.getElementById('tenue-'+k).getBoundingClientRect();
        const left=box('walk'),right=box('face'),view=box('plan');
        return d.scrollWidth<=d.clientWidth+1&&left.x>0&&left.right<right.x&&right.right<=innerWidth&&
          left.bottom<view.bottom&&right.bottom<view.bottom&&left.y>=0&&left.bottom<=innerHeight;
      });
      if(dir)await p.screenshot({path:join(dir,'profil-'+width+'.jpg'),quality:83});
      assert.ok(ok,'Wide controls at '+width);
    }
    await button.click();
    assert.equal(await p.locator('#tenue-tick').inputValue(),'5');
    assert.equal(await p.locator('#tenue-move').inputValue(),'special');
    // The layout check above turned the player to the left. Restore the
    // right-facing reference used by the command envelopes and the workbook.
    await p.click('#tenue-face');
    await p.setViewportSize({width:1280,height:800});
    const first=keys.find(k=>k.rig);
    await p.selectOption('#tenue-fighter',first.uid);
    await p.selectOption('#tenue-look',first.costume);
    await p.waitForSelector(ready+'[data-costume="'+first.costume+'"]');
    await button.click();
    await p.emulateMedia({reducedMotion:'reduce'});
    await button.waitFor({state:'hidden'});
    assert.equal(await p.textContent('#tenue-play'),'Lire');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await button.waitFor({state:'visible'});
    await button.click();
    await p.selectOption('#tenue-move','light');
    assert.notEqual(await p.locator('#tenue-plan').getAttribute('data-pose'),'walk');
    await p.selectOption('#tenue-fighter','pass19__hammerhead_mgr');
    await p.waitForSelector(ready+'[data-uid="pass19__hammerhead_mgr"]');
    assert.ok(await button.isVisible());
    assert.equal(await button.textContent(),'Survol');
    await button.click();
    await p.waitForSelector(ready+'[data-pose="walk"]');
    await p.emulateMedia({reducedMotion:'reduce'});
    await button.waitFor({state:'hidden'});
    assert.equal(await p.textContent('#tenue-play'),'Lire');
    assert.notEqual(await p.locator('#tenue-plan').getAttribute('data-pose'),'walk');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await button.waitFor({state:'visible'});
  }else if(native)assert.equal(keys.length,320);
  assert.deepEqual(errors,[]);
  if(process.argv.includes('--ecran'))break;
  if(measure)await p.evaluate(()=>{window.CQC_CODEX_CADRAGES={};});
  const chosen=subset?keys.filter(row=>subset.has(row.uid+':'+row.costume)):keys;
  const batch=chosen.slice(start,start+batchSize);
  for(const key of batch){
    const row={...key,...await p.evaluate(([key,mode])=>examine(key,mode),[key,measure])};
    results.push(row);
    if(row.error||row.blank||row.edges||(!measure&&Math.min(...row.unique)<2))console.log('Écart',JSON.stringify(row));
    if(results.length%50===0)console.log(results.length);
  }
  assert.deepEqual(await p.evaluate(()=>__CQC053Roster.getPicks()),picks);
  assert.deepEqual(errors,[]);
  await p.close();
  if(start+batchSize<chosen.length){
    if(dir)await writeFile(join(dir,stem+'.partial.json'),JSON.stringify(results));
    continue;
  }
  if(dir)await writeFile(join(dir,stem+'.json'),JSON.stringify(results));
  if(!native){
    assert.deepEqual(missing,[]);
    assert.equal(keys.filter(k=>!k.machine).length,640+additional);
    assert.equal(keys.filter(k=>k.machine&&k.costume==='original').length,25);
    assert.equal(keys.filter(k=>k.machine&&k.costume==='retro-msx').length,2);
    assert.equal(keys.length,667+additional);
    assert.equal(keys.filter(k=>k.rig).length,250+additional);
  }
  assert.equal(new Set(results.map(k=>k.uid+':'+k.costume)).size,subset?subset.size:keys.length);
  const bad=results.filter(row=>row.error||row.blank||row.edges||(!measure&&Math.min(...row.unique)<2));
  assert.deepEqual(bad,[]);
  console.log('Walk cycles',results.length,'ticks',results.reduce((a,b)=>a+2*b.ticks,0));
  break;
 }
}finally{await browser.close();server.close()}
