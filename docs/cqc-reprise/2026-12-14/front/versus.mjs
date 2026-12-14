// TMPDIR=/dev/shm CQC_FRONT_SHEET=/workspace/CQC-Front-Tenues-20261214.jpg node docs/cqc-reprise/2026-12-14/front/versus.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// Cells from the approved rest images, independently of the action catalogue.
// A shared PNG can hold several costumes or facings. Match each rectangle.
const appearances=[
  ["core__viper","cyborg",230,"assets/cyborg20-20261210/core__viper/right.png",[188,33,627,1463],"assets/cyborg20-20261210/core__viper/left.png",[127,20,560,1669]],
  ["core__viper","oc-furry-archive",230,"assets/wardrobe-archive/oc-037.png",[4,4,512,512]],
  ["core__viper","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-037.png",[520,4,512,512]],
  ["core__viper","zombie-archive",230,"assets/zombie-archive/p07.png",[677,1004,261,494]],
  ["core__mistral","official--two-arm-configuration",220,"assets/wardrobe-archive/complement-007.png",[504,4,411,932]],
  ["core__mistral","oc-survive-archive",220,"assets/wardrobe-archive/oc-034.png",[520,520,512,512]],
  ["core__mistral","oc-furry-archive",220,"assets/wardrobe-archive/oc-034.png",[4,520,512,512]],
  ["core__mistral","zombie-archive",220,"assets/zombie-archive/p03.png",[4,876,397,512]],
  ["core__ocelot","oc-furry-archive",230,"assets/wardrobe-archive/oc-059.png",[609,4,291,485]],
  ["core__ocelot","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-055.png",[905,991,598,488]],
  ["core__ocelot","oc-retro-archive",230,"assets/wardrobe-archive/oc-071.png",[621,4,225,464]],
  ["core__ocelot","zombie-archive",230,"assets/zombie-archive/p10.png",[4,4,230,486]],
  ["core__ocelot_mgsv","zombie",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--zombie.png",[66,4,471,1014],"assets/lot4-20261203/original-c/core__ocelot_mgsv--zombie.png",[986,5,490,1013]],
  ["core__ocelot_mgsv","retro",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--retro.png",[113,17,406,856],"assets/lot4-20261203/original-c/core__ocelot_mgsv--retro-left.png",[1228,17,429,855]],
  ["core__ocelot_mgsv","furry",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--furry.png",[353,1,356,722],"assets/lot4-20261203/original-c/core__ocelot_mgsv--furry.png",[1464,2,354,721]],
  ["core__ocelot_mgsv","metalgear",230,"assets/lot4-20261203/original-c/core__ocelot_mgsv--metalgear.png",[101,53,577,781],"assets/lot4-20261203/original-c/core__ocelot_mgsv--metalgear.png",[1097,53,577,781]],
  ["core__end","cyborg",230,"assets/cyborg20-20261210/core__end/right.png",[18,10,979,1514],"assets/cyborg20-20261210/core__end/left.png",[28,21,946,1500]],
  ["core__end","oc-survive-archive",230,"assets/wardrobe-archive/oc-019.png",[4,4,486,824]],
  ["core__end","oc-furry-archive",230,"assets/wardrobe-archive/oc-019.png",[494,4,510,823]],
  ["core__end","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-018.png",[4,4,500,859]],
  ["core__volgin","cyborg",235,"assets/cyborg20-20261210/core__volgin/right.png",[128,65,721,1424],"assets/cyborg20-20261210/core__volgin/left.png",[156,44,722,1462]],
  ["core__volgin","oc-survive-archive",235,"assets/wardrobe-archive/oc-008.png",[520,4,512,1024]],
  ["core__volgin","oc-furry-archive",235,"assets/wardrobe-archive/oc-008.png",[4,4,512,1024]],
  ["core__volgin","oc-metalgear-archive",235,"assets/wardrobe-archive/oc-005.png",[4,4,1254,1254]],
  ["core__kaz_pw","dite-archive",220,"assets/dite-archive/p01.png",[1020,4,257,499]],
  ["core__kaz_pw","oc-furry-archive",220,"assets/wardrobe-archive/oc-033.png",[4,1036,512,512]],
  ["core__kaz_pw","official--swimsuit",220,"assets/wardrobe-archive/complement-007.png",[919,4,423,930]],
  ["core__kaz_pw","oc-metalgear-archive",220,"assets/wardrobe-archive/oc-033.png",[520,1036,512,512]],
  ["core__kaz_pw","zombie-archive",220,"assets/zombie-archive/p05.png",[320,1020,221,501]],
  ["core__liquid","metalgear",230,"assets/lot4-20261203/original-b/core__liquid--metalgear.png",[36,56,651,905],"assets/lot4-20261203/original-b/core__liquid--metalgear-left.png",[850,52,645,910]],
  ["core__liquid","survive",230,"assets/lot4-20261203/original-b/core__liquid--survive.png",[109,4,476,1014],"assets/lot4-20261203/original-b/core__liquid--survive-left.png",[921,5,509,1013]],
  ["core__liquid","zombie",230,"assets/lot4-20261203/original-b/core__liquid--zombie.png",[21,6,611,1010],"assets/lot4-20261203/original-b/core__liquid--zombie.png",[898,6,608,1010]],
  ["core__liquid","official--manteau-ouvert",230,"assets/wardrobe-archive/of-015.png",[4,4,568,1378]],
  ["core__liquid","furry",230,"assets/lot4-20261203/original-b/core__liquid--furry.png",[16,5,687,1014],"assets/lot4-20261203/original-b/core__liquid--furry-left.png",[811,11,708,1003]],
  ["core__meryl_mgs4","survive",230,"assets/missing-20261203/original-a/core__meryl_mgs4--survive.png",[200,8,506,1002],"assets/missing-20261203/original-a/core__meryl_mgs4--survive-left.png",[828,8,513,999]],
  ["core__meryl_mgs4","official--wedding-dress",230,"assets/wardrobe-archive/of-030.png",[4,4,1085,1012]],
  ["core__meryl_mgs4","retro",230,"assets/lot4-20261203/original-a/core__meryl_mgs4--retro.png",[209,14,387,986],"assets/lot4-20261203/original-a/core__meryl_mgs4--retro-left.png",[937,14,390,987]],
  ["core__meryl_mgs4","furry",230,"assets/missing-20261203/original-a/core__meryl_mgs4--furry.png",[37,4,621,1013],"assets/missing-20261203/original-a/core__meryl_mgs4--furry-left.png",[861,4,639,1012]],
  ["core__meryl_mgs4","metalgear",230,"assets/missing-20261203/original-a/core__meryl_mgs4--metalgear.png",[77,28,562,976],"assets/missing-20261203/original-a/core__meryl_mgs4--metalgear-left.png",[901,29,551,973]],
  ["core__teliko","official--link-battle-red-camo",230,"assets/wardrobe-archive/of-021.png",[1095,4,445,1212]],
  ["core__teliko","oc-furry-archive",230,"assets/wardrobe-archive/oc-010.png",[4,4,437,986]],
  ["core__teliko","oc-metalgear-archive",230,"assets/wardrobe-archive/oc-010.png",[445,4,562,985]],
  ["core__teliko","official--original-archives",230,"assets/wardrobe-archive/portraits-001.png",[4,4,561,1519]],
  ["core__teliko","zombie-archive",230,"assets/zombie-archive/p02.png",[386,4,329,956]],
  ["core__boss","cyborg",220,"assets/lot4-20261203/original-b/core__boss--cyborg.png",[81,7,570,999],"assets/lot4-20261203/original-b/core__boss--cyborg-left.png",[887,9,573,996]],
  ["core__boss","zombie",220,"assets/lot4-20261203/original-b/core__boss--zombie.png",[87,9,584,1004],"assets/lot4-20261203/original-b/core__boss--zombie-left.png",[856,9,610,1004]],
  ["core__boss","survive",220,"assets/lot4-20261203/original-b/core__boss--survive.png",[185,3,559,884],"assets/lot4-20261203/original-b/core__boss--survive-left.png",[1038,6,562,876]],
  ["core__boss","mgs3-boss-poncho-rokovoj",220,"assets/missing-20261203/official-a/boss-poncho-rokovoj.png",[238,15,495,857],"assets/missing-20261203/official-a/boss-poncho-rokovoj-left.png",[1041,15,502,858]],
  ["core__boss","furry",220,"assets/lot4-20261203/original-b/core__boss--furry.png",[19,13,689,993],"assets/lot4-20261203/original-b/core__boss--furry-left.png",[825,16,695,988]]
];
const output=process.env.CQC_FRONT_SHEET;
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||
    (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
    args:['--disable-component-update','--disable-gpu','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(150000);
  const errors=[],received=new Map();
  const wanted=new Set(appearances.flatMap((r,n)=>[r[3],r[5],
    'assets/wardrobe-archive/releve-actions-'+String(n+99).padStart(3,'0')+'.png'].filter(Boolean)));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{
    const file=new URL(response.url()).pathname.slice(1);
    if(!wanted.has(file)||received.has(file))return;
    // Hash at response time. Long runs evict the first PNGs from the browser buffer.
    received.set(file,response.body().then(bytes=>createHash('sha256').update(bytes).digest('hex'),
      error=>String(error)));
  });
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base+'modules/unified-versus-v055.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const report=await page.evaluate(review,appearances);
  for(const [file,hash] of Object.entries(report.assets)){
    const response=received.get(file);
    assert.ok(response,'Image non chargée '+file);
    assert.equal(await response,hash,file);
  }
  assert.equal(Object.keys(report.assets).length,107);
  assert.equal(report.restCells,69);
  assert.equal(report.distinct,343);
  assert.equal(report.bindings,980);
  assert.equal(report.sides,98);
  assert.equal(report.previews,98);
  assert.equal(report.rejected,69);
  assert.equal(report.coldFrames,98);
  assert.equal(report.cacheMismatches,172);
  if(output){
    await page.setViewportSize({width:2064,height:3868});
    await page.evaluate(showcase,{appearances,sizes:report.sizes});
    await page.locator('#front').screenshot({path:output,type:'jpeg',quality:91});
  }
  assert.deepEqual(errors,[]);
  const heights=report.sizes.map(([p])=>report.actions.map(k=>p[k].height));
  console.log(JSON.stringify({browser:browser.version(),...report,sizes:heights,assets:Object.keys(report.assets).length}));
}finally{
  await browser?.close();
  server.close();
}

async function review(appearances){
  // On the same opening, the instructor only gains a bonus for the
  // precision action of his plan. The End settles into his low watch.
  const {fighters,engine}=__CQC055Versus;
  function decision(uid,beat,frames){
    const fighter=key=>fighters.find(f=>f.uid===key);
    const s=engine.create(fighter(uid),fighter('core__boss'),{mode:'cpu',seed:123,rounds:1,skipIntro:true});
    const p=s.a;
    p.ai=true;
    p.stats.starts=beat;
    p.x=450;s.b.x=750;
    p.cpuWait=-1;
    p.still=frames;
    p.steady=frames>=36;
    return engine.cpu(s,p,s.b);
  }
  const instructor='core__ocelot_mgsv';
  if(decision(instructor,1,0).slot!=='specialDown')throw Error('Unnecessary wait');
  for(const uid of [instructor,'core__end']){
    const beat=uid===instructor?3:1;
    const wait=decision(uid,beat,35);
    if(wait.slot||wait.left||wait.right||(uid==='core__end'&&!wait.down))throw Error('Premature move '+uid);
    if(decision(uid,beat,36).slot!=='special')throw Error('Lost window '+uid);
  }
  const renderer=CQC_COMBAT_SPRITES,wardrobe=CQC_NATIVE_WARDROBE_UI.createSource();
  const actions=['idle','walk','guard','crouch','attack','hit','ko'];
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=576;
  const floor=500,x=canvas.width/2,ctx=canvas.getContext('2d',{willReadFrequently:true});
  const nativeDraw=ctx.drawImage.bind(ctx),hashes=new Set(),rests=new Set(),sizes=[],assets={};
  let stamps=[],bindings=0,sides=0,previews=0,rejected=0,coldFrames=0,cacheMismatches=0;
  const silhouettes=new Map();
  // Inspect what the game actually paints, including any unwanted extra layer.
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,dw,dh){
    stamps.push({file:new URL(img.src).pathname.slice(1),width:img.naturalWidth,height:img.naturalHeight,
      rect:[sx,sy,sw,sh],dx,dy,dw,dh,matrix:this.getTransform(),smooth:this.imageSmoothingEnabled});
    return nativeDraw(img,sx,sy,sw,sh,dx,dy,dw,dh);
  };
  function measure(pixels){
    let l=canvas.width,t=canvas.height,r=-1,b=-1,area=0;
    for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]<64)continue;
      const index=i>>2,u=index%canvas.width,v=Math.floor(index/canvas.width);
      l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);area++;
    }
    return {l:l-x,r:r-x,t:t-floor,b:b-floor,height:b-t+1,width:r-l+1,area};
  }
  // Independent expectation from the public command definitions, not the sprite map.
  function command({kind,level,name,tag}){
    if(tag==='wire')return 'attack';
    if(['drone','mine','stealth'].includes(tag)||name==='Réserve de dispositifs')return 'crouch';
    if(level==='low'||tag==='explosive'||tag==='emp'||kind==='heal')return 'crouch';
    if(kind==='mobility')return 'walk';
    if(['recover','buff','reload','parry','mark'].includes(kind))return 'guard';
    if(['melee','projectile'].includes(kind))return 'attack';
    throw Error('Commande inconnue '+name);
  }
  if(CQC_FRONT_ACTIONS.length!==appearances.length)throw Error('Nombre de tenues');
  for(const [n,[uid,id,stature,right,rightRect,left,leftRect]] of appearances.entries()){
    const check=(ok,msg)=>{if(!ok)throw Error([uid,id,msg].join(' / '))};
    const links=CQC_FRONT_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,sourceRect,oppositeSource,oppositeSHA256,oppositeSourceRect,sheet}=links[0];
    check(source===right&&oppositeSource===left,'idle files');
    check(sourceRect?.join()===rightRect.join()&&oppositeSourceRect?.join()===leftRect?.join(),'idle cells');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-'+String(n+99).padStart(3,'0')+'.png','sheet number');
    assets[source]=sourceSHA256;assets[sheet.file]=sheet.sha256;
    if(left)assets[left]=oppositeSHA256;
    const fighter=__CQC055Versus.fighters.find(f=>f.uid===uid);
    check(fighter&&wardrobe.availableFor(uid).filter(o=>o.id===id).length===1,'selectable');
    const base=renderer.getEntry(uid,{costume:id}),entry=renderer.getPlayableEntry(uid,{costume:id});
    check(entry?.coverage==='action-frames'&&entry.facing===1,'right-facing sheet');
    check(base!==entry&&base.coverage==='static-pose'&&Object.keys(base.actions).length===1,'native record overwritten');
    check(base.displayHeight===stature&&entry.displayHeight===stature,'changed size');
    if(!left)check(base===CQC_ZOMBIE_ARCHIVE.optionFor(uid,id)?.sprite,'detached archive');
    check(!renderer.status(uid,{costume:id}).ready,'sheet decoded before first portrait');
    // A shifted cell on an otherwise matching PNG must keep its static pose.
    for(const channel of left?['actions','oppositeActions']:['actions']){
      const altered=structuredClone(base);
      altered[channel].idle.frames[0].rect[0]++;
      check(CQC_ZOMBIE_ARCHIVE.supplement(altered,id)===altered,'admitted wrong '+channel);
      rejected++;
    }
    // An already cached sprite may never provide the actions for another
    // outfit from the same operator, including ones sharing a source atlas.
    for(const [sameUid,otherId] of appearances){
      if(sameUid!==uid||otherId===id)continue;
      check(CQC_ZOMBIE_ARCHIVE.supplement(base,otherId)===base,'incorrect cache hit '+otherId);
      check(renderer.getPlayableEntry(uid,{costume:id})===entry,'cache lost on miss');
      cacheMismatches++;
    }
    const sources=new Set([right,left,sheet.file].filter(Boolean));
    check(renderer.retainFighters([{uid,costume:id}])===sources.size,'retained files');
    const rest=entry.actions.idle.frames[0],reverse=entry.oppositeActions?.idle?.frames[0];
    check(rest.file===right&&rest.sha256===sourceSHA256&&rest.rect.join()===rightRect.join(),'J1 rest');
    rests.add(right+':'+rightRect);
    if(left){
      check(reverse?.file===left&&reverse.sha256===oppositeSHA256&&reverse.rect.join()===leftRect.join(),'J2 independent rest');
      rests.add(left+':'+leftRect);
    }
    // The first paint must work from the rest files alone, before preparing a match.
    for(const face of [1,-1]){
      check(await renderer.whenReady(uid,{costume:id,action:'idle',face}),'idle decode');
      const frame=face===-1&&left?reverse:rest;
      stamps=[];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(renderer.draw(ctx,{...fighter,costume:id},x,floor,face,1,{time:0}),'first frame');
      const stamp=stamps[0];
      check(stamps.length===1&&stamp.file===frame.file&&stamp.rect.join()===frame.rect.join(),'wrong first frame');
      check(Math.sign(stamp.matrix.a)===(left?1:face),'first frame direction');
      coldFrames++;
    }
    check(!renderer.status(uid,{costume:id}).ready,'portrait loaded actions prematurely');
    const commands=Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
      moveSlot,expected:command(m),attack:true,animationActive:true,attackPhase:'active',phaseProgress:.5,
      moveKind:m.kind,moveTag:m.tag,walk:m.kind==='mobility',crouch:!!m.lowProfile,guard:m.kind==='parry'
    }));
    check(commands.length===10,'command count');
    const pair=[];
    for(const slot of [0,1]){
      const face=slot?-1:1,bounds={};
      const pick=await wardrobe.select(slot,uid,id,{getFighter:()=>fighter});
      check(pick.committed,'selection J'+(slot+1)+' '+pick.reason);
      // Switch several outfits of the same incarnation without clearing the other side.
      const other=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,1-slot);
      const prior=appearances[n-1],expected=slot?id:prior?.[0]===uid?prior[1]:'original';
      check((other.costume||'original')===expected,'selection leaked to opponent');
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
      check((actor.costume||'original')===id&&renderer.status(uid,actor).ready,'selected asset ready');
      check(!CQC_PASS18_MACHINES.hasComposite(actor),'pose hidden by machine');
      // Verify the actual wardrobe portrait and its shared body axis before combat.
      const box={x:260,y:30,width:440,height:508,padding:20},geometry=renderer.previewGeometry(actor,box,face);
      const idleFrame=slot&&left?reverse:rest;
      stamps=[];
      ctx.clearRect(0,0,canvas.width,canvas.height);
      check(wardrobe.drawPreview(ctx,actor,box,face,{time:0}),'preview unavailable');
      const preview=stamps[0];
      check(stamps.length===1&&preview.file===idleFrame.file&&preview.rect.join()===idleFrame.rect.join(),'wrong preview');
      check(Math.sign(preview.matrix.a)===(slot&&left?1:face),'preview direction');
      const axis=preview.matrix.e+preview.matrix.a*(preview.dx+geometry.datum.sourceX*preview.dw/preview.rect[2]);
      check(Math.abs(axis-x)<.01,'preview off axis');
      const sameStature=id.includes('metalgear')?uid+':'+id:uid;
      check(geometry.statureUID===sameStature,'preview class');
      const body=silhouettes.get(sameStature);
      if(body)check(Math.abs(body.standingHeight-geometry.standingHeight)<.01&&Math.abs(body.floor-geometry.floor)<.01,'preview size');
      silhouettes.set(geometry.statureUID,geometry);previews++;
      for(const pose of [...actions.map(key=>({[key]:true})),...commands]){
        const key=pose.moveSlot||Object.keys(pose)[0],label='J'+(slot+1)+' '+key;
        const action=pose.expected||key,idle=action==='idle',independent=idle&&slot===1&&!!left;
        const cell=idle?(independent?reverse:rest):sheet.cells[action];
        const file=idle?cell.file:sheet.file;
        const rect=idle?cell.rect:[cell.x,cell.y,cell.w,cell.h];
        const frame=CQC_ZOMBIE_ARCHIVE.frameForAction(uid,id,key,face);
        check(frame?.file===file&&frame.rect.join()===rect.join(),'frameForAction '+label);
        stamps=[];
        ctx.clearRect(0,0,canvas.width,canvas.height);
        check(renderer.draw(ctx,actor,x,floor,face,1,pose),'draw '+label);
        const s=stamps[0];
        check(stamps.length===1&&s.file===file&&s.rect.join()===rect.join(),label+' expected '+action+' got '+s?.file+' '+s?.rect);
        check(s.smooth===(entry.renderStyle!=='pixel'),'texture smoothing '+label);
        check(rect[0]>=0&&rect[1]>=0&&rect[0]+rect[2]<=s.width&&rect[1]+rect[3]<=s.height,'out of image '+label);
        if(!idle){
          check(s.width===sheet.width&&s.height===sheet.height,'sheet dimensions '+label);
          const posed=(slot&&left?entry.oppositeActions:entry.actions)[action].frames[0];
          check(!!posed.reflected===!!(slot&&left),'reflection flag '+label);
        }
        const {a,b,c,d,e,f}=s.matrix;
        const anchorX=e+a*(s.dx+s.dw*cell.pivot[0]),anchorY=f+d*(s.dy+s.dh*cell.pivot[1]);
        check(Math.sign(a)===(independent?1:face)&&d>0&&Math.abs(Math.abs(a)-d)<1e-5&&b===0&&c===0,'direction '+label);
        check(Math.abs(anchorX-x)<.01&&Math.abs(anchorY-floor)<.01,'pivot '+label);
        const reference=idle?(entry.sourceFrameHeights?.[file]||entry.baseFrameHeight):sheet.standingHeight;
        check(Math.abs(s.dh*reference/rect[3]-entry.displayHeight)<.01&&
          Math.abs(s.dw*rect[3]-s.dh*rect[2])<.01,'proportions '+label);
        if(pose.moveSlot){bindings++;continue;}
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const v=bounds[key]=measure(pixels);
        check(v.area>100&&v.l+x>0&&v.r+x<canvas.width-1&&v.t+floor>0&&v.b+floor<canvas.height-1,'clipping '+label);
        check(Math.abs(v.b+1)<=2,'floor '+label+' '+v.b);
        if(!slot){
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join();
          check(!hashes.has(hash),'duplicate '+label);
          hashes.add(hash);
        }
      }
      // Compare like-for-like silhouettes. A hat or a sensor can protrude
      // beyond the body reference, both at rest and on the first step.
      const {walk,guard,idle,crouch,ko}=bounds;
      check(Math.abs(Math.max(walk.height,guard.height)-idle.height)<=3,'stature '+[walk.height,guard.height,idle.height]);
      check(crouch.height<Math.max(walk.height,guard.height),'crouch '+crouch.height);
      check(ko.height<Math.max(walk.height,guard.height),'fall '+ko.height);
      pair.push(bounds);sides++;
    }
    if(appearances[n+1]?.[0]!==uid){
      for(const slot of [0,1])check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore');
    }
    for(const key of actions){
      if(key==='idle'&&left)continue;
      const a=pair[0][key],b=pair[1][key];
      check(Math.abs(a.l+b.r+1)<=2&&Math.abs(a.r+b.l+1)<=2&&
        Math.abs(a.t-b.t)<=2&&Math.abs(a.b-b.b)<=2,'mirror '+key);
    }
    sizes.push(pair);
  }
  return {assets,restCells:rests.size,distinct:hashes.size,bindings,sides,previews,rejected,coldFrames,cacheMismatches,actions,sizes};
}


