// TMPDIR=/dev/shm CQC_SOMMET_SHEET=/workspace/CQC-Sommet-Tenues-20261214.jpg node docs/cqc-reprise/2026-12-14/sommet/versus.mjs
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

// The first nine retain independently drawn right and left rest poses.
// The last three have a single right-facing original cutout.
const appearances=[
  ['archive__crying_beauty','mgs4-nextgen','assets/bb-nextgen-20261210/archive__crying_beauty/right.png','assets/bb-nextgen-20261210/archive__crying_beauty/left.png'],
  ['archive__laughing_beauty','mgs4-nextgen','assets/bb-nextgen-20261210/archive__laughing_beauty/right.png','assets/bb-nextgen-20261210/archive__laughing_beauty/left.png'],
  ['archive__raging_beauty','mgs4-nextgen','assets/bb-nextgen-20261210/archive__raging_beauty/right.png','assets/bb-nextgen-20261210/archive__raging_beauty/left.png'],
  ['archive__screaming_beauty','mgs4-nextgen','assets/bb-nextgen-20261210/archive__screaming_beauty/right.png','assets/bb-nextgen-20261210/archive__screaming_beauty/left.png'],
  ['core__crying_wolf','mgs4-nextgen','assets/bb-nextgen-20261210/core__crying_wolf/right.png','assets/bb-nextgen-20261210/core__crying_wolf/left.png'],
  ['core__laughing_octopus','mgs4-nextgen','assets/bb-nextgen-20261210/core__laughing_octopus/right.png','assets/bb-nextgen-20261210/core__laughing_octopus/left.png'],
  ['core__raging_raven','mgs4-nextgen','assets/bb-nextgen-20261210/core__raging_raven/right.png','assets/bb-nextgen-20261210/core__raging_raven/left.png'],
  ['core__screaming_mantis','mgs4-nextgen','assets/bb-nextgen-20261210/core__screaming_mantis/right.png','assets/bb-nextgen-20261210/core__screaming_mantis/left.png'],
  ['oc__parallaxe','nextgen','assets/costumes-parallaxe-20261203/nextgen.png','assets/costumes-parallaxe-20261203/nextgen-left.png'],
  ['core__venus','oc-nextgen-collection','assets/wardrobe-archive/collection-009.png'],
  ['completion44__diamond_dogs_scout_44','oc-alternate-collection','assets/wardrobe-archive/collection-001.png'],
  ['archive__xof_hospital_1984','original','assets/combat-sprites-xof-1984/right.png']
];
const output=process.env.CQC_SOMMET_SHEET;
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
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{
    const file=new URL(response.url()).pathname.slice(1);
    if(!file.endsWith('.png')||!response.ok())return;
    received.set(file,response);
  });
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  // The optional mode adds Parallaxe without displacing any regular fighter.
  await page.goto(base+'modules/unified-versus-v055.html?original=parallaxe',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__CQC055Versus&&window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase==='ready');
  const report=await page.evaluate(review,appearances);
  for(const [file,hash] of Object.entries(report.assets)){
    const response=received.get(file);
    assert.ok(response,'Image non chargée '+file);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),hash,file);
  }
  assert.equal(Object.keys(report.assets).length,33);
  assert.equal(report.distinct,84);
  assert.equal(report.bindings,240);
  assert.equal(report.sides,24);
  if(output){
    await page.setViewportSize({width:2032,height:1496});
    await page.evaluate(showcase,{appearances,sizes:report.sizes});
    await page.locator('#sommet').screenshot({path:output,type:'jpeg',quality:91});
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
  const nativeDraw=ctx.drawImage.bind(ctx),hashes=new Set(),sizes=[],assets={};
  let stamps=[],bindings=0,sides=0;
  // Inspect what the game actually paints, including any unwanted extra layer.
  ctx.drawImage=function(img,sx,sy,sw,sh,dx,dy,dw,dh){
    stamps.push({file:new URL(img.src).pathname.slice(1),width:img.naturalWidth,height:img.naturalHeight,
      rect:[sx,sy,sw,sh],dx,dy,dw,dh,matrix:this.getTransform()});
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
  function command({kind,level,name}){
    const title=name.split(' — ')[0];
    // Low movement, recovery and posture differ from other moves of the same kind.
    if(['Approche basse','Soupir étouffé','Recharge du châssis Wolf','Roulade compacte',
      'Roulade de dégagement','Défausse de Vénus','Rupture de ligne'].includes(title))return 'crouch';
    if(['Poupée Sorrow tenue','Replier les bras'].includes(title))return 'guard';
    if(title==='Croisement de trajectoires')return 'attack';
    if(kind==='mobility')return 'walk';
    if(level==='low'||['trap','recallTrap','reload'].includes(kind))return 'crouch';
    if(['recover','buff','mark','observe'].includes(kind))return 'guard';
    if(['melee','projectile'].includes(kind))return 'attack';
    throw Error('Commande inconnue '+name);
  }
  for(const [n,[uid,id,right,left]] of appearances.entries()){
    const check=(ok,msg)=>{if(!ok)throw Error([uid,id,msg].join(' / '))};
    const links=CQC_SOMMET_ACTIONS.filter(row=>row.uid===uid&&row.id===id);
    check(links.length===1,'unique sheet');
    const {source,sourceSHA256,oppositeSource,oppositeSHA256,sheet}=links[0];
    check(source===right&&oppositeSource===left,'idle files');
    check(sheet.file==='assets/wardrobe-archive/releve-actions-'+String(n+19).padStart(3,'0')+'.png','sheet number');
    assets[source]=sourceSHA256;assets[sheet.file]=sheet.sha256;
    if(left)assets[left]=oppositeSHA256;
    const fighter=__CQC055Versus.fighters.find(f=>f.uid===uid);
    const original=id==='original';
    check(fighter&&(original?CQC_COSTUMES_PASS17.optionsFor(uid):wardrobe.availableFor(uid)).some(o=>o.id===id),'selectable');
    const base=renderer.getEntry(uid,{costume:id}),entry=renderer.getPlayableEntry(uid,{costume:id});
    check(entry?.coverage==='action-frames'&&entry.facing===1,'right-facing sheet');
    if(left||original){
      check(base!==entry&&base.coverage==='static-pose','native record overwritten');
      check(entry.displayHeight===base.displayHeight,'changed size');
    }else{
      check(base===entry&&entry===CQC_ZOMBIE_ARCHIVE.optionFor(uid,id)?.sprite,'detached archive');
    }
    check(renderer.retainFighters([{uid,costume:id}])===(left?3:2),'retained files');
    const rest=entry.actions.idle.frames[0],reverse=entry.oppositeActions?.idle?.frames[0];
    check(rest.file===right&&rest.sha256===sourceSHA256,'J1 rest');
    if(left)check(reverse?.file===left&&reverse.sha256===oppositeSHA256,'J2 independent rest');
    check(await renderer.whenReady(uid,{costume:id,action:'idle'}),'idle decode');
    check(!renderer.status(uid,{costume:id}).ready,'portrait loaded actions prematurely');
    const commands=Object.entries(fighter.combat.moves).map(([moveSlot,m])=>({
      moveSlot,expected:command(m),attack:true,animationActive:true,attackPhase:'active',phaseProgress:.5,
      moveKind:m.kind,moveTag:m.tag,walk:m.kind==='mobility',crouch:!!m.lowProfile,guard:m.kind==='parry'
    }));
    check(commands.length===10,'command count');
    const pair=[];
    for(const slot of [0,1]){
      const face=slot?-1:1,bounds={};
      if(original){
        check(CQC_COSTUMES_PASS17.select(slot,uid,id),'original unavailable');
        check(await renderer.whenReady(uid,{costume:id}),'original decode');
      }else{
        const pick=await wardrobe.select(slot,uid,id,{getFighter:()=>fighter});
        check(pick.committed,'selection J'+(slot+1)+' '+pick.reason);
      }
      const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(fighter,slot);
      check((actor.costume||'original')===id&&renderer.status(uid,actor).ready,'selected asset ready');
      check(!CQC_PASS18_MACHINES.hasComposite(actor),'pose hidden by machine');
      for(const pose of [...actions.map(key=>({[key]:true})),...commands]){
        const key=pose.moveSlot||Object.keys(pose)[0],label='J'+(slot+1)+' '+key;
        const action=pose.expected||key,idle=action==='idle',independent=idle&&slot===1&&!!left;
        const cell=idle?(independent?reverse:rest):sheet.cells[action];
        const file=idle?cell.file:sheet.file;
        const rect=idle?cell.rect:[cell.x,cell.y,cell.w,cell.h];
        stamps=[];
        ctx.clearRect(0,0,canvas.width,canvas.height);
        check(renderer.draw(ctx,actor,x,floor,face,1,pose),'draw '+label);
        const s=stamps[0];
        check(stamps.length===1&&s.file===file&&s.rect.join()===rect.join(),label+' expected '+action+' got '+s?.file+' '+s?.rect);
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
        // The original left Wolf rest image has four pixels below its calibrated foot.
        const floorTolerance=independent&&uid==='core__crying_wolf'?4:2;
        check(Math.abs(v.b+1)<=floorTolerance,'floor '+label+' '+v.b);
        if(!slot){
          const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).join();
          check(!hashes.has(hash),'duplicate '+label);
          hashes.add(hash);
        }
      }
      // The standing reference excludes protruding armour. A defensive stance can
      // bend lower than the walking pose even at an identical world scale.
      for(const [key,tolerance] of [['walk',.05],['guard',.10]]){
        check(Math.abs(bounds[key].height/entry.displayHeight-1)<tolerance,
          'stature '+key+' '+bounds[key].height+' / '+entry.displayHeight);
      }
      check(bounds.ko.height<bounds.crouch.height&&bounds.crouch.height<bounds.walk.height,'stretched pose');
      pair.push(bounds);sides++;
      check(CQC_COSTUMES_PASS17.select(slot,uid,'original'),'restore');
    }
    for(const key of actions){
      if(key==='idle'&&left)continue;
      const a=pair[0][key],b=pair[1][key];
      check(Math.abs(a.l+b.r+1)<=2&&Math.abs(a.r+b.l+1)<=2&&
        Math.abs(a.t-b.t)<=2&&Math.abs(a.b-b.b)<=2,'mirror '+key);
    }
    sizes.push(pair);
  }
  return {assets,distinct:hashes.size,bindings,sides,actions,sizes};
}

