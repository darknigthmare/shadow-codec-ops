// TMPDIR=/dev/shm CQC_ASCENSION_SHEET=/workspace/CQC-Ascension-Tenues-20261214.jpg node docs/cqc-reprise/2026-12-14/ascension/versus.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// Cells from the approved rest images, independently of the action catalogue.
// Seven pairs of facings share one PNG. Always check its actual rectangle.
const appearances=[
  ['core__snake','mgs3-camo-barracuda',220,'assets/missing-20261203/official-a/snake-barracuda.png',[161,15,552,856],'assets/missing-20261203/official-a/snake-barracuda-left.png',[1062,15,554,857]],
  ['core__snake','cyborg',220,'assets/lot4-20261203/original-b/core__snake--cyborg.png',[38,9,627,993],'assets/lot4-20261203/original-b/core__snake--cyborg-left.png',[856,11,649,993]],
  ['core__snake','mgs3-crocodile-cap',220,'assets/missing-20261203/official-a/snake-crocodile-cap.png',[40,7,614,1006],'assets/missing-20261203/official-a/snake-crocodile-cap-left.png',[890,7,614,1004]],
  ['core__snake','mgs3-us-ceremony-uniform',220,'assets/lot3-20261203/official/snake-us-ceremony.png',[31,8,547,867],'assets/lot3-20261203/official/snake-us-ceremony-left.png',[1200,9,558,865]],
  ['core__snake','zombie',220,'assets/lot4-20261203/original-b/core__snake--zombie.png',[37,5,616,1012],'assets/lot4-20261203/original-b/core__snake--zombie-left.png',[853,6,664,1011]],
  ['core__snake','mgs3-camo-ga-ko',220,'assets/lot4-20261203/official/snake-ga-ko.png',[261,4,361,1015],'assets/lot4-20261203/official/snake-ga-ko-left.png',[874,4,399,1012]],
  ['core__snake','mgs3-maintenance-uniform',220,'assets/lot3-20261203/official/snake-maintenance.png',[32,4,544,873],'assets/lot3-20261203/official/snake-maintenance.png',[1196,4,552,873]],
  ['core__snake','official--naked-tiger-stripe',220,'assets/wardrobe-archive/of-047.png',[745,4,355,817]],
  ['core__snake','mgs3-officer-raikov-mask',220,'assets/lot3-20261203/official/snake-officer-raikov.png',[50,3,604,1014],'assets/lot3-20261203/official/snake-officer-raikov-left.png',[853,3,605,1015]],
  ['core__snake','mgs3-officer-unmasked',220,'assets/lot3-20261203/official/snake-officer-unmasked.png',[51,3,604,1015],'assets/lot3-20261203/official/snake-officer-unmasked.png',[852,4,606,1014]],
  ['core__snake','mgs3-camo-olive-drab',220,'assets/missing-20261203/official-a/snake-olive-drab.png',[72,18,597,991],'assets/missing-20261203/official-a/snake-olive-drab-left.png',[860,20,595,989]],
  ['core__snake','official--prisoner-bandaged',220,'assets/wardrobe-archive/of-012.png',[1011,4,574,1444]],
  ['core__snake','mgs3-scientist-uniform',220,'assets/lot3-20261203/official/snake-scientist.png',[97,14,536,999],'assets/lot3-20261203/official/snake-scientist.png',[874,14,550,999]],
  ['core__snake','mgs3-sneaking-suit-post-injury',220,'assets/missing-20261203/official-a/snake-sneaking-suit.png',[105,7,536,1005],'assets/missing-20261203/official-a/snake-sneaking-suit.png',[888,7,546,1005]],
  ['core__snake','mgs3-camo-snow',220,'assets/lot4-20261203/official/snake-snow.png',[241,5,376,1012],'assets/lot4-20261203/official/snake-snow-left.png',[888,7,390,1006]],
  ['core__snake','mgs3-camo-soviet-woodland',220,'assets/missing-20261203/official-a/snake-soviet-woodland.png',[51,17,614,992],'assets/missing-20261203/official-a/snake-soviet-woodland.png',[871,17,614,992]],
  ['core__snake','furry',220,'assets/lot4-20261203/original-b/core__snake--furry.png',[28,11,582,995],'assets/lot4-20261203/original-b/core__snake--furry-left.png',[924,11,585,998]],
  ['core__snake','mgs3-tuxedo',220,'assets/lot3-20261203/official/snake-tuxedo.png',[121,22,542,986],'assets/lot3-20261203/official/snake-tuxedo-left.png',[868,24,552,984]],
  ['core__snake','metalgear',220,'assets/lot4-20261203/original-b/core__snake--metalgear.png',[110,52,680,799],'assets/lot4-20261203/original-b/core__snake--metalgear-left.png',[986,52,679,799]],
  ['core__snake','official--halo-equipment',220,'assets/wardrobe-archive/of-013.png',[883,4,554,1441]],
  ['core__ocelot_mgs2','survive',230,'assets/lot4-20261203/original-a/core__ocelot_mgs2--survive.png',[61,7,743,873],'assets/lot4-20261203/original-a/core__ocelot_mgs2--survive-left.png',[964,8,750,870]],
  ['core__ocelot_mgs2','furry',230,'assets/lot4-20261203/original-a/core__ocelot_mgs2--furry.png',[46,6,663,1010],'assets/lot4-20261203/original-a/core__ocelot_mgs2--furry.png',[818,6,669,1008]],
  ['core__ocelot_mgs2','metalgear',230,'assets/lot4-20261203/original-a/core__ocelot_mgs2--metalgear.png',[52,14,743,844],'assets/lot4-20261203/original-a/core__ocelot_mgs2--metalgear.png',[980,14,742,844]],
  ['core__armstrong','official--shirtless-nanomachines',230,'assets/wardrobe-archive/of-022.png',[582,4,527,1207]],
  ['core__armstrong','official--senator-suit',230,'assets/wardrobe-archive/of-005.png',[544,4,654,1511]],
  ['core__armstrong','oc-furry-archive',230,'assets/wardrobe-archive/oc-021.png',[4,732,520,724]],
  ['core__armstrong','oc-metalgear-archive',230,'assets/wardrobe-archive/oc-019.png',[431,832,1050,724]],
  ['core__vamp','cyborg',230,'assets/cyborg20-20261210/core__vamp/right.png',[214,12,733,1348],'assets/cyborg20-20261210/core__vamp/left.png',[162,2,700,1363]],
  ['core__vamp','oc-furry-archive',230,'assets/wardrobe-archive/oc-049.png',[1246,1014,322,498]],
  ['core__vamp','oc-metalgear-archive',230,'assets/wardrobe-archive/oc-072.png',[482,936,427,461]]
];
const output=process.env.CQC_ASCENSION_SHEET;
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
    'assets/wardrobe-archive/releve-actions-'+String(n+44).padStart(3,'0')+'.png'].filter(Boolean)));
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
  assert.equal(Object.keys(report.assets).length,74);
  assert.equal(report.restCells,51);
  assert.equal(report.distinct,210);
  assert.equal(report.bindings,600);
  assert.equal(report.sides,60);
  assert.equal(report.previews,60);
  assert.equal(report.rejected,51);
  assert.equal(report.coldFrames,60);
  assert.equal(report.cacheMismatches,404);
  if(output){
    await page.setViewportSize({width:2064,height:2500});
    await page.evaluate(showcase,{appearances,sizes:report.sizes});
    await page.locator('#ascension').screenshot({path:output,type:'jpeg',quality:91});
  }
  assert.deepEqual(errors,[]);
  const heights=report.sizes.map(([p])=>report.actions.map(k=>p[k].height));
  console.log(JSON.stringify({browser:browser.version(),...report,sizes:heights,assets:Object.keys(report.assets).length}));
}finally{
  await browser?.close();
  server.close();
}

