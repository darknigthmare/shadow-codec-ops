// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/rituels/assemblages.mjs
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

const proof=JSON.parse(readFileSync(new URL('p38.json',import.meta.url)));
const sources=proof.appearances.filter(row=>['p38-machine','p38-body-and-platform','p38-variant-parts'].includes(row.decision));
const original=sources.filter(row=>row.id==='original');
assert.equal(original.length,24);
assert.equal(sources.length,26);
const root=new URL('../../../../public/cqc/',import.meta.url);
const hashes={};
for(const file of new Set(sources.flatMap(row=>row.pngs))){
  const pin=proof.files[file];
  const sha=createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex');
  assert.ok(pin.verified && pin.inP38 && pin.sha256===sha,file);
  hashes[file]=sha;
}
// Both retro outfits need their own atlas. A few parts such as the Mk. II's
// manipulator are explicitly retained, down to the exact source rectangle.
const contracts=JSON.parse(readFileSync(new URL('data/pass21-machine-costumes/source-contract-v2.json',root)));
for(const row of sources){
  if(row.id==='original'){
    row.views=row.rigs.map(id=>proof.rigFiles[id]);
    if(row.body)row.views.push(row.views[0]);
  }else{
    const variant=JSON.parse(readFileSync(new URL(row.currentMetadata,root)));
    const {cameras}=variant.option.machineParts;
    row.views=[-1,1].map(face=>cameras.find(c=>c.face===face).sources.map(source=>source.file));
    const contract=contracts.rows.find(c=>c.uid===row.uid);
    row.retained={};
    for(const camera of contract.sourceRigCameras){
      const {face,nativeMachineDefinition:rig,retainedParts,retainedVariants}=camera;
      const rects=[];
      for(const part of rig.parts){
        const whole=retainedParts.includes(part.id);
        if(whole)rects.push(part.rect);
        for(const variant of part.variants??[]){
          if(whole||retainedVariants.some(v=>v.partID===part.id&&v.when===variant.when))rects.push(variant.rect);
        }
      }
      if(rects.length){
        const [{file,sha256}]=rig.sources;
        assert.equal(hashes[file],sha256);
        row.retained[face]={sha256,rects:rects.map(String)};
      }
    }
  }
  for(const files of row.views)assert.ok(files.length&&files.every(file=>row.pngs.includes(file)),row.uid);
}
// The archive correctly excludes Fenrir from the 24 P38 originals.
// Check its later reviewed rig separately, then run the same canvas probes.
const fenrir=JSON.parse(readFileSync(new URL('../../2026-12-12/kinetics/archive/fenrir-runtime.json',import.meta.url)));
assert.equal(fenrir.uid,'pass19__fenrir_mgr');
assert.ok(fenrir.approved&&fenrir.ready&&fenrir.sourcePixelsChanged===false);
const excluded=proof.appearances.find(row=>row.uid===fenrir.uid&&row.id==='original');
assert.equal(excluded.decision,'later-machine-exclude');
assert.equal(fenrir.views.length,2);
const views=[-1,1].map(face=>{
  const camera=fenrir.views.find(view=>view.face===face);
  assert.equal(camera.id,fenrir.uid+(face===1?':right':':left'));
  assert.equal(camera.parts,18);
  return camera.sources.map(({file,sha256})=>{
    assert.equal(proof.files[file].inP38,false,file);
    assert.equal(proof.files[file].sha256,sha256,file);
    assert.equal(createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex'),sha256,file);
    hashes[file]=sha256;
    return file;
  });
});
assert.deepEqual([...new Set(views.flat())].sort(),[...excluded.pngs].sort());
sources.push({uid:fenrir.uid,id:'original',views});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disk-cache-size=1000000']
  });
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(!r.ok()&&r.url().includes('/assets/'))errors.push(r.url())});
  page.setDefaultTimeout(90000);
  await page.route('**/*',request=>request.request().url().startsWith(base)?request.continue():request.abort());
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn);
    // Machine textures are ImageBitmaps. Their source cannot be read via image.src.
    const decode=window.createImageBitmap.bind(window);
    const ids=new WeakMap();
    window.rigTexture=image=>ids.get(image);
    window.createImageBitmap=async (src,...rest)=>{
      const image=await decode(src,...rest);
      if(src instanceof Blob){
        const sum=await crypto.subtle.digest('SHA-256',await src.arrayBuffer());
        ids.set(image,Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join(''));
      }
      return image;
    };
  });
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus?.fighters&&window.CQC_RITUELS_MATCH&&
    window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const result=await page.evaluate(async({sources,hashes})=>{
    const R=CQC_RITUELS_MATCH,M=CQC_PASS18_MACHINES,V=__CQC055Versus;
    const types=['selection','retrait','intro','provocation','victoire','defaite','nul','ko','resultat','final'];
    const all=new Map(V.fighters.map(f=>[f.uid,f]));
    const report={originals:0,retros:0,gestures:0,frames:0,draws:0,fitted:0,pans:0,pilot:0,static:[],gaps:{},
      ankles:0,overlap:{near:1,far:1}};
    const check=(ok,...message)=>{if(!ok)throw Error(message.join(' '))};
    // Verify the active roster independently of the known P38 entries.
    const expected=new Set(sources.filter(row=>row.id==='original').map(row=>row.uid));
    for(const f of all.values())for(const face of [-1,1]){
      check(!!R.machinePose(f,face,'intro',0)===expected.has(f.uid),'Unexpected machine eligibility',f.uid,face);
    }
    const canvas=document.createElement('canvas');
    canvas.width=480;canvas.height=320;
    const c=canvas.getContext('2d',{willReadFrequently:true}),image=c.drawImage.bind(c);
    // Replay just the pilot and the support on distinct transparent layers at
    // native scale to measure any daylight at the point of contact.
    const layer=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=180;canvas.height=120;
      return canvas.getContext('2d',{willReadFrequently:true});
    };
    const pilot=layer(),deck=layer();
    const gap=()=>{
      const top=deck.getImageData(0,0,180,120).data,bottom=pilot.getImageData(0,0,180,120).data;
      let distance=Infinity;
      for(let x=0;x<180;x++){
        let edge=0,sole=119;
        while(edge<120&&top[(edge*180+x)*4+3]<128)edge++;
        while(sole>=0&&bottom[(sole*180+x)*4+3]<128)sole--;
        if(edge<120&&sole>=0)distance=Math.min(distance,edge-sole-1);
      }
      return distance;
    };
    // The right Gekko has an independently drawn second foot. Render each
    // adjoining piece in isolation, preserving the renderer's clipping and IK.
    const mask=layer(),ink=mask.drawImage.bind(mask);
    function ankle(f,x,y,scale,frame,side,shin,foot,key){
      const joint=art.find(item=>item.args[0]===foot);
      check(joint,'Missing ankle',key,side);
      const part=sourceX=>{
        mask.clearRect(0,0,180,120);
        mask.drawImage=(source,...args)=>{if(args[0]===sourceX)ink(source,...args)};
        mask.save();
        mask.translate(90,60);
        mask.scale(2,2);
        mask.translate(-joint.m[4],-joint.m[5]);
        playable.call(M,mask,f,x,y,1,scale,frame);
        mask.restore();
        return mask.getImageData(0,0,180,120).data;
      };
      const upper=part(shin),lower=part(foot);
      let best=0;
      for(let row=0;row<120;row++){
        let common=0,total=0;
        for(let col=0;col<180;col++){
          const i=(row*180+col)*4+3,a=upper[i]>=128,b=lower[i]>=128;
          if(a&&b)common++;
          if(a||b)total++;
        }
        if(total>=12)best=Math.max(best,common/total);
      }
      // The front leg rolls over the planted foot. The shared part of at
      // least one scanline must still cover a substantial fraction of it.
      check(best>(side==='far' ? .75 : .4),'Unseated ankle',key,side,best);
      report.ankles++;
      report.overlap[side]=Math.min(report.overlap[side],best);
    }
    let art=[],anchor=null,probe=null,person=null,masks=0;
    const clip=c.clip.bind(c),partsMasks=new WeakMap();
    c.clip=(...args)=>{masks++;clip(...args);};
    // Retain the real renderer, including all joints, clips and source rectangles.
    c.drawImage=(source,...args)=>{
      const bitmap=window.rigTexture(source);
      const path=source.currentSrc||source.src;
      if(!bitmap&&!path)throw Error('Untagged drawing '+source.constructor.name);
      const id=bitmap||new URL(path).pathname.slice(1);
      const {a,b,c:cy,d,e,f}=c.getTransform();
      art.push({id,args,m:[a,b,cy,d,e,f],opacity:c.globalAlpha,filter:c.filter});
      partsMasks.set(art.at(-1),masks);
      image(source,...args);
    };
    const S=CQC_COMBAT_SPRITES,drawSprite=S.draw;
    S.draw=function(ctx,f,x,y,face,scale,pose){
      if(ctx!==c||f.uid!=='core__cunningham')return drawSprite.apply(this,arguments);
      check(x===0&&y===0&&scale===1,'Displaced pilot');
      const {a,b,c:cy,d,e:tx,f:ty}=c.getTransform();
      if(probe){
        // Capture the board before the first mask. Repeat the actual pilot
        // draw on its own layer so the gap includes all masks and joints.
        deck.drawImage(canvas,probe.x-90,probe.y-60,180,120,0,0,180,120);
        pilot.save();
        pilot.setTransform(a,b,cy,d,90+tx-probe.x,60+ty-probe.y);
        pilot.globalAlpha=c.globalAlpha;
        check(drawSprite.call(this,pilot,f,x,y,face,scale,pose),'Missing pilot contact');
        pilot.restore();
      }
      const entry=S.getPlayableEntry(f.uid,f);
      const dir=entry.facing===face?entry:{...entry,actions:entry.oppositeActions};
      const {frame}=S.selectFrame(dir,pose),start=art.length;
      const ok=drawSprite.apply(this,arguments);
      const pieces=art.slice(start),count=pieces.length;
      check(count===1||(count>=2&&count<=16&&pose.ritual&&!pose.reducedMotion&&
        CQC_CADENCE.lookup(frame)),'Pilot pieces',count);
      for(const [i,piece] of pieces.entries()){
        check(piece.id===frame.file&&frame.rect.every((n,j)=>piece.args[j]===n),'Pilot source');
        if(i)check(partsMasks.get(piece)>partsMasks.get(pieces[i-1]),'Repeated whole pilot');
      }
      person={tx,ty,count};
      return ok;
    };
    const playable=M.drawPlayable;
    M.drawPlayable=function(ctx,f,x,y,face,scale,frame){
      if(ctx===c)anchor={x,y,face,scale,frame,travel:frame.machineMotion?.travelX};
      return playable.apply(this,arguments);
    };
    const pixels=()=>new Uint32Array(c.getImageData(0,0,canvas.width,canvas.height).data.buffer);
    for(const row of sources){
      const {uid,id}=row;
      const f={...all.get(uid),costume:id};
      const label=uid+'/'+id;
      check(all.has(uid)&&M.hasComposite(f),'Missing assembly',label);
      if(id==='original')report.originals++;
      else{
        check(CQC_PASS21_MACHINE_COSTUME_RUNTIME.has(f),'Missing retro assembly',label);
        report.retros++;
      }
      check(R.machinePose({...f,costume:'unknown-outfit'},1,'intro',0)===null,'Costume substitution',label);
      check(R.machinePose(f,0,'intro',0)===null,'Invalid direction',label);
      check(R.machinePose(f,1,'provocation',72)===null,'Unbounded taunt',label);
      check(R.machinePose(f,-1,'intro',-1)===null,'Negative age',label);
      for(const face of [-1,1]){
        const slot=face===1?0:1,actor={f,face,slot,x:slot?1040:240,y:0,vx:0};
        const ready=await M.whenReadyComposite(f,{face});
        check(ready&&M.ready(f,{face}),'Textures unavailable',label,face);
        const allowed=new Set(row.views[face===1?1:0].map(file=>hashes[file]));
        const retained=row.retained?.[face];
        const body=row.body?.find(file=>file.endsWith(face===1?'/right-v1.png':'/left-v1.png'));
        canvas.height=body?520:320;
        const world=M.motionContext(actor,1.12),initial=JSON.stringify(actor);
        const draw=(type,age,{reduced=false,fitted=false,dx=0,dy=0}={})=>{
          const key=label+' '+face+' '+type+' '+age;
          const x=240+dx,y=canvas.height-44+dy,scale=body?1:.5,frame=R.machinePose(f,face,type,age,reduced);
          art=[];anchor=null;person=null;
          probe=body&&!fitted?{x,y:y-M.accessoryHeight()*scale,scale}:null;
          if(probe){deck.clearRect(0,0,180,120);pilot.clearRect(0,0,180,120)}
          c.clearRect(0,0,canvas.width,canvas.height);
          const ok=fitted?R.drawMachineFitted(c,f,{x:40,y:22,width:400,height:276,padding:8},face,frame):
            R.drawActor(c,actor,x,y,scale,type,age,reduced);
          check(ok&&art.length>0,'Empty assembly',key);
          check(c.getTransform().isIdentity,'Leaked canvas transform',key);
          const parts=art.filter(item=>allowed.has(item.id));
          const kept=art.filter(item=>item.id===retained?.sha256&&retained.rects.includes(String(item.args.slice(0,4))));
          check(parts.length>0&&art.length===parts.length+kept.length+(person?.count||0),'Texture substitution',key,
            art.filter(item=>!parts.includes(item)&&!kept.includes(item)).map(o=>o.id+' '+o.args.slice(0,4)));
          if(body){
            check(person&&art.slice(-person.count).every(piece=>piece.id===body),
              'Wrong pilot or layer order',key,body);
            report.pilot++;
            if(!fitted){
              const {tx:px,ty:py}=person;
              check(Math.abs(px-x)<.01&&Math.abs(py-probe.y)<4*scale,'Detached pilot',key,px,py);
              const distance=gap();
              check(distance>=-10&&distance<=0,'Detached from footboard',key,distance);
              const limits=report.gaps[type]??=[Infinity,-Infinity];
              limits[0]=Math.min(limits[0],distance);limits[1]=Math.max(limits[1],distance);
            }
          }
          if(fitted)report.fitted++;
          else{
            check(anchor?.x===x&&anchor.y===y&&anchor.face===face&&anchor.scale===scale,'Anchor drift',key);
            check(anchor.travel===world?.travelX,'World travel changed',key);
            if(uid==='completion__gekko_mgs4'&&face===1){
              ankle(f,x,y,scale,anchor.frame,'far',429,689,key);
              ankle(f,x,y,scale,anchor.frame,'near',420,803,key);
            }
            report.draws++;
          }
          return art;
        };
        const before=draw('intro',35);
        const moved=draw('intro',35,{dx:19,dy:-7});
        check(before.length===moved.length&&before.every(({id,m},i)=>id===moved[i].id&&
          m.every((coord,n)=>Math.abs(moved[i].m[n]-coord-(n===4?19:n===5?-7:0))<.005)),'Pan drift',label,face);
        report.pans++;
        for(const type of types){
          const span=R.durations[type];
          let last=-1,held;
          for(let age=0;age<span;age++){
            const pose=R.machinePose(f,face,type,age),still=R.machinePose(f,face,type,age,true);
            check(pose&&Number.isFinite(pose.frame)&&pose.frame>last&&pose.time===pose.frame/60,
              'Machine clock',label,face,type,age);
            check(pose.phaseProgress>=0&&pose.phaseProgress<=1,'Motion phase',label,face,type,age);
            check(pose.cueLevel>=0&&pose.cueLevel<=1&&still?.cueLevel===0,'Motion intensity',label,face,type,age);
            check(pose.defeated===(R.beatAt(f,type,age).code==='k'),'Incorrect KO phase',label,face,type,age);
            check(still?.reducedMotion===true&&(!age||JSON.stringify(still)===held),'Reduced movement',label,face,type,age);
            last=pose.frame;
            if(!age)held=JSON.stringify(still);
            report.frames++;
          }
          // Compare the rig itself, independently of the decorative gesture effect.
          const states=new Set();
          for(const beat of R.beats(f,type))for(const age of [beat.start,Math.floor((beat.start+beat.end)/2),beat.end-1])
            states.add(JSON.stringify(draw(type,age)));
          if(states.size===1)report.static.push([uid,id,face,type]);
          draw(type,0,{reduced:true});
          const still=pixels();
          check(still.some(value=>value>>>24>100),'Invisible assembly',label,face,type);
          draw(type,span-1,{reduced:true});
          const end=pixels();
          check(still.every((value,i)=>value===end[i]),'Moving reduced pixels',label,face,type);
          if(['selection','resultat'].includes(type)){
            draw(type,Math.floor(span/2),{fitted:true});
            check(pixels().some(value=>value>>>24>100),'Invisible fitted preview',label,face,type);
          }
          report.gestures++;
        }
        check(initial===JSON.stringify(actor),'Altered fighter state',label,face);
      }
      // Empty only the renderer cache between tests, avoiding the normal 12 s retention interval.
      M.dispose();
    }
    S.draw=drawSprite;
    M.drawPlayable=playable;
    return report;
  },{sources,hashes});
  console.log(JSON.stringify(result));
  assert.equal(result.gestures,540);
  assert.equal(result.originals,25);
  assert.equal(result.retros,2);
  assert.equal(result.fitted,108);
  assert.equal(result.pans,54);
  assert.ok(result.pilot>0&&result.ankles>0);
  assert.deepEqual(result.static,[]);
  assert.deepEqual(errors,[]);
}finally{
  await browser?.close();
  server.close();
}
