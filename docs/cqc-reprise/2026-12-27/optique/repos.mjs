// Replay standing poses at ground level through the actual archive selector.
// [start stop] can split a full pass. --selection=path.json accepts uid:costume keys.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {appendFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';

const [start=0,stop=382]=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
assert(start>=0&&stop<=382&&start<stop&&Number.isInteger(start)&&Number.isInteger(stop));
const file=process.argv.find(a=>a.startsWith('--selection='))?.slice(12);
const selection=file?JSON.parse(await readFile(file,'utf8')):null;
const output=process.env.CQC_CAPTURE&&join(process.env.CQC_CAPTURE,'repos-'+start+'-'+stop+'.jsonl');
if(output)await writeFile(output,'');
const issues=[],errors=[],still=[];
let total=0,animated=0,photos=0;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
try{
  const chunk=selection?.length<=60?382:8;
  for(let base=start;base<stop;base+=chunk){
    const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'});
    page.setDefaultTimeout(125000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https:/,pinned);
    await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    await page.click('#tenue-open');
    const count=await page.evaluate(keys=>{
      const wanted=keys&&new Set(keys),profiles=keys&&new Set(keys.map(k=>k.split(':')[0]));
      const el=id=>document.getElementById('tenue-'+id);
      const list=el('fighter'),look=el('look'),canvas=el('plan');
      const runtime=document.getElementById('fightFrame').contentWindow;
      const sprites=runtime.CQC_COMBAT_SPRITES,parts=runtime.CQC_PASS18_MACHINES;
      const native=runtime.CQC_NATIVE_WARDROBE;
      if(!runtime.CQC_CADENCE||!sprites.strideEnabled())throw Error('Missing motion');
      let currentFace=1;
      const full=document.createElement('canvas'),probe=document.createElement('canvas');
      const box={x:0,y:0,width:840,height:780,padding:95};
      full.width=840;full.height=780;probe.width=210;probe.height=195;
      const c=full.getContext('2d',{willReadFrequently:true}),scan=probe.getContext('2d',{willReadFrequently:true});
      const draw=c.drawImage;
      let layers=0;
      c.drawImage=function(...args){layers++;return draw.apply(this,args)};
      function change(input,key){input.value=key;input.dispatchEvent(new Event('change'))}
      function test(fighter,row,face){
        const {uid,costume}=fighter,key=uid+':'+costume;
        const composite=costume==='original'&&parts.hasComposite(uid),library=native.known(uid,costume);
        const camera=window.CQC_CODEX_CADRAGES?.[key];
        const ticks=[0,4,8,12,16,24,32,40,52,68,80,96,112,140,164,188,216,248,288,316,348];
        const hash=new Map(),sole=[],calls=[],reduced=new Set(),control=new Set();
        let edge=0,blank=0,n=0;
        // Seek the real viewer too. Count what the player can see, and
        // reject transient loads (an old texture must never pass as a pose).
        const steps=Number(el('tick').max)+1,grid=new Set();
        const pursuit=composite&&uid===runtime.CQC_PASS40_FENRIR_CANDIDATE?.uid;
        if(currentFace!==face){el('face').click();currentFace=face;}
        function inspect(input,painted){
          scan.clearRect(0,0,210,195);scan.drawImage(input,0,0,210,195);
          const data=new Uint32Array(scan.getImageData(0,0,210,195).data.buffer);
          let h=2166136261,pixels=0,bottom=-1;
          for(let j=0;j<data.length;j++){
            const rgba=data[j];
            if(!(rgba>>>24))continue;
            h=Math.imul((h^j)^rgba,16777619)>>>0;
            if((rgba>>>24)<64)continue;
            if(j<210||j>=40740||j%210===0||j%210===209)edge++;
            bottom=Math.floor(j/210);pixels++;
          }
          if(!painted||pixels<40)blank++;
          return {h,bottom,called:layers};
        }
        let first;
        for(const t of [0,4,.13*steps,.24*steps,.37*steps,.56*steps,.72*steps,.82*steps,steps-1,0]){
          const tick=el('tick');
          tick.value=Math.floor(t);tick.dispatchEvent(new Event('input'));
          const sample=inspect(canvas,canvas.dataset.ready==='true'&&canvas.dataset.uid===uid&&
            canvas.dataset.costume===costume&&canvas.dataset.pose==='idle'&&+tick.value===Math.floor(t));
          n++;
          if(first===undefined)first=sample.h;
          else if(!t&&sample.h!==first)row.issues.push({face,loop:false});
          grid.add(sample.h);
        }
        function render(t,mode=0){
          layers=0;n++;
          // The dual Fenrir controller owns the three decoded plates in a
          // private registry. Seek its real dossier instead of an empty rig.
          if(pursuit){
            const tick=el('tick');
            tick.value=t%steps;tick.dispatchEvent(new Event('input'));
            return inspect(canvas,canvas.dataset.ready==='true'&&canvas.dataset.uid===uid&&
              canvas.dataset.costume===costume&&canvas.dataset.pose==='idle'&&+tick.value===t%steps);
          }
          const p={action:'idle',time:t/60,actionTime:t/60,frame:t,face,entityKey:'checking-'+face+'-'+key,
            nativeSpriteMotion:{worldX:420,velocityX:0,nativeWorldScale:1.12,source:'engine-versus-owner'}};
          if(mode!==1)p.restFrame=t;
          if(mode===2)p.reducedMotion=true;
          c.clearRect(0,0,840,780);
          c.save();
          if(camera){
            const [k,x,y]=camera;
            c.setTransform(k,0,0,k,420*(1-k)+face*x,390*(1-k)+y);
          }
          const painted=composite?parts.drawFitted(c,uid,{...box,padding:64},face,p):
            library?native.drawPreview(c,fighter,box,face,p):sprites.drawFitted(c,fighter,box,face,p);
          c.restore();
          return inspect(full,painted);
        }
        let same=0,different=0,shift=0,changes=0;
        for(const t of ticks){
          const sample=render(t),reference=render(t,1);
          control.add(reference.h);
          if(reference.h!==sample.h)changes++;
          shift=Math.max(shift,Math.abs(sample.bottom-reference.bottom));
          hash.set(t,sample.h);sole.push(sample.bottom);calls.push(sample.called);
        }
        for(const t of [164,40,0]){
          if(render(t).h===hash.get(t))same++;
          const r=render(t,2),prior=render(t,1);
          if(r.h!==prior.h)different++;
          reduced.add(r.h);
        }
        const unique=new Set(hash.values()).size;
        if(blank||edge||same!==3)row.issues.push({face,blank,edge,same});
        return {face,unique,steps,codex:grid.size,lowest:Math.max(...sole),delta:Math.max(...sole)-Math.min(...sole),
          layers:Math.max(...calls),same,shift,changes,control:control.size,reduced:reduced.size,different,n,library,composite,pursuit};
      }
      window.repos=async index=>{
        const uid=list.options[index].value;
        if(profiles&&!profiles.has(uid))return [];
        change(list,uid);
        const rows=[];
        for(const opt of Array.from(look.options)){
          const id=opt.value;
          if(wanted&&!wanted.has(uid+':'+id))continue;
          el('move').value='idle';change(look,id);
          const row={uid,id,sides:[],issues:[]};
          rows.push(row);
          const deadline=performance.now()+105000;
          while(canvas.dataset.ready!=='true'&&el('retry').hidden&&performance.now()<deadline)
            await new Promise(resolve=>setTimeout(resolve,12));
          if(canvas.dataset.ready!=='true'||canvas.dataset.uid!==uid||canvas.dataset.costume!==id){
            row.issues.push('missing');continue;
          }
          const fighter={...runtime.__CQC055Versus.fighters.find(f=>f.uid===uid),costume:id};
          for(const d of [1,-1])row.sides.push(test(fighter,row,d));
        }
        return rows;
      };
      return list.length;
    },selection);
    assert.equal(count,382);
    for(let i=base;i<Math.min(stop,base+chunk);i++){
      const rows=await page.evaluate(index=>window.repos(index),i);
      for(const row of rows){
        total++;
        if(row.issues.length)issues.push([row.uid,row.id,row.issues]);
        if(row.sides.length===2&&row.sides.every(s=>s.unique>1))animated++;
        else still.push([row.uid,row.id]);
        for(const s of row.sides)photos+=s.n;
      }
      if(rows.length){
        if(output)await appendFile(output,rows.map(r=>JSON.stringify(r)+'\n').join(''));
        console.log(i,total,animated,photos,issues.length);
      }
    }
    await page.close();
  }
}finally{await browser.close();server.close()}
console.log({total,animated,photos,issues:issues.length,errors:errors.length,still:still.slice(0,8)});
assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
if(selection)assert.equal(total,selection.length);
else if(start===0&&stop===382)assert.equal(total,3441);
