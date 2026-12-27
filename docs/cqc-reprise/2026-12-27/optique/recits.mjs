import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const output=process.env.CQC_CAPTURE;
const all=process.argv.includes('--all');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-webgl','--disable-gpu']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://**',r=>r.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/chronicles-v056.html',{waitUntil:'domcontentloaded',timeout:90000});
  const sample=['core__khamsin','core__raikov_mgs3','core__vamp_mgs4','core__cunningham','archive__dhorse',
    'archive__arcade_operator','completion44__gurlukovich_merc_44','archive__captain','archive__dwalker','core__leone'];
  const keys=await page.evaluate(async sample=>{
    const d=CQC55_DATA,canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;canvas.hidden=true;document.body.appendChild(canvas);
    const crop=document.createElement('canvas');crop.width=128;crop.height=72;
    const ctx=crop.getContext('2d',{willReadFrequently:true});
    const options={viewer:true,motion:false,fighters:Object.fromEntries(d.fighters.map(f=>[f.uid,f]))};
    const stories=Object.values(d.stories).filter(s=>s.edition!=='simulation');
    function show(s,phase,i){CQC56_CINEMA.draw(canvas,s,phase,0,i,options);}
    async function read(uid,phase,i,capture){
      const s=d.stories[uid],card=s[phase][i],dataset=canvas.dataset;
      const key=[uid,phase,i].join(':');
      show(s,phase,i);
      const deadline=performance.now()+20000;
      while(dataset.artReady!=='true'){
        if(dataset.artState==='failed'||performance.now()>deadline)
          throw Error(JSON.stringify({key,...dataset,status:CQC56_PORTRAITS.status(uid)}));
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      if(dataset.sceneKey!==key||dataset.plate!==card.visual.set+':'+card.visual.tile)
        throw Error('Stale page '+key);
      if(!card.visual.fullScene&&(dataset.evidence!=='ready'||dataset.portraitReady!=='true'))throw Error(key);
      if(!card.visual.fullScene&&CQC_PASS18_MACHINES.hasComposite(uid)&&!CQC_PASS18_MACHINES.ready(uid))
        throw Error('Machine placeholder cached '+key);
      ctx.drawImage(canvas,0,0,128,72);
      const data=ctx.getImageData(0,0,128,72).data;
      const hash=await crypto.subtle.digest('SHA-256',data);
      const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      return {key,painted:card.visual.fullScene===true,digest,preview:capture?canvas.toDataURL('image/webp',.87).split(',')[1]:null};
    }
    const first=d.stories[sample[0]];
    // Change chapter twice before the first decode has a chance to finish.
    show(first,'intro',0);show(first,'outro',1);
    const target=await read(sample[2],'outro',2);
    await new Promise(resolve=>setTimeout(resolve,250));
    if(canvas.dataset.sceneKey!==target.key)throw Error('Stale async redraw');
    window.testPage=read;
    return stories.map(s=>s.uid);
  },sample);
  const rows=[],digests=new Map();
  for(const uid of all?keys:sample){
    for(const phase of ['intro','outro'])for(let i=0;i<3;i++){
      const capture=!!output&&sample.includes(uid)&&i===0&&phase==='intro';
      const {preview,...row}=await page.evaluate(args=>window.testPage(...args),[uid,phase,i,capture]);
      if(preview)await writeFile(join(output,uid+'.webp'),Buffer.from(preview,'base64'));
      if(digests.has(row.digest))console.log('Duplicate',row.key,digests.get(row.digest));
      digests.set(row.digest,row.key);rows.push(row);
    }
    if(rows.length%120===0)console.log(rows.length,'pages');
  }
  assert.deepEqual(errors,[]);
  console.log({painted:rows.filter(r=>r.painted).length,loaded:rows.length,distinct:digests.size});
  if(all){
    assert.equal(rows.length,2124);
    assert.equal(rows.filter(r=>r.painted).length,612);
    assert.equal(rows.length,digests.size);
  }
}finally{await browser.close();server.close();}