// Compose every row on the actual stage, using identical zoom for every outfit.
async function showcase({appearances,sizes}){
  const scenes=CQC_STAGE_LAYERS,sprites=CQC_COMBAT_SPRITES;
  const groups=[
    ['VIPER', 'Ghost Babel', 'Galuade', 'p18_ghost_galuade_hangar_gander', '#9ed0ca', [
      ['Châssis', 'walk', 1], ['Furry', 'guard', 1], ['Metal Gear', 'attack', -1], ['Zombie', 'crouch', -1]]],
    ['MISTRAL', 'Rising', 'Abkhazie', 'p18_mgr_abkhazie_installation_industrielle', '#ceb2e4', [
      ['Deux bras', 'guard', 1], ['Dité', 'attack', 1], ['Furry', 'crouch', -1], ['Zombie', 'guard', -1]]],
    ['OCELOT', 'Solid 3', 'Bolshaya Past', 'p18_mgs3_bolshaya_past_crevasse', '#d6c685', [
      ['Furry', 'attack', 1], ['Metal Gear', 'crouch', 1], ['Rétro', 'guard', -1], ['Zombie', 'walk', -1]]],
    ['OCELOT', 'Solid V', 'Mother Base', 'mother_base_platform', '#96d2ed', [
      ['Zombie', 'crouch', 1], ['Rétro', 'guard', 1], ['Furry', 'walk', -1], ['Metal Gear', 'guard', -1]]],
    ['THE END', 'Solid 3', 'Sokrovenno', 'sokrovenno', '#9ed0ca', [
      ['Châssis', 'guard', 1], ['Dité', 'walk', 1], ['Furry', 'guard', -1], ['Metal Gear', 'attack', -1]]],
    ['VOLGIN', 'Solid 3', 'Groznyj Grad', 'p18_mgs3_groznyj_grad_aire_de_combat_volgin', '#ceb2e4', [
      ['Châssis', 'walk', 1], ['Dité', 'guard', 1], ['Furry', 'attack', -1], ['Metal Gear', 'crouch', -1]]],
    ['KAZ', 'Peace Walker', 'Mother Base', 'mother_base', '#d6c685', [
      ['Dité', 'guard', 1], ['Furry', 'attack', 1], ['Maillot', 'crouch', -1], ['Metal Gear', 'guard', -1], ['Zombie', 'walk', -1]]],
    ['LIQUID', 'Solid 1', 'Sommet de REX', 'p18_mgs1_sommet_de_metal_gear_rex', '#96d2ed', [
      ['Metal Gear', 'attack', 1], ['Dité', 'crouch', 1], ['Zombie', 'guard', -1], ['Manteau ouvert', 'walk', -1], ['Furry', 'guard', -1]]],
    ['MERYL', 'Solid 4', 'Rat Patrol', 'p18_mgs4_rat_patrol_cour_exercice', '#9ed0ca', [
      ['Dité', 'crouch', 1], ['Robe de mariée', 'guard', 1], ['Rétro', 'walk', -1], ['Furry', 'guard', -1], ['Metal Gear', 'attack', -1]]],
    ['TELIKO', 'Ac!d', 'Lobito', 'p18_acid_lobito_passerelle', '#ceb2e4', [
      ['Link Battle', 'guard', 1], ['Furry', 'walk', 1], ['Metal Gear', 'guard', -1], ['Original · archives', 'attack', -1], ['Zombie', 'crouch', -1]]],
    ['THE BOSS', 'Solid 3', 'Rokovoj Bereg', 'flower_field', '#d6c685', [
      ['Châssis', 'walk', 1], ['Zombie', 'guard', 1], ['Dité', 'attack', -1], ['Poncho', 'crouch', -1], ['Furry', 'guard', -1]]]
  ];
  const board=document.createElement('canvas');
  board.id='front';board.width=2064;board.height=3868;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:2064px;height:3868px;z-index:2147483647';
  const c=board.getContext('2d');
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(label,x,y,font,ink,align='left')=>{
    c.fillStyle=ink;c.font=font;c.textAlign=align;
    c.fillText(label,x,y);
  };
  box(0,0,board.width,board.height,'#081411');
  text('CQC',24,65,'900 46px sans-serif','#f1edd8');
  text('VERSUS',140,65,'900 46px sans-serif','#99d6b5');
  text('LES TENUES EN COMBAT',2040,61,'bold 25px monospace','#c6dbcc','right');
  const w=1784,h=272,x=256,zoom=w/1280,ground=scenes.coordinates.ground;
  let offset=0;
  for(const [i,[name,episode,place,stage,accent,poses]] of groups.entries()){
    const top=96+342*i,floor=top+h-19,stride=w/poses.length;
    const row=poses.map(([label,action,face],j)=>{
      const [uid,id]=appearances[offset+j],box=sizes[offset+j][face===1?0:1][action];
      const f=__CQC055Versus.fighters.find(fighter=>fighter.uid===uid);
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,face===1?0:1,id);
      if(actor.costume!==id)throw Error('Tenue '+uid+' / '+id);
      return {label,action,face,actor,box,center:x+stride*(j+.5)};
    });
    const scale=Math.min(1.04,...row.flatMap(({box})=>[(stride-30)/box.width,(h-34)/box.height]));
    const opts={camera:0,time:3,zoom:1,motion:true,preview:false};
    await scenes.preload(stage);
    box(24,top,2016,h+56,'#142723');
    box(24,top,5,h+56,accent);
    text('METAL GEAR',47,top+96,'bold 17px monospace',accent);
    text(episode.toUpperCase(),47,top+123,'bold 21px monospace',accent);
    text(name,47,top+178,'bold 25px sans-serif','#f4f5eb');
    box(47,top+206,170,1,'#48635b');
    text(place,47,top+239,'18px sans-serif','#b9d4c6');
    const layer=draw=>{
      c.save();c.translate(x,floor-zoom*ground);c.scale(zoom,zoom);
      if(!draw.call(scenes,c,stage,opts))throw Error('Décor '+stage);
      c.restore();
    };
    c.save();c.beginPath();c.rect(x,top,w,h);c.clip();
    layer(scenes.drawBackground);
    for(const {actor,action,face,box,center} of row){
      if(!await sprites.whenReady(actor.uid,actor))throw Error('Décodage '+actor.uid);
      const axis=center-(box.l+box.r)*scale/2;
      c.fillStyle='#02070755';c.beginPath();c.ellipse(axis,floor,Math.min(125,box.width*scale*.37),10,0,0,2*Math.PI);c.fill();
      if(!sprites.draw(c,actor,axis,floor,face,scale,{[action]:true}))throw Error('Pose '+actor.uid);
    }
    layer(scenes.drawForeground);
    c.restore();
    box(x,top+h,w,56,'#192f2a');
    for(const [j,{label,center}] of row.entries()){
      if(j)box(center-stride/2,top+h+13,1,30,'#446459');
      text(label,center,top+h+35,'bold 21px sans-serif','#f0f4e8','center');
    }
    offset+=row.length;
  }
  if(offset!==appearances.length)throw Error('Tenue absente de la planche');
  document.body.append(board);
}
