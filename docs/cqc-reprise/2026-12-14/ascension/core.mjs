// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/ascension/core.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// On d9a49547, pin the choices, every other costume including Original,
// and both idle drawings and their calibration for the selected costumes.
const cases=[
  ['core__snake',[
    'mgs3-camo-barracuda','cyborg','mgs3-crocodile-cap','mgs3-us-ceremony-uniform',
    'zombie','mgs3-camo-ga-ko','mgs3-maintenance-uniform','official--naked-tiger-stripe',
    'mgs3-officer-raikov-mask','mgs3-officer-unmasked','mgs3-camo-olive-drab','official--prisoner-bandaged',
    'mgs3-scientist-uniform','mgs3-sneaking-suit-post-injury','mgs3-camo-snow','mgs3-camo-soviet-woodland',
    'furry','mgs3-tuxedo','metalgear','official--halo-equipment'
  ],'8a889b3d86b4c6de8938ebf022c06125a147aae4ad8c081cb12ee4432b9c6121'],
  ['core__ocelot_mgs2',[
    'survive','furry','metalgear'
  ],'a5dde4609471a3700908e0a699c2695510f46840b73d76df8944000e3c15e293'],
  ['core__armstrong',[
    'official--shirtless-nanomachines','official--senator-suit','oc-furry-archive','oc-metalgear-archive'
  ],'54d34c47a94221d50ee90d484d31f623b48aff480871961cb66c5fc17028c2fb'],
  ['core__vamp',[
    'cyborg','oc-furry-archive','oc-metalgear-archive'
  ],'4c1645746cfe695fb2124cf5c1c161b5ae1bcc1edabc82917a71a4aed235771e']
];
const before=process.argv.includes('--before');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-gpu','--disable-component-update','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[],responses=new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',res=>{
    const file=new URL(res.url()).pathname.slice(1);
    // With 74 PNGs the browser may evict the first response before the
    // last match. Keep only its hash as soon as the transfer completes.
    if(file.endsWith('.png')&&res.ok())responses.set(file,res.body()
      .then(bytes=>createHash('sha256').update(bytes).digest('hex'),err=>err.message));
  });
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/core-v032.html',{waitUntil:'domcontentloaded',timeout:150000});
  const report=await page.evaluate(checkCore,{cases,before});
  for(const [file,digest] of Object.entries(report.assets)){
    assert.equal(await responses.get(file),digest,file);
  }
  const files=Object.keys(report.assets).length;
  delete report.assets;
  assert.deepEqual(errors,[]);
  assert.equal(report.rest,60);
  assert.equal(files,before?44:74);
  if(!before){
    assert.equal(report.actions,360);
    assert.equal(report.distinct,420);
    assert.equal(report.commands,674);
    assert.equal(report.phases,2022);
    assert.equal(report.mirrors,4);
    assert.equal(report.cacheChecks,404);
  }
  console.log(JSON.stringify({browser:browser.version(),files,...report}));
}finally{
  await browser?.close();
  server.close();
}

