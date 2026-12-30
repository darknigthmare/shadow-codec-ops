/** Vérifie le chargement des poses de tir et de lancer à partir des commandes
 * publiques du vestiaire, leurs inversions et les limites visibles du canevas. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

async function install(){
  const $=s=>document.getElementById(s),art=$('art'),g=art.getContext('2d',{willReadFrequently:true});
  const rows=[],seen=new Set(),flight=CQC_AGE_FLIGHT_PREVIEW;
  for(const [jobs,prefix] of [[CQC_AGE_SHOTS,'versus'],[CQC_AGE_CORE,'arcade']]){
    for(const [uid,all] of Object.entries(jobs)){
      const counter=new Map();
      for(const s of (prefix==='versus'?all:all.extra)||[]){
        const i=counter.get(s.id)||0;
        counter.set(s.id,i+1);
        const key=prefix==='versus'?['shoot','launch'][i]:'arcade'+i;
        if(!key||s.uid!==uid)throw Error('Pose inconnue '+uid);
        rows.push({s,key});
      }
    }
  }
  rows.sort((a,b)=>a.s.uid.localeCompare(b.s.uid)||a.s.id.localeCompare(b.s.id));
  const stats={gestes:0,images:0,accompagnements:0,retours:0,depots:0,accessoires:0,
    empreintes:0,personnages:0,minimum:1,bords:[]};
  const draw=g.drawImage,cut=g.clip,erase=g.clearRect,fill=g.fill;
  let frames=[],cuts=0,fills=0,stamps=0;
  g.clearRect=function(...args){
    frames=[];cuts=0;fills=0;stamps++;
    return erase.call(this,...args);
  };
  g.drawImage=function(image,x,y,w,h,...args){
    const t=g.getTransform();
    frames.push({file:image.src.split('/cqc/').pop().split('/').slice(-3).join('/'),x,y,w,h,sign:Math.sign(t.a)});
    return draw.call(this,image,x,y,w,h,...args);
  };
  g.clip=function(...args){if(args[0]==='evenodd')cuts++;return cut.apply(this,args);};
  g.fill=function(...args){fills++;return fill.apply(this,args);};
  const time=()=>performance.now();
  function exposed(){
    const {width:w,height:h}=art;
    const px=g.getImageData(0,0,w,h).data;
    let n=0,edge=0;
    for(let i=3;i<px.length;i+=64)if(px[i]>=64)n++;
    for(let x=0;x<w;x++){
      if(px[x*4+3]>64||px[(w*(h-1)+x)*4+3]>64)edge++;
    }
    for(let y=0;y<h;y++){
      if(px[4*w*y+3]>64||px[4*w*(y+1)-1]>64)edge++;
    }
    if(n<15)throw Error('Image vide');
    stats.minimum=Math.min(stats.minimum,16*n/(w*h));
    return edge;
  }
  let previous='';
  async function check({s,key}){
    const {uid,id}=s,q=uid+' '+id+' '+key,record=flight.inspect(s);
    const change=previous!==uid;
    if(change){
      const button=[...document.querySelectorAll('#list button')].find(b=>b.dataset.uid===uid);
      if(!button)throw Error('Personnage absent '+q);
      button.click();
      previous=uid;
    }
    if(!$('ages').querySelector('[data-costume='+id+'][aria-pressed=true]')){
      const age=[...$('ages').children].find(b=>b.dataset.costume===id);
      if(!age)throw Error('Tenue absente '+q);
      age.click();
    }
    const motion=$('motion');
    motion.value=key;
    motion.dispatchEvent(new Event('change'));
    if(motion.value!==key||$('frames').children.length<8)throw Error('Séquence '+q);
    const origin=record.frame.file+'#'+record.frame.rect.join();
    const cut=(id==='oc-child'?CQC_AGE_GRIPS:CQC_AGE_HELD)[origin]?.[1].length>0;
    const native=record.poses.length===2;
    for(const [i,tick] of [0,2,5,8].entries()){
      const btn=$('frames').children[i+3];
      const index=stamps;
      const after=native&&tick>=2,expected=after?record.poses[tick<5?0:1]:s;
      const previousFace=$('face').getAttribute('aria-pressed')==='true';
      for(const flip of [false,true]){
        const before=stamps,start=time();
        (flip?$('face'):btn).click();
        const face=flip!==previousFace?-1:1;
        for(let attempt=0;;attempt++){
          const d=art.dataset;
          if(stamps>before&&d.uid===uid&&d.costume===id&&d.pose===key&&d.phase===String(tick)&&frames[0]?.sign===face)break;
          if(!$('retry').hidden||time()-start>36000)throw Error([q,tick,flip,index,stamps,JSON.stringify(d),$('feedback').textContent].join(' '));
          if(attempt<8)await Promise.resolve();
          else await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        const src=frames[0];
        if(!['file','x','y','w','h'].every(k=>src[k]===expected[k])||cuts!==Number(cut&&!after))
          throw Error(q+' '+tick+' '+JSON.stringify({src,expected,cuts,cut,after}));
        if(record.toy){
          if(!fills)throw Error('Accessoire absent '+q);
          stats.accessoires++;
        }else{
          const file=record.gear?.page?.file??record.atlas?.file;
          if(!file||!frames.some(f=>f.file===file))throw Error('Trajet absent '+q+' '+file+' '+JSON.stringify(frames));
        }
        if(record.gear)stats.depots++;
        if(after)stats.retours++;
        const n=exposed();
        if(n)stats.bords.push([q,tick,face,n]);
        stats.images++;
      }
    }
    stats.gestes++;
    seen.add(uid);
    if(cut)stats.empreintes++;
    if(native)stats.accompagnements++;
    stats.personnages=seen.size;
  }
  window.flightQA=async (offset,batch)=>{
    for(const row of rows.slice(offset,offset+batch))await check(row);
    return stats;
  };
  return rows.length;
}

const errors=[];
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||undefined,
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:980,height:676},reducedMotion:'reduce'});
  page.setDefaultTimeout(139000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:/,route=>route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/costume-ages.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('art')?.dataset?.uid);
  const total=await page.evaluate(install);
  let result;
  for(let i=0;i<total;i+=30){
    result=await page.evaluate(i=>window.flightQA(i,30),i);
    console.log(result.gestes,'/',total,'gestes',result.images,'images',result.bords.length,'bords');
  }
  assert.deepEqual(errors,[]);
  const {minimum,...receipt}=result;
  assert.ok(minimum>.002);
  assert.deepEqual(receipt,{gestes:946,images:7568,accompagnements:40,retours:240,depots:48,
    accessoires:3032,empreintes:607,personnages:221,bords:[]});
  if(process.argv.includes('--write')){
    const data={...receipt,navigateur:browser.version(),largeur:980,hauteur:676};
    await writeFile(new URL('lachers.json',import.meta.url),JSON.stringify(data,null,2)+'\n');
  }
}finally{
  await browser.close();server.closeAllConnections();server.close();
}
