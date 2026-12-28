// Verify the approved poses, then observe both live renderers. No external assets.
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('../../../../',import.meta.url));
const walkSource=readFileSync(new URL('../../../../public/cqc/originals/veilbreak/battle-walk.js',import.meta.url),'utf8');
const atlas=JSON.parse(walkSource.match(/const atlas=(\{[\s\S]*?\n  \});/)[1]);
const gpu=process.argv.includes('--gpu');
const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium',
  args:gpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu','--disable-webgl']});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
try{
  const page=await browser.newPage({reducedMotion:'no-preference'}),errors=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  // Sparse QA worktrees omit some archive sheets. Serve a missing sheet
  // only from the local commit, in memory. The page checks its catalogue SHA.
  const localGit=new Set();
  await page.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(base))return r.abort();
    const path=url.slice(base.length);
    if(!/^assets\/wardrobe-archive\/releve-actions-\d+\.png$/.test(path)||
      existsSync(cwd+'public/cqc/'+path))return r.continue();
    const body=execFileSync('git',['cat-file','blob','HEAD:public/cqc/'+path],
      {cwd,maxBuffer:8*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
    localGit.add(path);
    return r.fulfill({contentType:'image/png',body});
  });
  await page.addInitScript(()=>{
    window.accessoryCalls=new Set();
    window.walkingCalls=new Set();
    Object.defineProperty(window,'CQC_OPTIQUE_ACCESSOIRES',{configurable:true,set(real){
      const wrapper={...real,paint(ctx,actor,...rest){
        const n=real.paint(ctx,actor,...rest);
        if(n&&ctx.canvas.width===1280){
          accessoryCalls.add(actor.fighter.uid);
          if(actor.nativePose?.walk||actor.nativePose?.phase?.startsWith('walk-'))walkingCalls.add(actor.fighter.uid);
        }
        return n;
      }};
      Object.defineProperty(window,'CQC_OPTIQUE_ACCESSOIRES',{value:wrapper});
    }});
  });
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.originalMode);
  assert.equal(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),gpu);
  const {outfits,...inventory}=await page.evaluate(async ({base,atlas})=>{
    const api=CQC_OPTIQUE_ACCESSOIRES;
    const versus=__CQC055Versus.fighters;
    const vb=(await (await fetch(base+'data/veilbreak-content.json')).json()).fighters;
    const jobs=new Map(), types={},tested=new Set(),walked=new Set(),skipped=[],totals={};
    const outfits=new Map();
    const walks={single:0,cyclesVS:0,cyclesVB:0,reflected:0,sharedRest:[]},sources=new Set(),paintings=new Set();
    let frames=0,walkFrames=0;
    function add(file,job){
      if(!jobs.has(file))jobs.set(file,[]);
      jobs.get(file).push(job);
    }
    for(const {key,parts,poses,walkSource} of api.catalogue){
      const [uid,costume]=key.split(':'),v=vb.find(f=>f.uid===uid);
      const f=v||versus.find(f=>f.uid===uid);
      if(!f)throw Error('Missing actor '+uid);
      outfits.set(key,{key,engine:v?'Veilbreak':'Versus',kind:parts[0].kind,walkSource,
        drawings:0,reflected:0,moving:0,idle:0,guard:0,crouch:0,jump:0});
      if(!poses.some(p=>p.startsWith('walk')))throw Error('No step '+key);
      if(walkSource==='single')walks.single++;
      else if(v)walks.cyclesVB++;
      else walks.cyclesVS++;
      types[parts[0].kind]=(types[parts[0].kind]||0)+1;
      for(const face of [-1,1]){
        if(v){
          const c=f.costumes.find(c=>c.id===costume);
          add(c.sprite,{key,face,mirror:face<0,f,frame:{rect:c.bounds},costume:c.sprite});
          for(const clip of poses){
            const phase=Number(clip.slice(5))-1;
            const [file,,,rects]=atlas[c.sprite][1+phase%2];
            const rect=rects[Math.floor(phase/2)].slice(0,4);
            add(file,{key,face,mirror:face<0,f,frame:{rect},costume:c.sprite,clip});
          }
          continue;
        }
        const fighter={...f,costume};
        if(f.visual?.kind==='machine'||f.combat?.passive?.machine===true||
          window.CQC_PASS18_MACHINES?.physical?.(fighter,face))throw Error('Rigid machine '+key);
        const entry=CQC_COMBAT_SPRITES.getPlayableEntry(uid,fighter);
        if(!entry)throw Error('Missing costume '+key);
        const opposite=face!==entry.facing&&entry.oppositeActions;
        const clips=opposite||entry.actions;
        if((clips.walk.frames.length===1)!==(walkSource==='single'))throw Error('Wrong cycle '+key);
        const shared=clips.walk.frames.filter(frame=>clips.idle.frames.some(idle=>
          idle.file===frame.file&&String(idle.rect)===String(frame.rect)));
        if(shared.length===clips.walk.frames.length)throw Error('Missing stride drawing '+key);
        for(const frame of shared)walks.sharedRest.push({key,face,rect:frame.rect});
        for(const clip of ['idle',...poses]){
          for(const frame of clips[clip].frames){
            const mirror=face!==entry.facing&&(!opposite||frame.reflected===true);
            add(frame.file,{key,face,mirror,f:fighter,frame,clip});
          }
        }
      }
    }
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=480;canvas.height=320;
    for(const [path,list] of jobs){
      const response=await fetch(base+path);
      if(!response.ok)throw Error('Missing '+path);
      const blob=await response.blob();
      if(path.includes('/releve-actions-')){
        const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
        const sha=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
        if(list.some(job=>job.frame.sha256!==sha))throw Error('Sheet mismatch '+path);
      }
      const image=await createImageBitmap(blob);
      for(const {key,face,f,frame,mirror,costume,clip='idle'} of list){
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
        const walk=clip.startsWith('walk');
        const actor={life:100,lastHit:8,vx:walk?8:0,vy:clip==='jump'?-6:0};
        const nativePose=costume?(walk?{phase:clip}:null):{[clip]:true};
        if(walk){
          sources.add(path+'@'+frame.rect);
          if(mirror)walks.reflected++;
          else{
            const digest=await crypto.subtle.digest('SHA-256',original.data);
            paintings.add(String(new Uint8Array(digest)));
          }
          if(!costume)nativePose.nativeSpriteMotion={worldX:315,velocityX:actor.vx,nativeWorldScale:1.12};
        }
        const info={state:{frame:22},actor,view:{},fighter:f,nativePose,
          costume,height:H,width:W,x:240,y:268,face};
        let changed=false,foot=0;
        for(let i=0;i<start.length;i++)if(start[i]>>>24>=38)foot=i/480|0;
        for(const tick of [14,28,47]){
          info.state.frame=tick;
          if(walk&&!costume)nativePose.nativeSpriteMotion.worldX=315+tick*actor.vx;
          ctx.putImageData(original,0,0);
          api.paint(ctx,info,{weather:'storm'},{accessories:true});
          const end=new Uint32Array(ctx.getImageData(0,0,480,320).data.buffer);
          for(let i=0;i<start.length;i++)if(start[i]!==end[i]){
            if((i/480|0)>=foot-3)throw Error('Moving contact '+key);
            changed=true;
          }
        }
        if(!changed)skipped.push([key,face,clip,frame.rect]);
        else{
          const label=(costume?'VB-':'VS-')+(walk?'walk':clip);
          totals[label]=(totals[label]||0)+1;
          const outfit=outfits.get(key);
          if(walk){
            walked.add(key+'/'+face);walkFrames++;
            if(mirror)outfit.reflected++;else outfit.drawings++;
            outfit.moving++;
          }else outfit[clip]++;
          if(clip==='idle'){tested.add(key+'/'+face);frames++;}
        }
      }
      image.close();
    }
    return {types,totals,walks,outfits:[...outfits.values()],sourceCells:sources.size,distinctDrawings:paintings.size,
      profiles:api.catalogue.length,idleDirections:tested.size,walkDirections:walked.size,
      frames,walkFrames,skipped,missing:api.catalogue.flatMap(({key})=>[-1,1].filter(face=>!tested.has(key+'/'+face)).map(face=>key+'/'+face))};
  },{base,atlas});
  console.log(JSON.stringify(inventory));
  console.log('Archive sheets read from local Git',localGit.size);
  assert.ok(inventory.profiles>=300);
  assert.deepEqual(inventory.missing,[]);
  assert.equal(inventory.idleDirections,inventory.profiles*2);
  for(const [pose,count] of Object.entries({'VS-idle':570,'VS-walk':612,'VS-guard':52,
    'VS-crouch':44,'VS-jump':32,'VB-idle':54,'VB-walk':240})){
    assert.ok(inventory.totals[pose]>=count,pose);
  }
  assert.equal(inventory.walkDirections,inventory.profiles*2);
  assert.ok(inventory.sourceCells>=482);
  assert.equal(inventory.sourceCells,inventory.distinctDrawings);
  assert.equal(inventory.sourceCells+inventory.walks.reflected,inventory.walkFrames);
  assert.deepEqual(inventory.skipped,[]);
  for(const outfit of outfits){
    assert.ok(outfit.drawings>0&&outfit.moving===outfit.drawings+outfit.reflected,outfit.key);
    if(outfit.walkSource==='single')assert.equal(outfit.drawings,1,outfit.key);
    else assert.ok(outfit.drawings>=2,outfit.key);
  }
  if(process.env.CQC_CAPTURE)writeFileSync(join(process.env.CQC_CAPTURE,'accessoires.json'),JSON.stringify(outfits));
  async function checkRenderer(){
    const status=await page.evaluate(()=>CQC_OPTIQUE_GPU.status());
    if(gpu){
      assert.equal(status.backend,'webgl2');
      assert.ok(status.draws>0&&!status.lost&&!status.error);
    }else assert.equal(status.draws,0);
  }
  await page.evaluate(async gpu=>{
    const g=__CQC055Versus;
    const pair=['archive__raging_beauty','roster50__codetalker_mgsv'];
    g.select(...pair);
    if(!await g.start(...pair,0,'local'))throw Error('Versus start');
    g.pause(true);
    const s=g.getState();s.phase='fight';s.phaseT=0;s.frame=111;
    CQC_OPTIQUE_OPTIONS.set({accessories:true,materials:true,gpuMaterials:gpu});
    s.a.vx=5;s.b.vx=-5;
    g.draw();
  },gpu);
  const vs=await page.evaluate(()=>[...walkingCalls]);
  console.log('Versus',vs);
  assert.equal(vs.length,2);
  await checkRenderer();
  await page.goto(base+'originals/veilbreak/battle.html?fighterId=vb_morrow_6&costume=vb_morrow_6_retro&opponentId=vb_blind_ledger&stageId=vb_stage_dry_dock&mode=training',{waitUntil:'domcontentloaded'});
  await page.evaluate(gpu=>CQC_OPTIQUE_OPTIONS.set({accessories:true,materials:true,gpuMaterials:gpu}),gpu);
  await page.waitForFunction(()=>accessoryCalls.size>=2&&window.VeilbreakBattle?.snapshot()?.phase==='fight');
  await page.keyboard.down('d');
  await page.waitForFunction(()=>walkingCalls.has('oc__vb_morrow_6'));
  await page.keyboard.up('d');
  console.log('Veilbreak',await page.evaluate(()=>[...walkingCalls]));
  await checkRenderer();
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  server.close();
}
