// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/atelier/appuis.mjs
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

const groups=[
  ['archive__dwalker','archive__walker_gear','completion__gekko_mgs4'],
  ['pass19__gekko_missile_mgs4','pass19__gekko_mgr','pass19__gekko_suicide_mgs4']
];
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage({viewport:{width:1320,height:920}}),errors=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const results=await page.evaluate(async groups=>{
    const M=CQC_PASS18_MACHINES,A=CQC_PASS34_LIGHT_ARTICULATION,P=CQC_MACHINE_PARTS;
    const check=(ok,...info)=>{if(!ok)throw Error(info.join(' '))};
    const canvas=document.createElement('canvas');
    canvas.width=460;canvas.height=460;
    const c=canvas.getContext('2d',{willReadFrequently:true}),image=c.drawImage.bind(c);
    const clear=c.createImageData(460,460);
    const box={x:20,y:20,width:420,height:420,padding:0,alignBottom:true};
    const results=[];
    for(const uid of groups.flat()){
      const f=__CQC055Versus.fighters.find(f=>f.uid===uid);
      for(const {face,sourceRigID:id,definition,displayHeight} of M.originalRigSnapshot(uid).cameras){
        check(await M.whenReadyComposite(f,{face}),'Missing image',id);
        const {parts}=definition,labels=new Map();
        for(const part of parts)if(!part.id.includes('hip_bearing'))labels.set(String(part.rect),part.id);
        const def=P.normalizeCatalog({schema:'cqc.machine-parts/1',machines:[CQC_MACHINE_PARTS_CATALOG.machines.find(m=>m.id===id)]}).get(id);
        const sides=['near','far'];
        const stats={id,min:{},ground:{},stance:0,maxError:0};
        results.push(stats);
        let layers={};
        // Use the real source crops, clipping, transformations and paint order.
        // Each transparent layer can be inspected without any neighbouring art.
        c.drawImage=(source,...args)=>{
          const name=labels.get(String(args.slice(0,4)));
          if(!name||!(/^(near|far)_(upper|lower|foot)/.test(name)||['hull','pelvis'].includes(name)))return;
          image(source,...args);
          const data=c.getImageData(0,0,460,460).data;
          c.putImageData(clear,0,0);
          const layer=layers[name]??=new Set();
          for(let i=3;i<data.length;i+=4)if(data[i]>=128)layer.add(i>>2);
        };
        function contact(a,b,key){
          let count=0;
          for(const pos of a)if(b.has(pos))count++;
          stats.min[key]=Math.min(stats.min[key]??Infinity,count);
        }
        const foot=side=>side==='near'&&id==='gekko_mgs4_right'?'near_foot_other':side+'_foot';
        const poses=[{action:'idle',frame:0},{action:'walk',frame:35,reducedMotion:true},
          ...[0,6,12,18,21,24].map(t=>({action:'walk',frame:t,machineMotion:{travelX:t}})),
          ...[0,1].map(stepSide=>({walk:true,frame:14,phaseProgress:.5,cueLevel:.85,stepSide}))];
        for(const pose of poses){
          layers={};
          check(M.drawFitted(c,uid,box,face,pose),'Render failed',id);
          const chassis=new Set([...layers.hull,...layers.pelvis??[]]);
          for(const side of sides){
            const thigh=layers[side+'_upper'],shin=layers[side+'_lower'],sole=layers[foot(side)];
            check(thigh?.size&&shin?.size&&sole?.size,'Missing contact',id,side);
            contact(chassis,thigh,side+'Hip');
            contact(thigh,shin,side+'Knee');
            contact(shin,sole,side+'Ankle');
            if(pose.action==='idle')stats.ground[side]=Math.floor(Math.max(...sole)/460);
          }
        }
        // Match the same scale adapter used by the playable Versus actors.
        c.drawImage=image;
        c.clearRect(0,0,460,460);
        const size=CQC_PASS19_WORLD_SCALE.height(f,{originalPixels:displayHeight}).pixels;
        check(M.drawPlayable(c,f,230,440,face,380/size,{action:'idle',frame:0}),'Match render failed',id);
        const alpha=c.getImageData(0,0,460,460).data;
        let top=460,base=0;
        for(let i=3;i<alpha.length;i+=4)if(alpha[i]>=80){
          const y=Math.floor((i>>2)/460);
          top=Math.min(top,y);base=Math.max(base,y);
        }
        stats.world=size;stats.height=base-top+1;
        // The stance foot must track actual world travel regardless of the
        // render rate, while a reduced stationary preview stays still.
        for(const t of Array.from({length:51},(_,n)=>n-25)){
          const state=A.presentationPose(id,{action:'walk',frame:1037,machineMotion:{travelX:t}});
          const joints=P.pose(def,state);
          for(const leg of state.pass34LightMotion.legs){
            const m=joints.get(foot(leg.key)).matrix;
            const error=Math.hypot(m[4]-leg.targetRig[0],m[5]-leg.targetRig[1]);
            stats.maxError=Math.max(stats.maxError,error);
            if(leg.stance)stats.stance++;
          }
        }
        const reduced=t=>A.presentationPose(id,{action:'walk',frame:t,reducedMotion:true}).channels;
        check(JSON.stringify(reduced(0))===JSON.stringify(reduced(80)),'Reduced gait moved',id);
      }
      M.dispose();
    }
    return results;
  },groups);
  assert.equal(results.length,12);
  for(const [i,row] of results.entries()){
    const {id,min,ground,height,world,stance,maxError}=row;
    assert.equal(Object.keys(min).length,6,id);
    for(const [joint,count] of Object.entries(min))assert.ok(count>=32,id+' '+joint+' overlap '+count);
    assert.ok(ground.near>=437&&ground.near<=440&&ground.near>=ground.far&&ground.near-ground.far<=6,id);
    assert.ok(height>=377&&height<=382,id+' world-scale height '+height);
    assert.ok(stance>50&&maxError<1e-5,id+' planted support '+maxError);
    if(i%2===1)assert.equal(world,results[i-1].world,id);
  }
  if(process.env.CQC_SUPPORT_PHOTOS){
    await page.evaluate(()=>{
      document.body.innerHTML='<canvas id="appuis" width="1320" height="920" style="position:fixed;inset:0;z-index:9999"></canvas>';
    });
    for(const [i,group] of groups.entries())for(const t of [0,19]){
      await page.evaluate(async({group,t})=>{
        const M=CQC_PASS18_MACHINES,c=document.getElementById('appuis').getContext('2d');
        c.fillStyle='#20323c';c.fillRect(0,0,1320,920);
        for(const [index,uid] of group.entries()){
          const f=__CQC055Versus.fighters.find(f=>f.uid===uid);
          for(const face of [-1,1]){
            const x=220+440*index,y=face===1?890:430;
            c.fillStyle='#486060';c.fillRect(x-197,y,394,1);
            await M.whenReadyComposite(f,{face});
            const pose=t?{action:'walk',frame:t,machineMotion:{travelX:t}}:{action:'idle',frame:0};
            if(!M.drawFitted(c,uid,{x:x-210,y:y-420,width:420,height:420,padding:0,alignBottom:true},face,pose))
              throw Error('Missing preview '+uid);
          }
        }
      },{group,t});
      await page.screenshot({path:process.env.CQC_SUPPORT_PHOTOS+'/supports-'+i+'-'+t+'.jpg',quality:94});
    }
  }
  console.log(JSON.stringify({cameras:results.length,minOverlap:Math.min(...results.flatMap(r=>Object.values(r.min))),
    maxError:Math.max(...results.map(r=>r.maxError)),stance:results.reduce((n,r)=>n+r.stance,0)}));
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
