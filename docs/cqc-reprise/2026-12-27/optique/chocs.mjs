// Replay the defensive and hit reactions through the actual archive selector.
// [start stop] can split a full pass. --selection=path.json accepts uid:costume keys.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import {appendFile,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {pinned} from './sources.mjs';

const inspect=process.argv.includes('--detail');
const [start=0,stop=382]=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
assert(start>=0&&stop<=382&&start<stop&&Number.isInteger(start)&&Number.isInteger(stop));
const file=process.argv.find(a=>a.startsWith('--selection='))?.slice(12);
const selection=file?JSON.parse(await readFile(file,'utf8')):null;
const output=process.env.CQC_CAPTURE&&join(process.env.CQC_CAPTURE,(inspect?'details-':'chocs-')+start+'-'+stop+'.jsonl');
if(output)await writeFile(output,'');
const issues=[],errors=[],still=[];
let total=0,animated=0,photos=0;
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
try{
  const chunk=selection?.length<=96?382:inspect?4:8;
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
      const response=el('reaction'),track=el('tick');
      if(!runtime.CQC_CHOC?.study||!runtime.CQC_GARDE)throw Error('Missing motion');
      let currentFace=1;
      const scanCanvas=document.createElement('canvas'),sw=210,sh=195;
      scanCanvas.width=sw;scanCanvas.height=sh;
      const scan=scanCanvas.getContext('2d',{willReadFrequently:true});
      function change(input,key){input.value=key;input.dispatchEvent(new Event('change'))}
      function test(fighter,row,face){
        const {uid,costume}=fighter;
        if(currentFace!==face){el('face').click();currentFace=face;}
        const anchor=+track.value;
        el('responses').click();
        if(response.hidden||response.options.length!==12||!el('move').hidden)throw Error('Missing controls');
        const extent=[sw,sh,0,0];
        let n=0,edge=0,blank=0,margin=999,stable=0,active=0;
        function draw(t){
          track.value=t;track.dispatchEvent(new Event('input'));
          if(canvas.dataset.ready!=='true'||canvas.dataset.uid!==uid||canvas.dataset.costume!==costume||
            canvas.dataset.pose!=='reaction'||+track.value!==t)throw Error('Wrong source '+uid+' '+t+' '+JSON.stringify([canvas.dataset,track.value,el('notice').textContent,costume]));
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
          const pad=Math.min(top,sh-bottom-1,left,sw-right-1);
          const x0=face===1?left:sw-1-right,x1=face===1?right:sw-1-left;
          extent[0]=Math.min(extent[0],x0);
          extent[1]=Math.min(extent[1],top);
          extent[2]=Math.max(extent[2],x1);
          extent[3]=Math.max(extent[3],bottom);
          if(pad<=0)edge++;
          if(pad<margin)margin=pad;
          if(pixels<35)blank++;
          return {h,bottom,top,left,right,pixels};
        }
        const data={};
        const slots=Array.from(response.options,op=>op.value);
        for(const slot of slots){
          change(response,slot);
          const end=+track.max;
          const guard=end===41;
          const times=inspect?Array.from({length:end+1},(_,i)=>i):
            guard?[0,5,8,15,17,22,27,34,38,end]:[0,2,5,Math.round(end*.45),Math.round(end*.7),end-1,end];
          const readings=new Map();
          const before=edge;
          for(const t of times)readings.set(t,draw(t));
          const images=Array.from(readings.values());
          const unique=new Set(images.map(p=>p.h)).size;
          const floor=images.map(p=>p.bottom),delta=Math.max(...floor)-Math.min(...floor);
          let check=0;
          for(const t of [5,0,end])if(draw(t).h===readings.get(t).h)check++;
          stable+=check;
          if(unique>1)active++;
          data[slot]={unique,delta,check,end,n:readings.size,edge:edge-before};
          if(edge>before||check!==3)row.issues.push({slot,face,edge:edge-before,check});
        }
        el('actions').click();
        if(+track.value!==anchor||!response.hidden||el('move').hidden)throw Error('Return failed '+uid);
        if(blank)row.issues.push({blank});
        return {face,n,active,stable,blank,edge,margin,extent,data};
      }
      window.chocs=async index=>{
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
      const rows=await page.evaluate(index=>window.chocs(index),i);
      for(const row of rows){
        total++;
        if(row.issues.length)issues.push([row.uid,row.id,row.issues]);
        if(row.sides.length===2&&row.sides.every(s=>s.active===12))animated++;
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
assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);assert.deepEqual(still,[]);
if(selection)assert.equal(total,selection.length);
else if(start===0&&stop===382)assert.equal(total,3441);
