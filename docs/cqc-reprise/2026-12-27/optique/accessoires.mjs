// Verify the approved poses, then observe both live renderers. No external assets.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage({reducedMotion:'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.addInitScript(()=>{
    window.accessoryCalls=new Set();
    Object.defineProperty(window,'CQC_OPTIQUE_ACCESSOIRES',{configurable:true,set(real){
      const wrapper={...real,paint(ctx,actor,...rest){
        const n=real.paint(ctx,actor,...rest);
        if(n&&ctx.canvas.width===1280)accessoryCalls.add(actor.fighter.uid);
        return n;
      }};
      Object.defineProperty(window,'CQC_OPTIQUE_ACCESSOIRES',{value:wrapper});
    }});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode);
  const inventory=await page.evaluate(async base=>{
    const api=CQC_OPTIQUE_ACCESSOIRES;
    const versus=__CQC055Versus.fighters;
    const vb=(await (await fetch(base+'data/veilbreak-content.json')).json()).fighters;
    const jobs=new Map(), types={},tested=new Set(),walked=new Set(),skipped=[];
    let frames=0,walkFrames=0;
    function add(file,job){
      if(!jobs.has(file))jobs.set(file,[]);
      jobs.get(file).push(job);
    }
    for(const {key,parts} of api.catalogue){
      const [uid,costume]=key.split(':'),v=vb.find(f=>f.uid===uid);
      const f=v||versus.find(f=>f.uid===uid);
      if(!f)throw Error('Missing actor '+uid);
      types[parts[0].kind]=(types[parts[0].kind]||0)+1;
      for(const face of [-1,1]){
        if(v){
          const c=f.costumes.find(c=>c.id===costume);
          add(c.sprite,{key,face,mirror:face<0,f,frame:{rect:c.bounds},costume:c.sprite});
          continue;
        }
        const fighter={...f,costume};
        const entry=CQC_COMBAT_SPRITES.getEntry(uid,fighter);
        if(!entry)throw Error('Missing costume '+key);
        const opposite=face!==entry.facing&&entry.oppositeActions;
        const clips=opposite||entry.actions;
        for(const walk of parts[0].walk?[false,true]:[false]){
          for(const frame of clips[walk?'walk':'idle'].frames){
            const mirror=face!==entry.facing&&(!opposite||frame.reflected===true);
            add(frame.file,{key,face,mirror,f:fighter,frame,walk});
          }
        }
      }
    }
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=480;canvas.height=320;
    for(const [path,list] of jobs){
      const image=await createImageBitmap(await(await fetch(base+path)).blob());
      for(const {key,face,f,frame,mirror,costume,walk} of list){
        const [sx,sy,sw,sh]=frame.rect,H=220,W=sw*H/sh;
        ctx.clearRect(0,0,480,320);
        ctx.save();
        ctx.translate(240,48);
        if(mirror)ctx.scale(-1,1);
        if(frame.clipPolygon){
          ctx.beginPath();
          for(const [x,y] of frame.clipPolygon)ctx.lineTo((x-.5)*W,y*H);
          ctx.closePath();ctx.clip();
        }
        ctx.drawImage(image,sx,sy,sw,sh,-W*.5,0,W,H);
        ctx.restore();
        const original=ctx.getImageData(0,0,480,320);
        const start=new Uint32Array(original.data.buffer);
        const actor={life:100,lastHit:8,vx:walk?8:0,vy:0};
        const info={state:{frame:22},actor,view:{},fighter:f,nativePose:costume?null:{walk},
          costume,height:H,width:W,x:240,y:268,face};
        let changed=false,foot=0;
        for(let i=0;i<start.length;i++)if(start[i]>>>24>=38)foot=i/480|0;
        for(const tick of [14,28,47]){
          info.state.frame=tick;
          ctx.putImageData(original,0,0);
          api.paint(ctx,info,{weather:'storm'},{accessories:true});
          const end=new Uint32Array(ctx.getImageData(0,0,480,320).data.buffer);
          for(let i=0;i<start.length;i++)if(start[i]!==end[i]){
            if((i/480|0)>=foot-3)throw Error('Moving contact '+key);
            changed=true;
          }
        }
        if(!changed)skipped.push([key,face,!!walk,frame.rect]);
        else if(walk){walked.add(key+'/'+face);walkFrames++;}
        else{tested.add(key+'/'+face);frames++;}
      }
      image.close();
    }
    return {types,profiles:api.catalogue.length,idleDirections:tested.size,walkDirections:walked.size,
      frames,walkFrames,skipped,missing:api.catalogue.flatMap(({key})=>[-1,1].filter(face=>!tested.has(key+'/'+face)).map(face=>key+'/'+face))};
  },base);
  console.log(JSON.stringify(inventory));
  assert.ok(inventory.profiles>=120);
  assert.deepEqual(inventory.missing,[]);
  assert.equal(inventory.idleDirections,inventory.profiles*2);
  assert.ok(inventory.frames>=264&&inventory.walkFrames>=74&&inventory.walkDirections>=30);
  // Two strides have no free knot in the tested region. Do not bend the
  // shoulder to manufacture motion on those drawings.
  for(const [key,face,walk,rect] of inventory.skipped){
    assert.equal(key,'core__old_snake:original');
    assert.equal(walk,true);
    assert.deepEqual(rect,face===1?[64,390,296,346]:[98,378,268,364]);
  }
  await page.evaluate(async()=>{
    const g=__CQC055Versus;
    g.select('core__snake','core__solid');
    if(!await g.start('core__snake','core__solid',0,'local'))throw Error('Versus start');
    g.pause(true);
    const s=g.getState();s.phase='fight';s.phaseT=0;s.frame=111;
    CQC_OPTIQUE_OPTIONS.set({accessories:true});
    g.draw();
  });
  const vs=await page.evaluate(()=>[...accessoryCalls]);
  console.log('Versus',vs);
  assert.equal(vs.length,2);
  await page.goto(base+'originals/veilbreak/battle.html?fighterId=vb_switchback&costume=vb_switchback_chassis&opponentId=vb_blind_ledger&stageId=vb_stage_dry_dock&mode=training',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>accessoryCalls.size>=2,null,{timeout:45000});
  console.log('Veilbreak',await page.evaluate(()=>[...accessoryCalls]));
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