async function review(appearances){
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
    if(level==='low'||tag==='explosive'||kind==='heal')return 'crouch';
    if(kind==='mobility')return 'walk';
    if(['recover','buff','reload','parry'].includes(kind))return 'guard';
    if(['melee','projectile'].includes(kind))return 'attack';
    throw Error('Commande inconnue '+name);
  }
  if(CQC_ASCENSION_ACTIONS.length!==appearances.length)throw Error('Nombre de tenues');
  for(const [n,[uid,id,stature,right,rightRect,left,leftRect]] of appearances.entries()){
    const check=(ok,msg)=>{if(!ok)throw Error([uid,id,msg].join(' / '))};
    const links=CQC_ASCENSION_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,sourceRect,oppositeSource,oppositeSHA256,oppositeSourceRect,sheet}=links[0];
    check(source===right&&oppositeSource===left,'idle files');
    check(sourceRect?.join()===rightRect.join()&&oppositeSourceRect?.join()===leftRect?.join(),'idle cells');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-'+String(n+44).padStart(3,'0')+'.png','sheet number');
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
        check(s.smooth,'texture smoothing '+label);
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
      check(Math.abs(walk.height/idle.height-1)<.03,'stature walk '+walk.height+' / '+idle.height);
      // Armstrong spreads all four legs to brace. His fallen chassis is
      // tilted up, higher than a fully crouched chassis. Vamp tucks his
      // face behind folded wings. Check both at their authored heights.
      const chassis=uid==='core__armstrong'&&id==='oc-metalgear-archive';
      const wings=uid==='core__vamp'&&id==='oc-furry-archive';
      check(chassis||wings ? Math.abs(guard.height-(chassis?193:205))<=3 :
        Math.abs(guard.height/idle.height-1)<.10,'stature guard '+guard.height+' / '+idle.height);
      check(crouch.height<walk.height&&(chassis?
        crouch.height<ko.height&&ko.height<guard.height : ko.height<crouch.height),'stretched pose');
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
    ['NAKED SNAKE','Solid 3','Rivière de The Sorrow','p18_mgs3_riviere_the_sorrow','#9ee1bf',[
      ['Barracuda','walk',1],['Châssis cybernétique','guard',1],['Crocodile Cap','attack',1],
      ['Cérémonie','guard',-1],['Décomposition','walk',-1]]],
    ['NAKED SNAKE','Solid 3','Groznyj Grad','p18_mgs3_groznyj_grad_caserne','#9ee1bf',[
      ['GA-KO','guard',1],['Maintenance','walk',1],['Tiger Stripe · Torse nu','attack',-1],
      ['Officier · Masque Raikov','walk',-1],['Officier · Sans masque','guard',-1]]],
    ['NAKED SNAKE','Solid 3','Graniny Gorki','mgs3_graniny_gorki_south','#9ee1bf',[
      ['Olive Drab','attack',1],['Prisonnier · Bandages','guard',1],['Scientifique','walk',1],
      ['Sneaking Suit','attack',-1],['Snow','guard',-1]]],
    ['NAKED SNAKE','Solid 3','Pont du Shagohod','p18_mgs3_pont_shagohod','#9ee1bf',[
      ['Soviet Woodland','walk',1],['Totem ursidé','attack',1],['Smoking','guard',1],
      ['Unité blindée','guard',-1],['Équipement HALO','walk',-1]]],
    ['OCELOT','Solid 2','Cale du Tanker','p18_mgs2_tanker_cale','#e5c781',[
      ['Pistolero de Dité','guard',1],['Totem ocelot','walk',1],['Unité blindée Revolver','attack',-1]]],
    ['ARMSTRONG','Rising','World Marshal','p18_mgr_world_marshal_esplanade','#ed9d77',[
      ['Nanomachines','attack',1],['Costume de sénateur','guard',1],['Furry','walk',-1],['Metal Gear','guard',-1]]],
    ['VAMP','Solid 2','Salle de filtration','p18_mgs2_chambre_de_filtration','#a3cbe8',[
      ['Châssis cybernétique','guard',1],['Furry','walk',1],['Metal Gear','attack',-1]]]
  ];
  const board=document.createElement('canvas');
  board.id='ascension';board.width=2064;board.height=2500;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:2064px;height:2500px;z-index:2147483647';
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
    text(episode.toUpperCase(),47,top+123,'bold 24px monospace',accent);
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
