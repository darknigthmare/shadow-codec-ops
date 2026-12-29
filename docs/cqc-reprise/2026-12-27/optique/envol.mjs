// Replay free jumps in three directions through the actual archive selector.
// [start stop] can split a full pass. --selection=path.json accepts uid:costume keys.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {appendFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';

const inspect=process.argv.includes('--cadres');
const [start=0,stop=382]=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
assert(start>=0&&stop<=382&&start<stop&&Number.isInteger(start)&&Number.isInteger(stop));
const file=process.argv.find(a=>a.startsWith('--selection='))?.slice(12);
const selection=file?JSON.parse(await readFile(file,'utf8')):null;
const output=process.env.CQC_CAPTURE&&join(process.env.CQC_CAPTURE,(inspect?'fenetres-':'envol-')+start+'-'+stop+'.jsonl');
if(output)await writeFile(output,'');
const issues=[],errors=[],still=[];
let total=0,animated=0,photos=0;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
try{
  const chunk=selection?.length<=96?382:inspect?16:8;
  for(let base=start;base<stop;base+=chunk){
    const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'no-preference'});
    page.setDefaultTimeout(125000);
    page.on('pageerror',e=>{errors.push(e.message);if(errors.length<3)console.error(e.stack);});
    await page.route(/^https:/,pinned);
    await page.goto('http://127.0.0.1:'+server.address().port+'/modules/roster-command-v053.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#fightFrame').contentWindow.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
    await page.click('#tenue-open');
    const count=await page.evaluate(({keys,inspect})=>{
      const wanted=keys&&new Set(keys),profiles=keys&&new Set(keys.map(k=>k.split(':')[0]));
      const el=id=>document.getElementById('tenue-'+id);
      const list=el('fighter'),look=el('look'),canvas=el('plan');
      const runtime=document.getElementById('fightFrame').contentWindow;
      const sprites=runtime.CQC_COMBAT_SPRITES,parts=runtime.CQC_PASS18_MACHINES;
      const native=runtime.CQC_NATIVE_WARDROBE;
      if(!runtime.CQC_CADENCE||!sprites.strideEnabled())throw Error('Missing motion');
      let currentFace=1;
      const track=el('tick'),jump=el('jump'),course=el('course');
      const scanCanvas=document.createElement('canvas'),sw=210,sh=195;
      scanCanvas.width=sw;scanCanvas.height=sh;
      const scan=scanCanvas.getContext('2d',{willReadFrequently:true});
      const changes=[];
      const air=runtime.CQC_ENVOL;
      if(!air)throw Error('Missing CQC_ENVOL');
      const audit=Object.fromEntries(Object.entries(air).map(([name,fn])=>[name,(...args)=>{
        const value=fn(...args);
        if(value)changes.push(name==='sample'?value.at:name);
        return value;
      }]));
      runtime.CQC_ENVOL=audit;
      const c=canvas.getContext('2d'),set=c.setTransform;
      let pinned=false;
      // The first pass checks the real frame in the viewer. For the
      // second pass, take out just the trajectory to count the internal
      // poses. A rigid drawing travelling on an arc would count once.
      c.setTransform=function(...args){
        if(pinned&&args.length===6&&args[1]===0&&args[2]===0&&args[0]===args[3]&&args[0]>0&&args[0]<=2.6){
          args[4]=420*(1-args[0]);args[5]=390*(1-args[0]);
        }
        return set.apply(this,args);
      };
      function change(input,key){input.value=key;input.dispatchEvent(new Event('change'))}
      function test(fighter,row,face){
        const {uid,costume}=fighter;
        if(currentFace!==face){el('face').click();currentFace=face;}
        const anchor=+track.value;
        if(jump.hidden)throw Error('Missing jump '+uid);
        jump.click();
        if(+track.max!==34||course.hidden)throw Error('Missing controls');
        let extent=[sw,sh,0,0],stance=0;
        let n=0,blank=0,edge=0,margin=999,stable=0,legs=new Set(),activations=new Set();
        function draw(t){
          changes.length=0;
          track.value=t;track.dispatchEvent(new Event('input'));
          for(const k of changes)typeof k==='string'?legs.add(k):activations.add(k);
          if(canvas.dataset.ready!=='true'||canvas.dataset.uid!==uid||canvas.dataset.costume!==costume||
            canvas.dataset.pose!=='jump'||+track.value!==t)throw Error('Wrong source '+uid+' '+t+' '+JSON.stringify([canvas.dataset,track.value,el('notice').textContent,course.hidden,costume,changes]));
          n++;
          scan.clearRect(0,0,sw,sh);
          scan.drawImage(canvas,0,0,sw,sh);
          const px=new Uint32Array(scan.getImageData(0,0,sw,sh).data.buffer);
          let h=2166136261,bottom=-1,top=sh,pixels=0,left=sw,right=0;
          for(let j=0;j<px.length;j++){
            const rgba=px[j];if(!(rgba>>>24))continue;
            h=Math.imul((h^j)^rgba,16777619)>>>0;
            if((rgba>>>24)<64)continue;
            const x=j%sw,y=(j/sw)|0;
            if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;bottom=y;pixels++;
          }
          if(!pinned){
            if(n===1)stance=sh-top-(sh-bottom-1);
            const l=face===1?left:sw-right-1,r=face===1?right:sw-left-1;
            extent=[Math.min(extent[0],l),Math.min(extent[1],top),Math.max(extent[2],r),Math.max(extent[3],bottom)];
            const pad=Math.min(top,sh-bottom-1,left,sw-right-1);
            if(pad<=0)edge++;
            if(pad<margin)margin=pad;
          }
          if(pixels<35)blank++;
          return h;
        }
        if(inspect){
          // The zoom stays fixed for all three directions. Split the whole
          // arc between the advancing and retreating versions, including
          // their common contacts. Both facings use the same local datum.
          for(const d of [1,-1,0]){
            course.children[d+1].click();
            const ticks=d?[0,1,3,6,10,14,17,19,21,25,29,32,33,34]:[4,14,17,27];
            for(const t of ticks)draw(t);
          }
          jump.click();
          if(blank||edge)row.issues.push({face,blank,edge});
          return {face,n,extent,stance,margin,blank,edge};
        }
        const all=[];
        for(const d of [0,1,-1]){
          course.children[d+1].click();
          const map=new Map();
          for(let i=0;i<35;i++)map.set(i,draw(i));
          for(const t of [33,17,1,0,34])if(draw(t)===map.get(t))stable++;
          all.push(new Set(map.values()).size);
        }
        course.children[1].click();
        const poses=new Set();
        pinned=true;
        try{
          for(let t=1;t<=33;t++)poses.add(draw(t));
        }finally{pinned=false;}
        jump.click();
        if(+track.value!==anchor||!course.hidden)throw Error('Return failed '+uid);
        const unique=poses.size;
        if(blank||edge||stable!==15||Math.min(...all)<32||unique<3)row.issues.push({face,blank,edge,stable,unique,all});
        return {face,n,extent,stance,unique,all,margin,blank,edge,stable,activations:activations.size,legs:[...legs]};
      }

      window.envol=async index=>{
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
    },{keys:selection,inspect});
    assert.equal(count,382);
    for(let i=base;i<Math.min(stop,base+chunk);i++){
      const rows=await page.evaluate(index=>window.envol(index),i);
      for(const row of rows){
        total++;
        if(row.issues.length)issues.push([row.uid,row.id,row.issues]);
        if(!inspect){
          if(row.sides.length===2&&row.sides.every(s=>s.unique>1))animated++;
          else still.push([row.uid,row.id]);
        }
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