async function checkCore({cases,before}){
  const roster=CQC.roster,renderer=CQC_COMBAT_SPRITES,choices=CQC_NATIVE_WARDROBE_UI.createSource();
  const core=CQC_PASS17_CORE_COSTUMES,drawActor=core.drawActor;
  const check=(ok,msg)=>{if(!ok)throw Error(msg);};
  const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
    .map(v=>v.toString(16).padStart(2,'0')).join('');
  const report={roster:Object.keys(roster).length,rest:0,actions:0,commands:0,phases:0,mirrors:0,cacheChecks:0,maxStatureDelta:0,assets:{},sizes:{}};
  const pixels=new Set(),outliers=[];
  // Observe getMove from the actual renderer to use the actual command definitions.
  let hooks;
  core.drawActor=function(...args){hooks=args[4];return drawActor.apply(this,args);};
  try{CQC.renderer.draw(CQC.match,{menu:true,reducedMotion:true});}
  finally{core.drawActor=drawActor;}
  check(hooks?.getMove,'Core move catalogue unavailable');
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=584;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),image=ctx.drawImage.bind(ctx);
  const center=480,floor=510;
  let calls=[];
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,w,h){
    const m=this.getTransform(),rect=[sx,sy,sw,sh];
    calls.push({file:new URL(img.src).pathname.slice(1),rect,dx,dy,w,h,m,width:img.naturalWidth,height:img.naturalHeight});
    return image(img,sx,sy,sw,sh,dx,dy,w,h);
  };
  function draw(actor,animKey,attack=null,state={}){
    const fighter={...actor,animKey,health:100,vigilance:100,attack};
    const label=[actor.id,actor.costume,'J'+(actor.slot+1),attack?.name||animKey,attack?.t??''].join(' ');
    ctx.clearRect(0,0,canvas.width,canvas.height);calls=[];
    ctx.save();ctx.translate(center,floor);
    try{check(core.drawActor(ctx,fighter,0,state,hooks),'draw '+label);}
    finally{ctx.restore();}
    check(calls.length===1,'missing or extra source '+label);
    const stamp=calls[0],{rect:[x,y,w,h],m}=stamp;
    check(x>=0&&y>=0&&x+w<=stamp.width&&y+h<=stamp.height,'source bounds '+label);
    check(m.d>0&&Math.abs(Math.abs(m.a)-m.d)<.0001&&m.b===0&&m.c===0,'direction '+label);
    check(Math.abs(stamp.w*h-stamp.h*w)<.01,'aspect '+label);
    return {...stamp,label};
  }
  function frame(stamp,ref,sign){
    const {file,rect,dx,dy,w,h,m,label}=stamp;
    check(file===ref.file&&rect.join()===ref.rect.join()&&Math.sign(m.a)===sign,'unexpected frame '+label+' '+file+' '+rect);
    check(Math.abs(m.e+m.a*(dx+w*ref.pivot[0])-center)<.01&&
      Math.abs(m.f+m.d*(dy+h*ref.pivot[1])-floor)<.01,'anchor '+label);
    report.assets[file]=ref.sha256;
  }
  function bounds(label){
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let l=canvas.width,t=canvas.height,r=-1,b=-1,area=0;
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]>=64){
      const x=(i>>2)%canvas.width,y=Math.floor((i>>2)/canvas.width);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);area++;
    }
    check(area>100&&l>0&&r<canvas.width-1&&t>0&&b<canvas.height-1,'empty or clipped '+label);
    return {l,r,t,b,h:b-t+1,rgba};
  }
  const keys={walk:'walkForward',guard:'guard',crouch:'crouch',attack:'idle',hit:'hurt',ko:'down'};
  async function measure(label){
    const {rgba,...box}=bounds(label);
    pixels.add(await hash(rgba));
    return box;
  }
  for(const [uid,invalid] of [['core__snake','zombie-archive'],['core__ocelot_mgs2','zombie'],['core__vamp','zombie'],['core__armstrong','zombie']]){
    check(CQC_COSTUMES_PASS17.normalize(uid,invalid)==='original','zombie alias '+uid);
  }
  for(const [uid,ids,digest] of cases){
    const name=uid.slice(6),fighter=roster[name];
    check(fighter&&core.uidFor(name)===uid,'missing Core fighter '+uid);
    const options=[...new Set(['original',...choices.availableFor(uid).map(x=>x.id)])].sort();
    const linked=options.filter(id=>!ids.includes(id)).map(costume=>renderer.getEntry(uid,{costume})||null);
    const rest=ids.map(costume=>{
      const e=renderer.getEntry(uid,{costume}),idle=[e.actions.idle,e.oppositeActions?.idle||null];
      return [costume,e.displayHeight,e.facing,e.mirror,idle,
        idle.map(p=>p?.frames.map(f=>e.sourceFrameHeights?.[f.file]||e.baseFrameHeight||f.rect[3]))];
    });
    const control=JSON.stringify([uid,options,linked,rest]);
    check(await hash(new TextEncoder().encode(control))===digest,'changed catalogue, calibration or idle '+uid);
    for(const id of ids){
      const entry=renderer.getEntry(uid,{costume:id});
      check(entry?.coverage==='static-pose'&&CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite===entry,'altered option '+uid+' '+id);
      check(options.includes(id),'unavailable '+uid+' '+id);
      const actors=[0,1].map(slot=>({...fighter,slot,facing:slot?-1:1}));
      core.applyActors({fighters:actors,options:{costumes:[id,id]}});
      const sides=[],sizes=report.sizes[uid+':'+id]=[];
      for(const actor of actors){
        const {slot,facing}=actor;
        check(actor.costume===id,'Core fighter lost outfit '+uid);
        check(await renderer.whenReady(uid,{costume:id,action:'idle',face:facing}),'rest unavailable '+uid);
        if(!before&&slot===0)check(!renderer.status(uid,{costume:id}).ready,'portrait loaded the actions '+uid+' '+id);
        const choice=await choices.select(slot,uid,id,{getFighter:()=>({...fighter,uid})});
        check(choice.committed&&renderer.status(uid,{costume:id}).ready,'selection '+uid+' '+id);
        const stamp=draw(actor,'idle'),back=slot&&entry.oppositeActions;
        frame(stamp,(back||entry.actions).idle.frames[0],back?1:facing);
        const v=await measure(stamp.label);
        sizes.push({idle:v.h,bottom:v.b});
        report.rest++;
        if(!before)await exercise({uid,id,actor,entry,sides,sizes});
        check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore '+uid);
      }
    }
    if(!before){
      // In a mirror match both slots can use different looks of one fighter.
      // Selecting the second must leave the first costume and gesture intact.
      const pair=ids.slice(0,2),fighters=pair.map((_,slot)=>({...fighter,slot,facing:slot?-1:1}));
      for(const [slot,id] of pair.entries()){
        const pick=await choices.select(slot,uid,id,{getFighter:()=>({...fighter,uid})});
        check(pick.committed,'mirror selection '+uid+' '+id);
      }
      const costumes=pair.map((_,slot)=>CQC_COSTUMES_PASS17.chosen(slot,uid));
      core.applyActors({fighters,options:{costumes}});
      for(const actor of fighters){
        const id=pair[actor.slot],row=CQC_ASCENSION_ACTIONS.find(r=>r.uid===uid&&r.id===id);
        check(actor.costume===id,'crossed slots '+uid);
        const stamp=draw(actor,'idle',{name:actor.special,t:4});
        check(stamp.file===row.sheet.file,'wrong mirror sheet '+stamp.label);
        check(CQC_COSTUMES_PASS17.select(actor.slot,uid,'original'),'mirror restore '+uid);
      }
      report.mirrors++;
    }
  }
  check(!outliers.length,'Height mismatches (rest, walk, guard) '+JSON.stringify(outliers));
  report.distinct=pixels.size;
  return report;

  async function exercise({uid,id,actor,entry,sides,sizes}){
    const {slot,facing}=actor,label=uid+' '+id;
    const matches=CQC_ASCENSION_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    const activeEntry=renderer.getPlayableEntry(uid,actor);
    check(matches.length===1&&activeEntry.coverage==='action-frames'&&activeEntry.archiveActionFrame,'sheet admission '+label);
    check(activeEntry!==entry&&activeEntry.displayHeight===entry.displayHeight,'changed entry '+label);
    if(slot===0){
      // After a valid lookup, a different costume of the same UID must still
      // be rejected even when it uses exactly the same original PNG.
      for(const other of CQC_ASCENSION_ACTIONS.filter(row=>row.uid===uid&&row.id!==id)){
        check(CQC_ZOMBIE_ARCHIVE.supplement(entry,other.id)===entry,'wrong cached outfit '+label+' '+other.id);
        report.cacheChecks++;
      }
      check(renderer.getPlayableEntry(uid,actor)===activeEntry,'lost cached entry '+label);
    }
    const {sheet,source,sourceRect,sourceSHA256,oppositeSource,oppositeSHA256,oppositeSourceRect}=matches[0];
    const front=entry.actions.idle.frames[0],back=entry.oppositeActions?.idle.frames[0];
    // A single PNG may hold two directional cells or multiple archive costumes.
    check(source===front.file&&sourceSHA256===front.sha256&&sourceRect.join()===front.rect.join(),'wrong atlas cell '+label);
    check(oppositeSource===back?.file&&oppositeSHA256===back?.sha256&&
      oppositeSourceRect?.join()===back?.rect.join(),'wrong native left '+label);
    const retained=new Set([source,back?.file,sheet.file].filter(Boolean));
    check(renderer.retainFighters([{uid,costume:id}])===retained.size,'retained files '+label);
    const worldHeight=CQC_PASS19_WORLD_SCALE.displayHeightFor(uid,id,'core',entry);
    const side={};
    function action(stamp,key){
      const {x,y,w,h,pivot}=sheet.cells[key];
      const selected=(slot&&activeEntry.oppositeActions||activeEntry.actions)[key].frames[0];
      if(back)check(!!selected.reflected===!!slot,'local reflection '+stamp.label);
      frame(stamp,{file:sheet.file,sha256:sheet.sha256,rect:[x,y,w,h],pivot},facing);
      check(stamp.width===sheet.width&&stamp.height===sheet.height,'sheet size '+stamp.label);
      check(Math.abs(stamp.m.d*stamp.h*sheet.standingHeight/h-worldHeight)<.01,'standing scale '+stamp.label);
    }
    for(const [key,animKey] of Object.entries(keys)){
      const stamp=draw(actor,animKey,key==='attack'?{name:'light',t:2}:null);
      action(stamp,key);
      const box=await measure(stamp.label);
      check(Math.abs(box.b-(floor-1))<=2,'ground '+stamp.label+' '+box.b);
      side[key]=box;
      if(slot){
        const a=sides[0][key];
        check(Math.abs(a.l+box.r-(canvas.width-1))<=2&&Math.abs(a.r+box.l-(canvas.width-1))<=2&&
          Math.abs(a.t-box.t)<=2&&Math.abs(a.b-box.b)<=2,'reflection '+stamp.label);
      }
      report.actions++;
    }
    // Walking may lower the head. For both faces the taller of walking and
    // guarding should stay aligned with the total visible standing height.
    const delta=Math.abs(Math.max(side.walk.h,side.guard.h)-sizes[slot].idle);
    if(delta>3)outliers.push([label,slot+1,sizes[slot].idle,side.walk.h,side.guard.h]);
    report.maxStatureDelta=Math.max(report.maxStatureDelta,delta);
    sides.push(side);
    sizes[slot].heights=Object.values(side).map(box=>box.h);
    sizes[slot].bottoms=[...new Set(Object.values(side).map(box=>box.b))];

    // Resolve the actual technique during startup, activity and recovery.
    // Core's retreat, repair and projectile specials can use different slots.
    const commands=['light','medium','heavy','launcher','sweep','throw','airLight','airHeavy','super',
      actor.special,actor.secondary,actor.backSpecial,actor.forwardSpecial].filter(Boolean);
    for(const name of commands){
      const move=hooks.getMove({...actor,attack:{name}},name);
      check([move.startup,move.active,move.recovery].every(n=>n>0),'unresolved move '+label+' '+name);
      const expected=move.level==='low'||move.utility==='nanoRepair'?'crouch':
        move.utility==='outerRetreat'?'walk':move.utility?'guard':'attack';
      for(const t of [0,move.startup,move.startup+move.active]){
        action(draw(actor,'idle',{name,t}),expected);
        report.phases++;
      }
      report.commands++;
    }
    const active={name:actor.secondary,t:2};
    action(draw(actor,'hurt',active),'hit');
    action(draw(actor,'down',active),'ko');
    const grapple={owner:slot,target:1-slot,t:12,impact:14,duration:35};
    action(draw(actor,'idle',null,{grapple}),'attack');
    action(draw(actor,'idle',null,{grapple:{...grapple,owner:1-slot,target:slot}}),'hit');
    action(draw(actor,'idle',null,{grapple:{...grapple,owner:1-slot,target:slot,t:15}}),'ko');
  }
}
