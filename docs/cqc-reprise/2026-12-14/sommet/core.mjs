// TMPDIR=/dev/shm node docs/cqc-reprise/2026-12-14/sommet/core.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// Chromium on 935082f3. For each fighter, pin the list of choices, all other
// costume descriptors (including Original), both rest poses and their calibration.
const cases=[
  ['core__crying_wolf','mgs4-nextgen','007d1c7fe25a1dcf381d9c39187b2ba572b0913bd487d4dbb63bb40fdd2fedc0'],
  ['core__laughing_octopus','mgs4-nextgen','9611e4ce7dba964acb8526ab120e2bdad6790cd84729d320e1bd254c48beced3'],
  ['core__raging_raven','mgs4-nextgen','9cb4d26b3f4d67def7ef5ad682f146a503a0785db6483806944cbba133089a27'],
  ['core__screaming_mantis','mgs4-nextgen','b2718e610f3da98006f82447a16c517ef9c6ad6dbdeffcc85a0097635586abd3'],
  ['core__venus','oc-nextgen-collection','fea39812395b2e78d7f1182191eaa39921c04fb0d8be4a5776c778044d4a0e6d']
];
const before=process.argv.includes('--before');
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[],responses=new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',res=>{
    const file=new URL(res.url()).pathname.slice(1);
    if(file.endsWith('.png'))responses.set(file,res);
  });
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/core-v032.html',{waitUntil:'domcontentloaded',timeout:150000});
  const report=await page.evaluate(checkCore,{cases,before});
  for(const [file,digest] of Object.entries(report.assets)){
    const response=responses.get(file);
    assert.equal(response?.status(),200,file);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),digest,file);
  }
  const files=Object.keys(report.assets).length;
  delete report.assets;
  assert.deepEqual(errors,[]);
  assert.equal(report.rest,10);
  assert.equal(report.official,4);
  assert.equal(report.staticReloads,4);
  assert.deepEqual(report.reloadDispatch,{fighters:21,costumes:81});
  if(!before){
    assert.equal(report.actions,60);
    assert.equal(report.commands,130);
    assert.equal(report.cards,12);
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
  const report={roster:Object.keys(roster).length,rest:0,official:0,staticReloads:0,actions:0,commands:0,cards:0,assets:{},sizes:{}};
  // Observe getMove from the actual renderer to avoid reimplementing card and move resolution.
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
  function draw(actor,animKey,attack=null){
    const state={...actor,animKey,health:100,vigilance:100,attack};
    const label=[actor.id,actor.costume,'J'+(actor.slot+1),attack?.name||animKey,attack?.cardKey||''].join(' ');
    ctx.clearRect(0,0,canvas.width,canvas.height);calls=[];
    ctx.save();ctx.translate(center,floor);
    try{check(core.drawActor(ctx,state,0,{},hooks),'draw '+label);}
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
  for(const [uid,id,digest] of cases){
    const name=uid.slice(6),fighter=roster[name],entry=renderer.getEntry(uid,{costume:id});
    check(fighter&&core.uidFor(name)===uid&&entry,'missing Core fighter '+uid);
    const options=[...new Set(['original',...choices.availableFor(uid).map(x=>x.id)])].sort();
    check(options.includes(id),'outfit absent '+uid);
    const linked=options.filter(o=>o!==id).map(costume=>renderer.getEntry(uid,{costume})||null);
    const idle=[entry.actions.idle,entry.oppositeActions?.idle||null];
    const heights=idle.map(p=>p?.frames.map(f=>entry.sourceFrameHeights?.[f.file]||entry.baseFrameHeight||f.rect[3]));
    const baseline=[uid,id,options,linked,heights,entry.displayHeight,entry.facing,idle];
    check(await hash(new TextEncoder().encode(JSON.stringify(baseline)))===digest,'changed catalogue, calibration or idle '+uid);
    const sizes=report.sizes[name]=[],sides=[];
    const actors=[0,1].map(slot=>({...fighter,slot,facing:slot?-1:1}));
    core.applyActors({fighters:actors,options:{costumes:[id,id]}});
    for(const actor of actors){
      const {slot,facing}=actor;
      check(actor.costume===id,'Core fighter lost outfit '+uid);
      check(await renderer.whenReady(uid,{costume:id,action:'idle',face:facing}),'rest unavailable '+uid);
      if(!before&&slot===0)check(!renderer.status(uid,{costume:id}).ready,'portrait loaded the actions '+uid);
      const choice=await choices.select(slot,uid,id,{getFighter:()=>({...fighter,uid})});
      check(choice.committed&&renderer.status(uid,{costume:id}).ready,'selection '+uid);
      const stamp=draw(actor,'idle'),front=!slot||!idle[1];
      frame(stamp,idle[front?0:1].frames[0],front?facing:1);
      const v=bounds(stamp.label);
      sizes.push({idle:v.h,bottom:v.b});
      report.rest++;
      if(!before)await exercise({uid,id,actor,entry,sides,sizes,keys,v});
      check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore '+uid);
    }
    // A legacy static sheet may omit actionMap entirely. Reload used to throw
    // before the renderer could fall back to the authored directional frame.
    if(name==='crying_wolf'||name==='raging_raven'){
      const costume='retro',legacy=renderer.getEntry(uid,{costume});
      check(legacy?.coverage==='static-pose'&&!legacy.actionMap,'static reload fixture '+uid);
      check(await renderer.whenReady(uid,{costume}),'static reload readiness '+uid);
      for(const actor of actors){
        const state={...actor,costume};
        const move=hooks.getMove(state,actor.backSpecial);
        check(move.utility==='reload','reload command '+uid);
        const stamp=draw(state,'idle',{name:actor.backSpecial,t:move.startup});
        const direction=actor.facing===legacy.facing?legacy.actions:legacy.oppositeActions;
        frame(stamp,direction.idle.frames[0],1);
        bounds(stamp.label);
        report.staticReloads++;
      }
    }
    for(const costume of options.filter(o=>o.startsWith('official--'))){
      const official=renderer.getEntry(uid,{costume});
      check(await renderer.whenReady(uid,{costume}),'official load '+uid);
      for(const actor of actors){
        const stamp=draw({...actor,costume},'idle');
        const opposite=actor.facing!==official.facing&&official.oppositeActions;
        frame(stamp,(opposite||official.actions).idle.frames[0],opposite||actor.facing===official.facing?1:-1);
        bounds(stamp.label);report.official++;
      }
    }
  }
  report.reloadDispatch=checkReloadDispatch();
  return report;

  function checkReloadDispatch(){
    // Exercise Core up to the draw call for every registered costume lacking
    // actionMap. Pixel tests for both legacy and new sheets run above.
    const render=renderer.draw,fighters=new Set(),costumes=new Set();
    let request;
    renderer.draw=(_ctx,fighter)=>{request=fighter;return true;};
    try{
      for(const [id,f] of Object.entries(roster)){
        const uid='core__'+id;
        const actor={...f,slot:0,stance:f.initialStance,health:100,vigilance:100,facing:1,animKey:'idle'};
        const moves=[f.special,f.secondary,f.backSpecial,f.forwardSpecial,'super'].filter(Boolean);
        const reloads=moves.filter(name=>/reload|cylinder/i.test(hooks.getMove(actor,name)?.utility||''));
        if(!reloads.length)continue;
        for(const {id:costume} of choices.availableFor(uid)){
          const entry=renderer.getEntry(uid,{costume});
          if(costume==='original'||!entry||entry.actionMap)continue;
          for(const name of reloads){
            request=null;
            const state={...actor,costume,attack:{name,t:hooks.getMove(actor,name).startup}};
            const ok=core.drawActor(ctx,state,0,{},hooks);
            check(ok&&request?.uid===uid&&request.costume===costume,'lost reload '+uid+' '+costume+' '+name);
          }
          fighters.add(uid);
          costumes.add(uid+':'+costume);
        }
      }
    }finally{renderer.draw=render;}
    return {fighters:fighters.size,costumes:costumes.size};
  }

  async function exercise({uid,id,actor,entry,sides,sizes,keys,v}){
    const {slot,facing}=actor;
    const matches=CQC_SOMMET_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    const activeEntry=renderer.getPlayableEntry?.(uid,actor)||entry;
    check(matches.length===1&&activeEntry.coverage==='action-frames'&&activeEntry.archiveActionFrame,'sheet admission '+uid);
    if(id==='mgs4-nextgen')check(entry.coverage==='static-pose'&&activeEntry!==entry,'native entry replaced '+uid);
    check(activeEntry.displayHeight===entry.displayHeight,'changed display height '+uid);
    const {sheet,source,sourceSHA256,oppositeSource,oppositeSHA256}=matches[0];
    const front=entry.actions.idle.frames[0],back=entry.oppositeActions?.idle.frames[0];
    check(source===front.file&&sourceSHA256===front.sha256&&oppositeSource===back?.file&&
      oppositeSHA256===back?.sha256,'sheet attached to wrong idle '+uid);
    check(CQC_PASS19_COSTUMES.optionFor(uid,id)?.sprite===entry,'detached costume '+uid);
    check(renderer.retainFighters([{uid,costume:id}])===(back?3:2),'retained file count '+uid);
    const cells=sheet.cells,seen=new Set(),side={};
    function action(stamp,key){
      const {x,y,w,h,pivot}=cells[key];
      const selected=(slot&&activeEntry.oppositeActions||activeEntry.actions)[key].frames[0];
      if(back)check(!!selected.reflected===!!slot,'local reflection '+stamp.label);
      frame(stamp,{file:sheet.file,sha256:sheet.sha256,rect:[x,y,w,h],pivot},facing);
      check(stamp.width===sheet.width&&stamp.height===sheet.height,'sheet size '+stamp.label);
      check(Math.abs(stamp.h*sheet.standingHeight/h-entry.displayHeight)<.01,'standing scale '+stamp.label);
    }
    for(const [key,animKey] of Object.entries(keys)){
      const stamp=draw(actor,animKey,key==='attack'?{name:'light',t:2}:null);
      action(stamp,key);
      const {rgba,...box}=bounds(stamp.label);
      seen.add(await hash(rgba));
      check(Math.abs(box.b-(floor-1))<=2,'ground '+stamp.label+' '+box.b);
      side[key]=box;
      if(slot){
        const a=sides[0][key];
        check(Math.abs(a.l+box.r-(canvas.width-1))<=2&&Math.abs(a.r+box.l-(canvas.width-1))<=2&&
          Math.abs(a.t-box.t)<=2&&Math.abs(a.b-box.b)<=2,'reflection '+stamp.label);
      }
      report.actions++;
    }
    check(seen.size===6&&!seen.has(await hash(v.rgba)),'duplicate pose '+uid);
    sides.push(side);
    sizes[slot].heights=Object.values(side).map(box=>box.h);
    sizes[slot].bottoms=[...new Set(Object.values(side).map(box=>box.b))];

    // Core resolves command names and card effects separately from Versus slots.
    const commands=['light','medium','heavy','launcher','sweep','throw','airLight','airHeavy','super',
      actor.secondary,actor.backSpecial].map(name=>({name}));
    if(uid==='core__venus'){
      for(const cardKey of ['shuriken2','blade','precision','roll','guard','decoy']){
        commands.push({name:actor.special,cardKey});
      }
    }else commands.push({name:actor.special});
    for(const attack of commands){
      const state={...actor,attack};
      if(attack.cardKey){
        // Use a different card in hand to exercise the committed card after a draw.
        state.cards={hand:[attack.cardKey==='guard'?'blade':'guard'],selected:0};
      }
      const move=hooks.getMove(state,attack.name);
      check(Number.isFinite(move.startup),'unresolved move '+uid+' '+attack.name);
      if(attack.cardKey){
        check(move.acidCard===attack.cardKey,'wrong card '+attack.cardKey);
        report.cards++;
      }
      const expected=move.level==='low'||move.utility==='ghostRoll'?'crouch':
        move.utility&&move.utility!=='voice'?'guard':'attack';
      attack.t=move.startup;
      action(draw(state,'idle',attack),expected);
      report.commands++;
    }
    // Presentation must yield to a confirmed hit or K.-O. regardless of the active command.
    const active={name:actor.secondary,t:2};
    action(draw(actor,'hurt',active),'hit');
    action(draw(actor,'down',active),'ko');
  }
}