// Draw actual game poses at the same floor as the native layered stages.
// Armoured and unarmoured versions share a column, location and caption style.
async function showcase({appearances,sizes}){
  const scenes=CQC_STAGE_LAYERS,sprites=CQC_COMBAT_SPRITES;
  const locations=['p18_mgs4_shadow_moses_ruines','p18_mgs4_laboratoire_naomi',
    'p18_mgs4_tour_europe_est','p18_mgs4_outer_haven_salle_mantis'];
  const rows=[
    ['CRYING BEAUTY','walk',1],['LAUGHING BEAUTY','guard',1],
    ['RAGING BEAUTY','attack',-1],['SCREAMING BEAUTY','walk',-1],
    ['CRYING WOLF','attack',1],['LAUGHING OCTOPUS','attack',1],
    ['RAGING RAVEN','guard',-1],['SCREAMING MANTIS','attack',-1],
    ['PARALLAXE','guard',1,'tanker_deck','Nouvelle génération'],
    ['VÉNUS','attack',1,'p18_acid2_saintlogic_passerelle','Tenue d’infiltration'],
    ['ÉCLAIREUR DIAMOND DOGS','walk',-1,'mother_base_platform','Quart de pluie'],
    ['XOF','crouch',-1,'p18_tpp_hopital_chypre','Hôpital de Chypre · 1984']
  ];
  const board=document.createElement('canvas');
  board.id='sommet';board.width=2032;board.height=1496;
  board.style.cssText='position:fixed;display:block;inset:0 auto auto 0;width:2032px;height:1496px;z-index:2147483647';
  const c=board.getContext('2d');
  c.fillStyle='#081411';c.fillRect(0,0,board.width,board.height);
  const text=(label,x,y,font,ink,align='left')=>{
    c.fillStyle=ink;c.font=font;c.textAlign=align;
    c.fillText(label,x,y);
  };
  text('CQC',24,65,'900 46px sans-serif','#f1edd8');
  text('VERSUS',140,65,'900 46px sans-serif','#99d6b5');
  text('LES TENUES EN COMBAT',2008,61,'bold 25px monospace','#c6dbcc','right');
  for(const [i,[name,action,face,stage=locations[i%4],costume]] of rows.entries()){
    const [uid,id]=appearances[i],f=__CQC055Versus.fighters.find(fighter=>fighter.uid===uid);
    const actor=CQC_NATIVE_WARDROBE_LAUNCH.fighterFor(f,face===1?0:1,id);
    const {width,height,l,r}=sizes[i][face===1?0:1][action];
    const left=24+500*(i%4),top=96+462*Math.floor(i/4),w=484,h=372;
    const scale=Math.min(1.75,(w-32)/width,(h-42)/height);
    const opts={camera:0,time:3,zoom:1,motion:true,preview:false};
    await scenes.preload(stage);
    if(!await sprites.whenReady(uid,actor))throw Error('Décodage '+uid);
    c.save();c.beginPath();c.rect(left,top,w,h);c.clip();
    const floor=scenes.coordinates.ground,axis=640-(l+r)*scale/2;
    c.translate(left+w/2-640,top+h-23-floor);
    if(!scenes.drawBackground(c,stage,opts))throw Error('Décor '+stage);
    c.fillStyle='#030a0c55';c.beginPath();c.ellipse(axis,floor,Math.min(115,width*scale*.36),10,0,0,2*Math.PI);c.fill();
    if(!sprites.draw(c,actor,axis,floor,face,scale,{[action]:true}))throw Error('Pose '+uid);
    if(!scenes.drawForeground(c,stage,opts))throw Error('Premier plan '+stage);
    c.restore();
    c.fillStyle='#142723';c.fillRect(left,top+h,w,75);
    c.fillStyle=i<4?'#9ad7bd':i<8?'#e2c581':'#96c7df';c.fillRect(left,top+h,5,75);
    text(name,left+18,top+h+31,'bold 23px sans-serif','#f4f5eb');
    text(costume||(i<4?'MGS4 · Sans armure':'MGS4 · En armure'),left+18,top+h+59,'19px sans-serif','#b9d4c6');
  }
  document.body.append(board);
}
